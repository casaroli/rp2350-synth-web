/**
 * Binary <-> Preset model for the rp2350-synth storage image.
 *
 * Layout verified against the firmware source:
 *   - rp2350-synth/src/data/presets.rs  (#[repr(C)] structs, 200 bytes each)
 *   - rp2350-synth/src/data/storage.rs  (image header)
 *
 * Everything is little-endian. All fields are 4-byte aligned with no hidden
 * padding, so offsets are simply the cumulative field sizes.
 */

export const STORAGE_MAGIC = 0x50445350; // "PDSP"
export const STORAGE_VERSION = 11;
export const STORAGE_IMAGE_SIZE = 28672; // 7 sectors * 4 KiB
export const PRESET_SIZE = 200;
export const PRESET_NAME_LEN = 32;
export const HEADER_SIZE = 16; // magic, version, num_presets, padding
export const MAX_PRESETS = 128;

export type OscWaveform = 0 | 1 | 2 | 3 | 4; // Sine, Triangle, Saw, Square, WhiteNoise
export type LfoWaveform = 0 | 1 | 2 | 3; // Sine, Triangle, Saw, Square

export interface Osc {
  waveform: number;
  level: number; // 0..1
  octave: number; // -2..2
  detune: number; // -100..100 cents
  vibrato: boolean;
}

export interface Filter {
  cutoff: number; // Hz, 20..~20000
  resonance: number; // 0..1
  envAmount: number; // -10000..10000
  attack: number; // 0..5 s
  decay: number;
  sustain: number; // 0..1
  release: number;
}

export interface Envelope {
  attack: number; // 0..5 s
  decay: number;
  sustain: number; // 0..1
  release: number;
}

export interface Lfo {
  frequency: number; // 0..20 Hz
  waveform: number;
  vibratoAmount: number; // 0..20
  filterAmount: number; // 0..5000 Hz
}

export interface Delay {
  time: number; // 0..0.3 s
  feedback: number; // 0..1
  mix: number; // 0..1
  enabled: boolean;
}

export interface Reverb {
  size: number; // 0..1
  damping: number; // 0..1
  mix: number; // 0..1
  enabled: boolean;
}

export interface Preset {
  index: number;
  name: string;
  osc1: Osc;
  osc2: Osc;
  osc3: Osc;
  noiseLevel: number; // 0..1
  portamento: number; // 0..1
  filter: Filter;
  amp: Envelope;
  lfoEnabled: boolean;
  lfo: Lfo;
  delay: Delay;
  reverb: Reverb;
}

const dec = new TextDecoder();

function readName(view: DataView, base: number): string {
  const bytes = new Uint8Array(view.buffer, view.byteOffset + base, PRESET_NAME_LEN);
  let end = bytes.indexOf(0);
  if (end < 0) end = PRESET_NAME_LEN;
  return dec.decode(bytes.subarray(0, end));
}

function readOsc(v: DataView, o: number): Osc {
  return {
    waveform: v.getUint32(o, true),
    level: v.getFloat32(o + 4, true),
    octave: v.getFloat32(o + 8, true),
    detune: v.getFloat32(o + 12, true),
    vibrato: v.getUint32(o + 16, true) !== 0,
  };
}

/** Parse a single 200-byte preset struct at the given absolute byte offset. */
export function parsePreset(view: DataView, base: number, index: number): Preset {
  return {
    index,
    name: readName(view, base + 0),
    osc1: readOsc(view, base + 32),
    osc2: readOsc(view, base + 52),
    osc3: readOsc(view, base + 72),
    noiseLevel: view.getFloat32(base + 92, true),
    portamento: view.getFloat32(base + 96, true),
    filter: {
      cutoff: view.getFloat32(base + 100, true),
      resonance: view.getFloat32(base + 104, true),
      envAmount: view.getFloat32(base + 108, true),
      attack: view.getFloat32(base + 112, true),
      decay: view.getFloat32(base + 116, true),
      sustain: view.getFloat32(base + 120, true),
      release: view.getFloat32(base + 124, true),
    },
    amp: {
      attack: view.getFloat32(base + 128, true),
      decay: view.getFloat32(base + 132, true),
      sustain: view.getFloat32(base + 136, true),
      release: view.getFloat32(base + 140, true),
    },
    lfoEnabled: view.getUint32(base + 144, true) !== 0,
    lfo: {
      frequency: view.getFloat32(base + 148, true),
      waveform: view.getUint32(base + 152, true),
      vibratoAmount: view.getFloat32(base + 156, true),
      filterAmount: view.getFloat32(base + 160, true),
    },
    delay: {
      time: view.getFloat32(base + 164, true),
      feedback: view.getFloat32(base + 168, true),
      mix: view.getFloat32(base + 172, true),
      enabled: view.getUint32(base + 176, true) !== 0,
    },
    reverb: {
      size: view.getFloat32(base + 180, true),
      damping: view.getFloat32(base + 184, true),
      mix: view.getFloat32(base + 188, true),
      enabled: view.getUint32(base + 192, true) !== 0,
    },
    // bytes 196..199 are _padding
  };
}

export class PresetImageError extends Error {}

/**
 * Decode a full storage image into presets. Validates magic + version and
 * reads `num_presets` from the header. Returns the parsed presets in order.
 */
export function parseStorageImage(image: Uint8Array): Preset[] {
  if (image.byteLength < HEADER_SIZE) {
    throw new PresetImageError(`image too short: ${image.byteLength} bytes`);
  }
  const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  if (magic !== STORAGE_MAGIC) {
    throw new PresetImageError(
      `bad magic 0x${magic.toString(16)} (expected 0x${STORAGE_MAGIC.toString(16)})`,
    );
  }
  if (version !== STORAGE_VERSION) {
    throw new PresetImageError(`unsupported storage version ${version} (expected ${STORAGE_VERSION})`);
  }
  let count = view.getUint32(8, true);
  if (count > MAX_PRESETS) count = MAX_PRESETS;

  const presets: Preset[] = [];
  for (let i = 0; i < count; i++) {
    const base = HEADER_SIZE + i * PRESET_SIZE;
    if (base + PRESET_SIZE > image.byteLength) break;
    presets.push(parsePreset(view, base, i));
  }
  return presets;
}
