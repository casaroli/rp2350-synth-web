<script lang="ts">
  import { synth } from '../state/synth.svelte';
  import Module from './Module.svelte';
  import Param from './Param.svelte';
  import PresetMenu from './PresetMenu.svelte';
  import type { ParamId } from '../midi/ccmap';

  const oscs: { n: number; oct: ParamId; det: ParamId; wave: ParamId; vib: ParamId }[] = [
    { n: 1, oct: 'osc1Octave', det: 'osc1Detune', wave: 'osc1Wave', vib: 'osc1Vib' },
    { n: 2, oct: 'osc2Octave', det: 'osc2Detune', wave: 'osc2Wave', vib: 'osc2Vib' },
    { n: 3, oct: 'osc3Octave', det: 'osc3Detune', wave: 'osc3Wave', vib: 'osc3Vib' },
  ];

  let dim = $derived(!synth.presets.length);
</script>

<div class="cabinet">
  <div class="cheek left"></div>

  <div class="faceplate" class:dim>
    <div class="topbar">
      <PresetMenu />
      <div class="sig engraved">picoDSP</div>
    </div>

    <div class="console-scroll">
      <div class="console">
        <!-- 1 · MODULATION -->
        <div class="col col-narrow">
          <Module title="Modulation · LFO" accent="mod" column>
            <div class="row lfo-head">
              <Param id="lfoEnabled" />
              <Param id="lfoWave" />
            </div>
            <div class="row even">
              <Param id="lfoFreq" />
              <Param id="lfoVibAmt" />
              <Param id="lfoFiltAmt" />
            </div>
          </Module>
        </div>

        <!-- 2 · OSCILLATOR BANK (three lines) over CONTROLLERS -->
        <div class="col">
          <Module title="Oscillator Bank" accent="audio" column>
            {#each oscs as o}
              <div class="osc-line">
                <span class="osc-tag">{o.n}</span>
                <Param id={o.wave} />
                <Param id={o.oct} size={50} />
                <Param id={o.det} size={50} />
                <Param id={o.vib} />
              </div>
            {/each}
          </Module>
          <Module title="Controllers" accent="perf" column>
            <Param id="portamento" />
          </Module>
        </div>

        <!-- 3 · MIXER (osc volumes + noise) -->
        <div class="col col-narrow">
          <Module title="Mixer" accent="audio" column>
            <div class="mix-line"><Param id="osc1Level" size={50} label="Osc 1" /></div>
            <div class="mix-line"><Param id="osc2Level" size={50} label="Osc 2" /></div>
            <div class="mix-line"><Param id="osc3Level" size={50} label="Osc 3" /></div>
            <div class="mix-line noise"><Param id="noise" size={50} label="Noise" /></div>
          </Module>
        </div>

        <!-- 4 · FILTER (modifiers + contour) over AMPLIFIER (loudness contour) -->
        <div class="col">
          <Module title="Modifiers · Ladder Filter" accent="audio" column>
            <div class="row even">
              <Param id="filtCutoff" size={64} />
              <Param id="filtReso" size={64} />
              <Param id="filtEnvAmt" size={64} />
            </div>
            <div class="row even">
              <Param id="filtAttack" variant="slider" />
              <Param id="filtDecay" variant="slider" />
              <Param id="filtSustain" variant="slider" />
              <Param id="filtRelease" variant="slider" />
            </div>
          </Module>
          <Module title="Amplifier · Contour" accent="perf" column>
            <div class="row even">
              <Param id="ampAttack" variant="slider" />
              <Param id="ampDecay" variant="slider" />
              <Param id="ampSustain" variant="slider" />
              <Param id="ampRelease" variant="slider" />
            </div>
          </Module>
        </div>

        <!-- 5 · EFFECTS -->
        <div class="col">
          <Module title="Delay" accent="audio" column>
            <div class="fx-grid">
              <Param id="delayEnabled" />
              <Param id="delayTime" />
              <Param id="delayFeedback" />
              <Param id="delayMix" />
            </div>
          </Module>
          <Module title="Reverb" accent="audio" column>
            <div class="fx-grid">
              <Param id="reverbEnabled" />
              <Param id="reverbSize" />
              <Param id="reverbDamping" />
              <Param id="reverbMix" />
            </div>
          </Module>
        </div>
      </div>
    </div>

    {#if dim}
      <div class="veil">
        <div class="veil-card">
          <p>Connect the synth and load its preset bank to begin.</p>
          <div class="veil-or"><span>or</span></div>
          <button class="try-local" onclick={() => synth.startLocal()}>
            Try it locally instead
          </button>
          <small>Runs the synth's DSP in your browser — no hardware needed.</small>
        </div>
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
    width: fit-content;
    max-width: calc(100vw - 20px);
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
    min-width: 0;
    padding: 18px 22px 26px;
    background:
      repeating-linear-gradient(90deg,
        rgba(255,255,255,0.05) 0px, rgba(0,0,0,0.04) 1px, rgba(255,255,255,0.03) 2px),
      linear-gradient(150deg, var(--panel-1), var(--panel-3));
    background-blend-mode: overlay;
  }
  .faceplate.dim .console { filter: grayscale(0.35) brightness(0.96); pointer-events: none; opacity: 0.85; }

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

  /* horizontal signal-flow console — wraps to keep order on narrow screens */
  .console-scroll { overflow-x: auto; padding-bottom: 6px; }
  .console {
    /* shared row height keeps each mixer level aligned with its oscillator line */
    --osc-row-h: 96px;
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    align-items: stretch;
  }
  /* vertical engraved divider between columns, Minimoog-style */
  .col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: none;
  }
  .col + .col { border-left: 1px solid var(--module-line); padding-left: 14px; margin-left: -2px; }
  .col-narrow :global(.module) { min-width: 0; }
  .col > :global(.module) { flex: 1; }

  .row { display: flex; gap: 14px 16px; align-items: flex-start; flex-wrap: wrap; }
  /* spread a row's controls evenly across the full module width so the filter
     knobs and the filter/amp envelope sliders stay balanced and aligned */
  .row.even { justify-content: space-between; flex-wrap: nowrap; }
  /* line the LFO wave selector up with the bypass switch beside it,
     and spread the pair across the remaining width of the module */
  .lfo-head { align-items: center; justify-content: space-evenly; }

  /* delay & reverb: even 2x2 grid, spread to the module edges so the two
     columns/rows stay balanced like the envelope rows */
  .fx-grid {
    display: grid;
    grid-template-columns: auto auto;
    justify-content: space-between;
    width: 100%;
    gap: 16px;
    align-items: center;
  }

  /* one mixer level — same row rhythm as an oscillator line so they align */
  .mix-line {
    box-sizing: border-box;
    height: var(--osc-row-h);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 5px 0;
  }
  .mix-line + .mix-line { border-top: 1px dashed var(--module-line); }
  /* noise sits below the three osc levels, set off by a firmer divider,
     and floats centered in whatever space the column has left over */
  .mix-line.noise {
    border-top: 1px solid var(--module-line);
    height: auto;
    flex: 1;
  }

  /* one oscillator line */
  .osc-line {
    box-sizing: border-box;
    height: var(--osc-row-h);
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 5px 0;
  }
  .osc-line + .osc-line { border-top: 1px dashed var(--module-line); }
  .osc-tag {
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 600;
    color: #fff;
    background: var(--accent-audio);
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.4), 0 1px 2px rgba(0, 0, 0, 0.4);
    flex: none;
  }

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
  .veil-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    background: var(--panel-1);
    padding: 22px 28px;
    border-radius: 10px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
    text-align: center;
  }
  .veil-card p {
    margin: 0;
    font-family: var(--font-display);
    letter-spacing: 0.12em;
    color: var(--ink);
  }
  .veil-card small { color: var(--ink-soft); font-size: 11px; letter-spacing: 0.04em; }
  .veil-or {
    display: flex;
    align-items: center;
    width: 100%;
    color: var(--ink-soft);
    font-size: 11px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .veil-or::before,
  .veil-or::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--module-line);
  }
  .veil-or span { padding: 0 10px; }
  .try-local {
    font-family: var(--font-display);
    letter-spacing: 0.1em;
    font-size: 13px;
    color: #fff;
    background: linear-gradient(var(--accent-audio), color-mix(in srgb, var(--accent-audio) 60%, #000));
    border: 1px solid color-mix(in srgb, var(--accent-audio) 60%, #000);
    border-radius: 7px;
    padding: 10px 18px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 3px 8px rgba(0, 0, 0, 0.4);
    cursor: pointer;
  }
  .try-local:hover { filter: brightness(1.06); }
  .try-local:active { transform: translateY(1px); }
</style>
