import { describe, it, expect } from 'vitest';
import {
  HEADER_SIZE, PRESET_SIZE, STORAGE_IMAGE_SIZE, STORAGE_MAGIC, STORAGE_VERSION,
  parseStorageImage,
} from '../preset';
import { nibbleEncode, nibbleDecode, parseSysex, SYSEX_START, SYSEX_END, SYSEX_ID, SYSEX_MODEL, CMD_WRITE_REQ } from '../sysex';
import { presetToBytes, SPEC_BY_ID } from '../ccmap';
import { FACTORY_NAMES } from './factory-names';

const enc = new TextEncoder();

/** Build a storage image with the given names + a couple of known param values. */
function buildImage(names: string[]): Uint8Array {
  const img = new Uint8Array(STORAGE_IMAGE_SIZE);
  const dv = new DataView(img.buffer);
  dv.setUint32(0, STORAGE_MAGIC, true);
  dv.setUint32(4, STORAGE_VERSION, true);
  dv.setUint32(8, names.length, true);
  names.forEach((name, i) => {
    const base = HEADER_SIZE + i * PRESET_SIZE;
    img.set(enc.encode(name).subarray(0, 32), base); // name @0
  });
  // Seed preset 0 with recognizable filter + osc values to test offsets/endianness.
  const b0 = HEADER_SIZE;
  dv.setUint32(b0 + 32, 2, true);          // osc1.waveform = Saw
  dv.setFloat32(b0 + 36, 0.75, true);      // osc1.level
  dv.setFloat32(b0 + 100, 880.0, true);    // filter.cutoff Hz
  dv.setFloat32(b0 + 104, 0.5, true);      // filter.resonance
  dv.setUint32(b0 + 144, 1, true);         // lfo_enabled = true
  dv.setUint32(b0 + 176, 1, true);         // delay.enabled = true
  return img;
}

describe('nibble codec', () => {
  it('round-trips arbitrary bytes', () => {
    const src = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect([...nibbleDecode(nibbleEncode(src))]).toEqual([...src]);
  });
});

describe('storage image parser', () => {
  const image = buildImage(FACTORY_NAMES);

  it('reads all 128 factory preset names in order', () => {
    const presets = parseStorageImage(image);
    expect(presets.length).toBe(128);
    expect(presets.map((p) => p.name)).toEqual(FACTORY_NAMES);
  });

  it('decodes struct fields at the right offsets (LE)', () => {
    const p = parseStorageImage(image)[0];
    expect(p.osc1.waveform).toBe(2);
    expect(p.osc1.level).toBeCloseTo(0.75, 5);
    expect(p.filter.cutoff).toBeCloseTo(880, 3);
    expect(p.filter.resonance).toBeCloseTo(0.5, 5);
    expect(p.lfoEnabled).toBe(true);
    expect(p.delay.enabled).toBe(true);
  });

  it('parses through a full SysEx dump frame', () => {
    const payload = nibbleEncode(image);
    const frame = Uint8Array.from([SYSEX_START, SYSEX_ID, SYSEX_MODEL, CMD_WRITE_REQ, ...payload, SYSEX_END]);
    const msg = parseSysex(frame);
    expect(msg.kind).toBe('dump');
    if (msg.kind !== 'dump') return;
    const presets = parseStorageImage(msg.image);
    expect(presets[18].name).toBe('Lucky Man'); // first Lead
  });

  it('rejects a bad magic', () => {
    const bad = image.slice();
    bad[0] = 0;
    expect(() => parseStorageImage(bad)).toThrow();
  });
});

describe('ccmap scaling', () => {
  it('maps cutoff Hz to byte and back within one 7-bit step', () => {
    const spec = SPEC_BY_ID.filtCutoff;
    const byte = spec.toByte(880);
    // exponential curve quantized to 128 steps: ~2.6% per step, so allow ~4%
    expect(Math.abs(spec.fromByte(byte) - 880) / 880).toBeLessThan(0.04);
    expect(spec.toByte(20)).toBe(0);
    expect(spec.toByte(20000)).toBe(127);
  });

  it('encodes bools as >=64 and enums as index', () => {
    expect(SPEC_BY_ID.lfoEnabled.toByte(1)).toBe(127);
    expect(SPEC_BY_ID.lfoEnabled.toByte(0)).toBe(0);
    expect(SPEC_BY_ID.osc1Wave.toByte(4)).toBe(4);
  });

  it('builds a byte image for a parsed preset', () => {
    const p = parseStorageImage(buildImage(FACTORY_NAMES))[0];
    const bytes = presetToBytes(p);
    expect(bytes.osc1Level).toBe(SPEC_BY_ID.osc1Level.toByte(0.75));
    expect(bytes.filtReso).toBe(SPEC_BY_ID.filtReso.toByte(0.5));
    expect(bytes.lfoEnabled).toBe(127);
  });
});
