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
  SPEC_BY_ID, SPECS, presetToBytes, type ParamId, type ParamBytes,
} from '../midi/ccmap';

export type ConnState = 'unsupported' | 'idle' | 'requesting' | 'connected' | 'error';
export type Theme = 'skeuo' | 'neumorph';

const THEME_KEY = 'picodsp.theme';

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

  private engine = new MidiEngine();
  private sender: MidiSender | null = null;
  private dumpTimer: number | null = null;

  constructor() {
    const saved = (typeof localStorage !== 'undefined' && localStorage.getItem(THEME_KEY)) as Theme | null;
    if (saved === 'skeuo' || saved === 'neumorph') this.theme = saved;
    this.applyThemeAttr();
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
      this.engine.onSysex((data) => this.handleSysex(data));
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

  /** Select a preset: optionally send Program Change, then repaint all controls. */
  loadPreset(index: number, sendProgramChange = true) {
    const preset = this.presets[index];
    if (!preset) return;
    this.currentIndex = index;
    this.params = presetToBytes(preset);
    if (sendProgramChange) this.sender?.programChange(index);
  }

  // --- live parameter edits ---
  /** Set a continuous param from a 0..127 byte and stream the CC (throttled). */
  setParam(id: ParamId, byte: number) {
    const v = Math.max(0, Math.min(127, Math.round(byte)));
    this.params = { ...this.params, [id]: v };
    this.sender?.controlChange(SPEC_BY_ID[id].cc, v);
  }

  /** Set a discrete param (bool/enum) and send the CC immediately. */
  setParamNow(id: ParamId, byte: number) {
    const v = Math.max(0, Math.min(127, Math.round(byte)));
    this.params = { ...this.params, [id]: v };
    this.sender?.controlChangeNow(SPEC_BY_ID[id].cc, v);
  }
}

export const synth = new SynthStore();
