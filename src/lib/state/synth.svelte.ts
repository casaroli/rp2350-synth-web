/**
 * Central application state (Svelte 5 runes). Owns the MIDI engine, the parsed
 * preset bank, the live parameter bytes, and connection status. Components read
 * these fields and call the action methods.
 */

import { MidiEngine, type PortInfo } from '../midi/webmidi';
import { MidiSender } from '../midi/program';
import { parseSysex } from '../midi/sysex';
import { parseStorageImage, type Preset } from '../midi/preset';
import {
  SPEC_BY_ID, SPECS, presetToBytes, type ParamId, type ParamBytes, type ParamSpec,
} from '../midi/ccmap';
import { LocalEngine } from '../audio/engine';
import factoryBankUrl from '../audio/factory-bank.bin?url';

export type ConnState = 'unsupported' | 'idle' | 'requesting' | 'connected' | 'error';
export type Theme = 'skeuo' | 'neumorph';
/** 'hardware' streams MIDI to the device; 'local' runs the DSP in the browser. */
export type Mode = 'hardware' | 'local';

const THEME_KEY = 'picodsp.theme';

/** CC number -> spec, for routing incoming control-change from an external controller. */
const SPEC_BY_CC = new Map<number, ParamSpec>(SPECS.map((s) => [s.cc, s]));

function emptyBytes(): ParamBytes {
  const o = {} as ParamBytes;
  for (const s of SPECS) o[s.id] = 0;
  return o;
}

class SynthStore {
  // --- connection ---
  conn = $state<ConnState>(MidiEngine.isSupported() ? 'idle' : 'unsupported');
  statusMessage = $state('');
  inputs = $state<PortInfo[]>([]);
  outputs = $state<PortInfo[]>([]);
  inputId = $state<string | null>(null);
  outputId = $state<string | null>(null);

  // --- bank / presets ---
  presets = $state<Preset[]>([]);
  currentIndex = $state<number>(-1);
  loading = $state(false);

  // --- live parameter bytes (the MIDI image we display & transmit) ---
  params = $state<ParamBytes>(emptyBytes());

  // --- ui ---
  theme = $state<Theme>('skeuo');

  // --- engine mode + playable-note state ---
  mode = $state<Mode>('hardware');
  /** Notes currently sounding (on-screen keyboard, QWERTY, or external MIDI). */
  activeNotes = $state<Set<number>>(new Set());

  private engine = new MidiEngine();
  private sender: MidiSender | null = null;
  private dumpTimer: number | null = null;
  private audio: LocalEngine | null = null;

  constructor() {
    const saved = (typeof localStorage !== 'undefined' && localStorage.getItem(THEME_KEY)) as Theme | null;
    if (saved === 'skeuo' || saved === 'neumorph') this.theme = saved;
    this.applyThemeAttr();
    // Engine instance is stable; register listeners once. They no-op until an
    // input port is selected, and handleChannel ignores messages off local mode.
    this.engine.onSysex((data) => this.handleSysex(data));
    this.engine.onChannelMessage((data) => this.handleChannel(data));
  }

  get local(): boolean {
    return this.mode === 'local';
  }

  get current(): Preset | null {
    return this.presets[this.currentIndex] ?? null;
  }

  // --- theme ---
  setTheme(t: Theme) {
    this.theme = t;
    if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_KEY, t);
    this.applyThemeAttr();
  }
  toggleTheme() {
    this.setTheme(this.theme === 'skeuo' ? 'neumorph' : 'skeuo');
  }
  private applyThemeAttr() {
    if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', this.theme);
  }

  // --- connection ---
  async connect() {
    if (!MidiEngine.isSupported()) {
      this.conn = 'unsupported';
      return;
    }
    this.conn = 'requesting';
    this.statusMessage = 'Requesting MIDI access…';
    try {
      await this.engine.connect();
      this.sender = new MidiSender(this.engine);
      this.engine.onStateChange = () => this.refreshPorts();
      this.mode = 'hardware';
      this.refreshPorts();

      // auto-select the synth if we can identify it
      const inId = this.engine.guessPortId(this.engine.inputs());
      const outId = this.engine.guessPortId(this.engine.outputs());
      if (inId) this.selectInput(inId);
      if (outId) this.selectOutput(outId);

      this.conn = 'connected';
      this.statusMessage = 'Connected. Requesting preset bank…';
      this.requestBank();
    } catch (err) {
      this.conn = 'error';
      this.statusMessage = err instanceof Error ? err.message : 'MIDI access denied';
    }
  }

  private refreshPorts() {
    this.inputs = this.engine.inputs();
    this.outputs = this.engine.outputs();
  }

  selectInput(id: string) {
    this.engine.selectInput(id);
    this.inputId = id;
  }
  selectOutput(id: string) {
    this.engine.selectOutput(id);
    this.outputId = id;
  }

  // --- bank dump ---
  requestBank() {
    if (!this.sender) return;
    this.loading = true;
    this.statusMessage = 'Requesting preset bank…';
    this.sender.requestDump();
    // Fail soft if the device never answers.
    if (this.dumpTimer) clearTimeout(this.dumpTimer);
    this.dumpTimer = setTimeout(() => {
      if (this.loading) {
        this.loading = false;
        this.statusMessage = 'No bank received. Check the device & ports, then retry.';
      }
    }, 4000) as unknown as number;
  }

  private handleSysex(data: Uint8Array) {
    const msg = parseSysex(data);
    if (msg.kind !== 'dump') return;
    if (this.dumpTimer) clearTimeout(this.dumpTimer);
    this.ingestImage(msg.image);
  }

  /** Parse a raw storage image into the preset bank (shared by SysEx + demo). */
  ingestImage(image: Uint8Array) {
    try {
      const presets = parseStorageImage(image);
      this.presets = presets;
      this.loading = false;
      this.statusMessage = `Loaded ${presets.length} presets.`;
      if (presets.length && this.currentIndex < 0) this.loadPreset(0, false);
    } catch (err) {
      this.loading = false;
      this.statusMessage = err instanceof Error ? `Bank parse failed: ${err.message}` : 'Bank parse failed';
    }
  }

  /** Select a preset: repaint controls, then apply to whichever engine is active. */
  loadPreset(index: number, sendProgramChange = true) {
    const preset = this.presets[index];
    if (!preset) return;
    this.currentIndex = index;
    this.params = presetToBytes(preset);
    if (this.mode === 'local') {
      this.audio?.applyPreset(preset);
    } else if (sendProgramChange) {
      this.sender?.programChange(index);
    }
  }

  // --- live parameter edits ---
  /** Set a continuous param from a 0..127 byte and stream it (throttled in hardware mode). */
  setParam(id: ParamId, byte: number) {
    const v = Math.max(0, Math.min(127, Math.round(byte)));
    this.params = { ...this.params, [id]: v };
    if (this.mode === 'local') this.audio?.setParamValue(id, SPEC_BY_ID[id].fromByte(v));
    else this.sender?.controlChange(SPEC_BY_ID[id].cc, v);
  }

  /** Set a discrete param (bool/enum) and apply immediately. */
  setParamNow(id: ParamId, byte: number) {
    const v = Math.max(0, Math.min(127, Math.round(byte)));
    this.params = { ...this.params, [id]: v };
    if (this.mode === 'local') this.audio?.setParamValue(id, SPEC_BY_ID[id].fromByte(v));
    else this.sender?.controlChangeNow(SPEC_BY_ID[id].cc, v);
  }

  // --- playable notes (on-screen keyboard, QWERTY, external MIDI) ---
  /** velocity is 0..1. */
  noteOn(note: number, velocity = 0.8) {
    this.markActive(note, true);
    if (this.mode === 'local') this.audio?.noteOn(note, velocity);
    else this.sender?.noteOn(note, Math.round(velocity * 127));
  }

  noteOff(note: number) {
    this.markActive(note, false);
    if (this.mode === 'local') this.audio?.noteOff(note);
    else this.sender?.noteOff(note);
  }

  pitchBend(factor: number) {
    if (this.mode === 'local') this.audio?.pitchBend(factor);
  }

  private markActive(note: number, on: boolean) {
    const next = new Set(this.activeNotes);
    if (on) next.add(note);
    else next.delete(note);
    this.activeNotes = next;
  }

  // --- local engine ---
  /** Boot the in-browser DSP engine and load the factory bank (call from a gesture). */
  async startLocal() {
    if (!this.audio) this.audio = new LocalEngine();
    try {
      await this.audio.start();
    } catch (err) {
      this.statusMessage = err instanceof Error ? `Audio failed: ${err.message}` : 'Audio failed';
      return;
    }
    this.mode = 'local';
    this.statusMessage = 'Local engine running — play the keyboard.';

    if (!this.presets.length) {
      try {
        const res = await fetch(factoryBankUrl);
        const image = new Uint8Array(await res.arrayBuffer());
        this.ingestImage(image); // populates presets + applies preset 0 to the engine
      } catch (err) {
        this.statusMessage = err instanceof Error ? `Bank load failed: ${err.message}` : 'Bank load failed';
      }
    } else if (this.current) {
      this.audio.applyPreset(this.current);
    }

    // Also receive MIDI from an external controller to play the local engine.
    void this.ensureMidiInput();
  }

  /** Request MIDI access (if available) and select an input so a controller can play locally. */
  private async ensureMidiInput() {
    if (!MidiEngine.isSupported()) return;
    try {
      if (!this.engine.ready) {
        await this.engine.connect();
        this.engine.onStateChange = () => this.refreshPorts();
      }
      this.refreshPorts();
      const inId = this.engine.guessPortId(this.engine.inputs());
      if (inId) this.selectInput(inId);
    } catch {
      // No MIDI input is fine in local mode — the on-screen keyboard still works.
    }
  }

  /** Incoming channel-voice message from an external controller (local mode only). */
  private handleChannel(data: Uint8Array) {
    if (this.mode !== 'local') return;
    const status = data[0] & 0xf0;
    const d1 = data[1] ?? 0;
    const d2 = data[2] ?? 0;
    switch (status) {
      case 0x90: // note on
        if (d2 > 0) this.noteOn(d1, d2 / 127);
        else this.noteOff(d1);
        break;
      case 0x80: // note off
        this.noteOff(d1);
        break;
      case 0xb0: { // control change
        const spec = SPEC_BY_CC.get(d1);
        if (spec) this.setParam(spec.id, d2);
        break;
      }
      case 0xe0: { // pitch bend, +/-2 semitones (matches firmware)
        const val = (d2 << 7) | d1;
        const norm = (val - 8192) / 8192;
        this.pitchBend(Math.pow(2, (norm * 2) / 12));
        break;
      }
      case 0xc0: // program change
        this.loadPreset(d1 & 0x7f, false);
        break;
    }
  }
}

export const synth = new SynthStore();
