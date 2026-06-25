<script lang="ts">
  import { synth } from '../state/synth.svelte';
  import Module from './Module.svelte';
  import Param from './Param.svelte';
  import PresetMenu from './PresetMenu.svelte';
  import type { ParamId } from '../midi/ccmap';

  const oscs: { title: string; level: ParamId; oct: ParamId; det: ParamId; wave: ParamId; vib: ParamId }[] = [
    { title: 'Oscillator 1', level: 'osc1Level', oct: 'osc1Octave', det: 'osc1Detune', wave: 'osc1Wave', vib: 'osc1Vib' },
    { title: 'Oscillator 2', level: 'osc2Level', oct: 'osc2Octave', det: 'osc2Detune', wave: 'osc2Wave', vib: 'osc2Vib' },
    { title: 'Oscillator 3', level: 'osc3Level', oct: 'osc3Octave', det: 'osc3Detune', wave: 'osc3Wave', vib: 'osc3Vib' },
  ];

  let dim = $derived(!synth.presets.length);
</script>

<div class="cabinet">
  <div class="cheek left"></div>

  <div class="faceplate" class:dim>
    <div class="topbar">
      <PresetMenu />
      <div class="sig engraved">picoDSP&nbsp;·&nbsp;rp2350 synthesizer</div>
    </div>

    <div class="rows">
      <!-- OSCILLATOR BANK -->
      <div class="rack">
        {#each oscs as o}
          <Module title={o.title} accent="audio">
            <Param id={o.wave} />
            <Param id={o.level} />
            <Param id={o.oct} />
            <Param id={o.det} />
            <Param id={o.vib} />
          </Module>
        {/each}
      </div>

      <div class="rack">
        <!-- MIXER -->
        <Module title="Mixer" accent="audio">
          <Param id="noise" />
          <Param id="portamento" />
        </Module>

        <!-- MODIFIERS / FILTER -->
        <Module title="Modifiers · Ladder Filter" accent="audio">
          <Param id="filtCutoff" size={72} />
          <Param id="filtReso" size={72} />
          <Param id="filtEnvAmt" />
          <Param id="filtAttack" variant="slider" />
          <Param id="filtDecay" variant="slider" />
          <Param id="filtSustain" variant="slider" />
          <Param id="filtRelease" variant="slider" />
        </Module>

        <!-- LOUDNESS CONTOUR -->
        <Module title="Loudness Contour" accent="perf">
          <Param id="ampAttack" variant="slider" />
          <Param id="ampDecay" variant="slider" />
          <Param id="ampSustain" variant="slider" />
          <Param id="ampRelease" variant="slider" />
        </Module>
      </div>

      <div class="rack">
        <!-- MODULATION / LFO -->
        <Module title="Modulation · LFO" accent="mod">
          <Param id="lfoEnabled" />
          <Param id="lfoWave" />
          <Param id="lfoFreq" />
          <Param id="lfoVibAmt" />
          <Param id="lfoFiltAmt" />
        </Module>

        <!-- DELAY -->
        <Module title="Delay" accent="audio">
          <Param id="delayEnabled" />
          <Param id="delayTime" />
          <Param id="delayFeedback" />
          <Param id="delayMix" />
        </Module>

        <!-- REVERB -->
        <Module title="Reverb" accent="audio">
          <Param id="reverbEnabled" />
          <Param id="reverbSize" />
          <Param id="reverbDamping" />
          <Param id="reverbMix" />
        </Module>
      </div>
    </div>

    {#if dim}
      <div class="veil">
        <p>Connect the synth and load its preset bank to begin.</p>
      </div>
    {/if}
  </div>

  <div class="cheek right"></div>
</div>

<style>
  .cabinet {
    display: flex;
    align-items: stretch;
    margin: 22px auto;
    max-width: 1320px;
    border-radius: 14px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  }

  /* walnut wood side cheeks */
  .cheek {
    width: 30px;
    flex: none;
    background:
      repeating-linear-gradient(92deg,
        var(--wood-1) 0px, var(--wood-2) 3px, var(--wood-light) 5px, var(--wood-1) 9px),
      linear-gradient(var(--wood-light), var(--wood-dark));
    background-blend-mode: overlay;
    border: 1px solid var(--wood-edge);
  }
  .cheek.left { border-radius: 14px 0 0 14px; box-shadow: inset -6px 0 10px rgba(0,0,0,0.4); }
  .cheek.right { border-radius: 0 14px 14px 0; box-shadow: inset 6px 0 10px rgba(0,0,0,0.4); }

  /* brushed-aluminium faceplate */
  .faceplate {
    position: relative;
    flex: 1;
    padding: 18px 22px 26px;
    background:
      repeating-linear-gradient(90deg,
        rgba(255,255,255,0.05) 0px, rgba(0,0,0,0.04) 1px, rgba(255,255,255,0.03) 2px),
      linear-gradient(150deg, var(--panel-1), var(--panel-3));
    background-blend-mode: overlay;
  }
  .faceplate.dim .rows { filter: grayscale(0.35) brightness(0.96); pointer-events: none; opacity: 0.85; }

  .topbar {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 18px;
    flex-wrap: wrap;
  }
  .sig {
    margin-left: auto;
    font-size: 11px;
    letter-spacing: 0.2em;
  }

  .rows { display: flex; flex-direction: column; gap: 16px; }
  .rack {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    align-items: stretch;
  }
  .rack > :global(.module) { flex: 1 1 auto; }

  .veil {
    position: absolute;
    inset: 60px 22px 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    background: color-mix(in srgb, var(--readout-bg) 35%, transparent);
    backdrop-filter: blur(1px);
  }
  .veil p {
    font-family: var(--font-display);
    letter-spacing: 0.12em;
    color: var(--ink);
    background: var(--panel-1);
    padding: 14px 22px;
    border-radius: 8px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
  }
</style>
