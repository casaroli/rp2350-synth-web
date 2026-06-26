/**
 * LocalEngine — runs the synth's DSP in the browser via an AudioWorklet, so the
 * app is playable with no hardware. Thin wrapper over an AudioContext + the
 * synth-processor worklet: it converts a parsed Preset / param edits into plain
 * engineering-unit messages and forwards note/bend events. All CC->value scaling
 * lives on the main thread (ccmap.ts); the worklet only ever sees real units.
 */

import type { Preset } from '../midi/preset';
import type { ParamId } from '../midi/ccmap';

/** Map a parsed preset onto the worklet's param image (keys === ParamId). */
export function presetToEngineParams(p: Preset): Record<string, number> {
  return {
    osc1Level: p.osc1.level, osc1Octave: p.osc1.octave, osc1Detune: p.osc1.detune,
    osc1Wave: p.osc1.waveform, osc1Vib: p.osc1.vibrato ? 1 : 0,
    osc2Level: p.osc2.level, osc2Octave: p.osc2.octave, osc2Detune: p.osc2.detune,
    osc2Wave: p.osc2.waveform, osc2Vib: p.osc2.vibrato ? 1 : 0,
    osc3Level: p.osc3.level, osc3Octave: p.osc3.octave, osc3Detune: p.osc3.detune,
    osc3Wave: p.osc3.waveform, osc3Vib: p.osc3.vibrato ? 1 : 0,
    noise: p.noiseLevel, portamento: p.portamento,
    filtCutoff: p.filter.cutoff, filtReso: p.filter.resonance, filtEnvAmt: p.filter.envAmount,
    filtAttack: p.filter.attack, filtDecay: p.filter.decay,
    filtSustain: p.filter.sustain, filtRelease: p.filter.release,
    ampAttack: p.amp.attack, ampDecay: p.amp.decay,
    ampSustain: p.amp.sustain, ampRelease: p.amp.release,
    lfoEnabled: p.lfoEnabled ? 1 : 0, lfoFreq: p.lfo.frequency, lfoWave: p.lfo.waveform,
    lfoVibAmt: p.lfo.vibratoAmount, lfoFiltAmt: p.lfo.filterAmount,
    delayEnabled: p.delay.enabled ? 1 : 0, delayTime: p.delay.time,
    delayFeedback: p.delay.feedback, delayMix: p.delay.mix,
    reverbEnabled: p.reverb.enabled ? 1 : 0, reverbSize: p.reverb.size,
    reverbDamping: p.reverb.damping, reverbMix: p.reverb.mix,
  };
}

export class LocalEngine {
  private ctx: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;

  get running(): boolean {
    return this.node !== null;
  }

  /** Must be called from a user gesture (creates/resumes the AudioContext). */
  async start(): Promise<void> {
    if (this.node) {
      await this.ctx?.resume();
      return;
    }
    // Prefer 48 kHz to match the firmware's coefficients/tunings; fall back if
    // the browser/hardware refuses the requested rate.
    let ctx: AudioContext;
    try {
      ctx = new AudioContext({ sampleRate: 48000 });
    } catch {
      ctx = new AudioContext();
    }
    this.ctx = ctx;
    await ctx.audioWorklet.addModule(new URL('./synth-processor.js', import.meta.url));
    const node = new AudioWorkletNode(ctx, 'synth-processor', {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    node.connect(ctx.destination);
    this.node = node;
    await ctx.resume();
  }

  private post(msg: unknown): void {
    this.node?.port.postMessage(msg);
  }

  applyPreset(preset: Preset): void {
    this.post({ type: 'preset', params: presetToEngineParams(preset) });
  }

  /** Set one parameter in engineering units (Hz, seconds, 0..1, index, 0/1). */
  setParamValue(id: ParamId, value: number): void {
    this.post({ type: 'param', key: id, value });
  }

  /** velocity is 0..1. */
  noteOn(note: number, velocity: number): void {
    this.post({ type: 'noteOn', note, velocity });
  }

  noteOff(note: number): void {
    this.post({ type: 'noteOff', note });
  }

  pitchBend(factor: number): void {
    this.post({ type: 'pitchBend', factor });
  }

  panic(): void {
    this.post({ type: 'panic' });
  }

  async dispose(): Promise<void> {
    this.node?.disconnect();
    this.node = null;
    await this.ctx?.close();
    this.ctx = null;
  }
}
