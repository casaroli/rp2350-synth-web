/**
 * Authoritative CC <-> parameter map for the web editor. Mirrors the device's
 * scalings in rp2350-synth/src/control/cc_map.rs exactly.
 *
 * The app's live state stores, per parameter, the *raw 7-bit CC data byte* we
 * would transmit (0..127). This makes the store a 1:1 image of the MIDI we send
 * and keeps knob resolution identical to the hardware (128 steps). Display
 * strings are derived from the byte via each spec's `fromByte`.
 */

import type { Preset } from './preset';

export type ParamKind = 'continuous' | 'bool' | 'enum';
export type Accent = 'mod' | 'audio' | 'perf';

export interface ParamSpec {
  id: ParamId;
  cc: number;
  label: string;
  group: GroupId;
  kind: ParamKind;
  accent: Accent;
  /** Read this parameter's *model* value from a parsed preset. */
  read: (p: Preset) => number;
  /** Model value -> 7-bit CC byte (what we transmit / store). */
  toByte: (model: number) => number;
  /** 7-bit byte -> numeric model value (for readouts / knob angle math). */
  fromByte: (byte: number) => number;
  /** Human-readable readout for a given stored byte. */
  format: (byte: number) => string;
  /** enum option labels (when kind === 'enum'). */
  options?: string[];
}

export type GroupId =
  | 'osc1' | 'osc2' | 'osc3'
  | 'mixer' | 'filter' | 'amp' | 'lfo' | 'delay' | 'reverb';

const clampByte = (b: number) => Math.max(0, Math.min(127, Math.round(b)));

/** Linear continuous mapping over [min,max]. */
function lin(min: number, max: number) {
  return {
    toByte: (v: number) => clampByte(((v - min) / (max - min)) * 127),
    fromByte: (b: number) => min + (b / 127) * (max - min),
  };
}

/** Exponential cutoff: device computes 20 * 1000^(byte/127). */
const cutoff = {
  toByte: (hz: number) => clampByte((Math.log(hz / 20) / Math.log(1000)) * 127),
  fromByte: (b: number) => 20 * Math.pow(1000, b / 127),
};

/** Quadratic delay time: device computes MAX * (byte/127)^2 (fine short-end resolution). */
const delayTimeMax = 2.0;
const delayTimeCurve = {
  toByte: (s: number) => clampByte(Math.sqrt(s / delayTimeMax) * 127),
  fromByte: (b: number) => delayTimeMax * Math.pow(b / 127, 2),
};

const bool = {
  toByte: (v: number) => (v >= 0.5 ? 127 : 0),
  fromByte: (b: number) => (b >= 64 ? 1 : 0),
};

/** Enum index mapping with `count` options; CC value is the index itself. */
function enumMap(count: number) {
  return {
    toByte: (idx: number) => Math.max(0, Math.min(count - 1, Math.round(idx))),
    fromByte: (b: number) => Math.max(0, Math.min(count - 1, Math.round(b))),
  };
}

// ---- formatters -------------------------------------------------------------
const pct = (b: number) => `${Math.round((b / 127) * 100)}%`;
const fmtSecs = (s: number) => (s < 1 ? `${Math.round(s * 1000)} ms` : `${s.toFixed(2)} s`);
const secs = (min: number, max: number) => (b: number) => fmtSecs(min + (b / 127) * (max - min));
const secsOf = (fromByte: (b: number) => number) => (b: number) => fmtSecs(fromByte(b));
const hz = (fromByte: (b: number) => number) => (b: number) => {
  const f = fromByte(b);
  return f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${Math.round(f)} Hz`;
};
const plain = (fromByte: (b: number) => number, unit: string, digits = 1) => (b: number) =>
  `${fromByte(b).toFixed(digits)}${unit}`;
const onOff = (b: number) => (b >= 64 ? 'ON' : 'OFF');

export const OSC_WAVES = ['Sine', 'Tri', 'Saw', 'Sqr', 'Noise'];
export const LFO_WAVES = ['Sine', 'Tri', 'Saw', 'Sqr'];

// ---- spec factory helpers ---------------------------------------------------
function cont(
  id: ParamId, cc: number, label: string, group: GroupId, accent: Accent,
  map: { toByte: (v: number) => number; fromByte: (b: number) => number },
  read: (p: Preset) => number,
  format: (b: number) => string,
): ParamSpec {
  return { id, cc, label, group, accent, kind: 'continuous', ...map, read, format };
}

function toggle(
  id: ParamId, cc: number, label: string, group: GroupId, accent: Accent,
  read: (p: Preset) => number,
): ParamSpec {
  return { id, cc, label, group, accent, kind: 'bool', ...bool, read, format: onOff };
}

function choice(
  id: ParamId, cc: number, label: string, group: GroupId, accent: Accent,
  options: string[], read: (p: Preset) => number,
): ParamSpec {
  const m = enumMap(options.length);
  return {
    id, cc, label, group, accent, kind: 'enum', ...m, read, options,
    format: (b) => options[m.fromByte(b)] ?? '—',
  };
}

const norm = lin(0, 1);

// ---- the registry -----------------------------------------------------------
export const SPECS = [
  // OSC 1 (audio = blue)
  cont('osc1Level', 16, 'Level', 'osc1', 'audio', norm, (p) => p.osc1.level, pct),
  cont('osc1Octave', 17, 'Octave', 'osc1', 'audio', lin(-2, 2), (p) => p.osc1.octave, plainOct),
  cont('osc1Detune', 18, 'Detune', 'osc1', 'audio', lin(-100, 100), (p) => p.osc1.detune, cents),
  choice('osc1Wave', 111, 'Wave', 'osc1', 'audio', OSC_WAVES, (p) => p.osc1.waveform),
  toggle('osc1Vib', 112, 'Vibrato', 'osc1', 'mod', (p) => (p.osc1.vibrato ? 1 : 0)),

  // OSC 2
  cont('osc2Level', 19, 'Level', 'osc2', 'audio', norm, (p) => p.osc2.level, pct),
  cont('osc2Octave', 20, 'Octave', 'osc2', 'audio', lin(-2, 2), (p) => p.osc2.octave, plainOct),
  cont('osc2Detune', 21, 'Detune', 'osc2', 'audio', lin(-100, 100), (p) => p.osc2.detune, cents),
  choice('osc2Wave', 113, 'Wave', 'osc2', 'audio', OSC_WAVES, (p) => p.osc2.waveform),
  toggle('osc2Vib', 114, 'Vibrato', 'osc2', 'mod', (p) => (p.osc2.vibrato ? 1 : 0)),

  // OSC 3
  cont('osc3Level', 22, 'Level', 'osc3', 'audio', norm, (p) => p.osc3.level, pct),
  cont('osc3Octave', 23, 'Octave', 'osc3', 'audio', lin(-2, 2), (p) => p.osc3.octave, plainOct),
  cont('osc3Detune', 24, 'Detune', 'osc3', 'audio', lin(-100, 100), (p) => p.osc3.detune, cents),
  choice('osc3Wave', 115, 'Wave', 'osc3', 'audio', OSC_WAVES, (p) => p.osc3.waveform),
  toggle('osc3Vib', 116, 'Vibrato', 'osc3', 'mod', (p) => (p.osc3.vibrato ? 1 : 0)),

  // MIXER / glide
  cont('noise', 25, 'Noise', 'mixer', 'audio', norm, (p) => p.noiseLevel, pct),
  cont('portamento', 5, 'Glide', 'mixer', 'perf', norm, (p) => p.portamento, pct),

  // FILTER (modifiers)
  cont('filtCutoff', 74, 'Cutoff', 'filter', 'audio', cutoff, (p) => p.filter.cutoff, hz(cutoff.fromByte)),
  cont('filtReso', 71, 'Resonance', 'filter', 'audio', norm, (p) => p.filter.resonance, pct),
  cont('filtEnvAmt', 26, 'Env Amt', 'filter', 'mod', lin(-10000, 10000), (p) => p.filter.envAmount, plainK),
  cont('filtAttack', 27, 'Attack', 'filter', 'mod', lin(0, 5), (p) => p.filter.attack, secs(0, 5)),
  cont('filtDecay', 28, 'Decay', 'filter', 'mod', lin(0, 5), (p) => p.filter.decay, secs(0, 5)),
  cont('filtSustain', 29, 'Sustain', 'filter', 'mod', norm, (p) => p.filter.sustain, pct),
  cont('filtRelease', 30, 'Release', 'filter', 'mod', lin(0, 5), (p) => p.filter.release, secs(0, 5)),

  // AMP envelope (loudness contour)
  cont('ampAttack', 31, 'Attack', 'amp', 'perf', lin(0, 5), (p) => p.amp.attack, secs(0, 5)),
  cont('ampDecay', 102, 'Decay', 'amp', 'perf', lin(0, 5), (p) => p.amp.decay, secs(0, 5)),
  cont('ampSustain', 103, 'Sustain', 'amp', 'perf', norm, (p) => p.amp.sustain, pct),
  cont('ampRelease', 104, 'Release', 'amp', 'perf', lin(0, 5), (p) => p.amp.release, secs(0, 5)),

  // LFO (modulation = orange)
  toggle('lfoEnabled', 85, 'LFO', 'lfo', 'mod', (p) => (p.lfoEnabled ? 1 : 0)),
  cont('lfoFreq', 86, 'Rate', 'lfo', 'mod', lin(0, 20), (p) => p.lfo.frequency, plain(lin(0, 20).fromByte, ' Hz', 2)),
  choice('lfoWave', 87, 'Wave', 'lfo', 'mod', LFO_WAVES, (p) => p.lfo.waveform),
  cont('lfoVibAmt', 88, 'Vibrato', 'lfo', 'mod', lin(0, 20), (p) => p.lfo.vibratoAmount, plain(lin(0, 20).fromByte, '', 1)),
  cont('lfoFiltAmt', 89, 'Filter', 'lfo', 'mod', lin(0, 5000), (p) => p.lfo.filterAmount, hz(lin(0, 5000).fromByte)),

  // DELAY (audio)
  toggle('delayEnabled', 117, 'Delay', 'delay', 'audio', (p) => (p.delay.enabled ? 1 : 0)),
  cont('delayTime', 105, 'Time', 'delay', 'audio', delayTimeCurve, (p) => p.delay.time, secsOf(delayTimeCurve.fromByte)),
  cont('delayFeedback', 106, 'Feedback', 'delay', 'audio', norm, (p) => p.delay.feedback, pct),
  cont('delayMix', 107, 'Mix', 'delay', 'audio', norm, (p) => p.delay.mix, pct),

  // REVERB (audio)
  toggle('reverbEnabled', 118, 'Reverb', 'reverb', 'audio', (p) => (p.reverb.enabled ? 1 : 0)),
  cont('reverbSize', 108, 'Size', 'reverb', 'audio', norm, (p) => p.reverb.size, pct),
  cont('reverbDamping', 109, 'Damping', 'reverb', 'audio', norm, (p) => p.reverb.damping, pct),
  cont('reverbMix', 110, 'Mix', 'reverb', 'audio', norm, (p) => p.reverb.mix, pct),
] as const;

// formatters that reference maps defined above
function plainOct(b: number): string {
  const v = Math.round(lin(-2, 2).fromByte(b));
  return v > 0 ? `+${v}` : `${v}`;
}
function cents(b: number): string {
  const v = Math.round(lin(-100, 100).fromByte(b));
  return `${v > 0 ? '+' : ''}${v}`;
}
function plainK(b: number): string {
  const v = lin(-10000, 10000).fromByte(b);
  return `${(v / 1000).toFixed(1)}k`;
}

export type ParamId =
  | 'osc1Level' | 'osc1Octave' | 'osc1Detune' | 'osc1Wave' | 'osc1Vib'
  | 'osc2Level' | 'osc2Octave' | 'osc2Detune' | 'osc2Wave' | 'osc2Vib'
  | 'osc3Level' | 'osc3Octave' | 'osc3Detune' | 'osc3Wave' | 'osc3Vib'
  | 'noise' | 'portamento'
  | 'filtCutoff' | 'filtReso' | 'filtEnvAmt' | 'filtAttack' | 'filtDecay' | 'filtSustain' | 'filtRelease'
  | 'ampAttack' | 'ampDecay' | 'ampSustain' | 'ampRelease'
  | 'lfoEnabled' | 'lfoFreq' | 'lfoWave' | 'lfoVibAmt' | 'lfoFiltAmt'
  | 'delayEnabled' | 'delayTime' | 'delayFeedback' | 'delayMix'
  | 'reverbEnabled' | 'reverbSize' | 'reverbDamping' | 'reverbMix';

export const SPEC_BY_ID: Record<ParamId, ParamSpec> = Object.fromEntries(
  SPECS.map((s) => [s.id, s]),
) as Record<ParamId, ParamSpec>;

export type ParamBytes = Record<ParamId, number>;

/** Build the full stored-byte image for a preset (the MIDI state to display/send). */
export function presetToBytes(p: Preset): ParamBytes {
  const out = {} as ParamBytes;
  for (const s of SPECS) out[s.id] = s.toByte(s.read(p));
  return out;
}
