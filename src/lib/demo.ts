/**
 * Dev-only demo bank: builds a synthetic storage image (no hardware needed) so
 * the panel can be previewed offline. Activated with `?demo` in dev.
 */
import {
  HEADER_SIZE, PRESET_SIZE, STORAGE_IMAGE_SIZE, STORAGE_MAGIC, STORAGE_VERSION,
} from './midi/preset';
import { FACTORY_NAMES } from './midi/__tests__/factory-names';

const enc = new TextEncoder();

export function buildDemoImage(): Uint8Array {
  const img = new Uint8Array(STORAGE_IMAGE_SIZE);
  const dv = new DataView(img.buffer);
  dv.setUint32(0, STORAGE_MAGIC, true);
  dv.setUint32(4, STORAGE_VERSION, true);
  dv.setUint32(8, FACTORY_NAMES.length, true);

  FACTORY_NAMES.forEach((name, i) => {
    const b = HEADER_SIZE + i * PRESET_SIZE;
    img.set(enc.encode(name).subarray(0, 32), b);
    // give every preset a musically plausible default so knobs show life
    dv.setUint32(b + 32, 2, true);        // osc1 saw
    dv.setFloat32(b + 36, 0.9, true);     // osc1 level
    dv.setFloat32(b + 40, (i % 5) - 2, true); // osc1 octave
    dv.setUint32(b + 52, 2, true);        // osc2 saw
    dv.setFloat32(b + 56, 0.5, true);     // osc2 level
    dv.setFloat32(b + 64, 0.12 * (i % 7), true); // osc2 detune
    dv.setFloat32(b + 92, 0.1, true);     // noise
    dv.setFloat32(b + 100, 200 + (i % 40) * 220, true); // cutoff
    dv.setFloat32(b + 104, 0.35 + (i % 5) * 0.12, true); // resonance
    dv.setFloat32(b + 108, 2500, true);   // filter env amt
    dv.setFloat32(b + 112, 0.02, true);   // filt attack
    dv.setFloat32(b + 116, 0.4, true);    // filt decay
    dv.setFloat32(b + 120, 0.3, true);    // filt sustain
    dv.setFloat32(b + 124, 0.3, true);    // filt release
    dv.setFloat32(b + 128, 0.01, true);   // amp attack
    dv.setFloat32(b + 132, 0.3, true);    // amp decay
    dv.setFloat32(b + 136, 0.8, true);    // amp sustain
    dv.setFloat32(b + 140, 0.4, true);    // amp release
    dv.setUint32(b + 144, i % 3 === 0 ? 1 : 0, true); // lfo enabled
    dv.setFloat32(b + 148, 3.5, true);    // lfo freq
    dv.setFloat32(b + 156, 4, true);      // lfo vibrato amt
    dv.setFloat32(b + 160, 800, true);    // lfo filter amt
    dv.setFloat32(b + 164, 0.18, true);   // delay time
    dv.setFloat32(b + 168, 0.35, true);   // delay feedback
    dv.setFloat32(b + 172, 0.25, true);   // delay mix
    dv.setUint32(b + 176, i % 2, true);   // delay enabled
    dv.setFloat32(b + 180, 0.6, true);    // reverb size
    dv.setFloat32(b + 184, 0.4, true);    // reverb damping
    dv.setFloat32(b + 188, 0.2, true);    // reverb mix
    dv.setUint32(b + 192, (i + 1) % 2, true); // reverb enabled
  });
  return img;
}
