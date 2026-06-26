/**
 * Thin wrapper over the native Web MIDI API. Handles access (with SysEx),
 * port enumeration, and a single selected input/output pair.
 */

export interface PortInfo {
  id: string;
  name: string;
}

export type SysexListener = (data: Uint8Array) => void;
/** A channel-voice message (note on/off, CC, pitch bend, …). */
export type ChannelListener = (data: Uint8Array) => void;

export class MidiEngine {
  private access: MIDIAccess | null = null;
  input: MIDIInput | null = null;
  output: MIDIOutput | null = null;
  private listeners = new Set<SysexListener>();
  private channelListeners = new Set<ChannelListener>();
  /** Called whenever the port list or connection changes. */
  onStateChange: (() => void) | null = null;

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;
  }

  async connect(): Promise<void> {
    this.access = await navigator.requestMIDIAccess({ sysex: true });
    this.access.onstatechange = () => this.onStateChange?.();
  }

  get ready(): boolean {
    return this.access !== null;
  }

  inputs(): PortInfo[] {
    if (!this.access) return [];
    return [...this.access.inputs.values()].map((p) => ({ id: p.id, name: p.name ?? p.id }));
  }

  outputs(): PortInfo[] {
    if (!this.access) return [];
    return [...this.access.outputs.values()].map((p) => ({ id: p.id, name: p.name ?? p.id }));
  }

  /** Best-effort guess at the synth's port id by name (matches "PicoDSP"/"Pico"). */
  guessPortId(ports: PortInfo[]): string | undefined {
    const m = ports.find((p) => /pico|dsp|rp2350/i.test(p.name));
    return (m ?? ports[0])?.id;
  }

  selectInput(id: string): void {
    if (!this.access) return;
    if (this.input) this.input.onmidimessage = null;
    this.input = this.access.inputs.get(id) ?? null;
    if (this.input) {
      this.input.onmidimessage = (e: MIDIMessageEvent) => {
        const data = e.data;
        if (!data) return;
        const status = data[0];
        if (status === 0xf0) {
          // Complete SysEx frame (bank dumps).
          for (const l of this.listeners) l(new Uint8Array(data));
        } else if (status >= 0x80 && status < 0xf0) {
          // Channel-voice message: note on/off, CC, pitch bend, … Used to drive
          // the local engine from an external controller.
          for (const l of this.channelListeners) l(new Uint8Array(data));
        }
      };
    }
    this.onStateChange?.();
  }

  selectOutput(id: string): void {
    if (!this.access) return;
    this.output = this.access.outputs.get(id) ?? null;
    this.onStateChange?.();
  }

  send(bytes: Uint8Array | number[]): void {
    this.output?.send(bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes));
  }

  onSysex(listener: SysexListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onChannelMessage(listener: ChannelListener): () => void {
    this.channelListeners.add(listener);
    return () => this.channelListeners.delete(listener);
  }
}
