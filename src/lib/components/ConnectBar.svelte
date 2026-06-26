<script lang="ts">
  import { synth } from '../state/synth.svelte';
  import Lamp from './Lamp.svelte';
  import InfoModal from './InfoModal.svelte';

  let connected = $derived(synth.conn === 'connected');
  let showInfo = $state(false);
</script>

<div class="bar">
  <div class="brand">
    <span class="logo">◉</span>
    <div class="names">
      <strong>PicoDSP</strong>
      <small>Control Surface</small>
    </div>
  </div>

  <div class="conn">
    {#if synth.local}
      <span class="chip">● Local engine</span>
    {/if}
    {#if synth.conn === 'unsupported'}
      <span class="warn">Web MIDI unavailable — use Chrome, Edge or Opera (or try locally)</span>
      <button class="btn" onclick={() => synth.startLocal()}>Try locally</button>
    {:else if !connected}
      <button class="btn primary" onclick={() => synth.connect()} disabled={synth.conn === 'requesting'}>
        {synth.conn === 'requesting' ? 'Connecting…' : 'Connect MIDI'}
      </button>
      {#if !synth.local}
        <button class="btn" onclick={() => synth.startLocal()}>Try locally</button>
      {/if}
    {:else}
      <label class="sel">
        <span>In</span>
        <select value={synth.inputId} onchange={(e) => synth.selectInput((e.target as HTMLSelectElement).value)}>
          {#each synth.inputs as p}<option value={p.id}>{p.name}</option>{/each}
        </select>
      </label>
      <label class="sel">
        <span>Out</span>
        <select value={synth.outputId} onchange={(e) => synth.selectOutput((e.target as HTMLSelectElement).value)}>
          {#each synth.outputs as p}<option value={p.id}>{p.name}</option>{/each}
        </select>
      </label>
      <button class="btn" onclick={() => synth.requestBank()} disabled={synth.loading}>
        {synth.loading ? 'Loading…' : 'Reload Bank'}
      </button>
    {/if}
    <span class="status">
      <Lamp lit={connected} size={9} />
      <span class="msg">{synth.statusMessage}</span>
    </span>
  </div>

  <button class="theme" onclick={() => synth.toggleTheme()} title="Toggle theme">
    {synth.theme === 'skeuo' ? 'Skeuomorphic' : 'Neumorphic'}
  </button>
  <button class="info" onclick={() => (showInfo = true)} title="About" aria-label="About">i</button>
</div>

<InfoModal open={showInfo} onclose={() => (showInfo = false)} />

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 10px 18px;
    background: linear-gradient(var(--panel-2), var(--panel-3));
    border-bottom: 1px solid var(--module-line);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    flex-wrap: wrap;
  }
  .brand { display: flex; align-items: center; gap: 10px; }
  .logo {
    font-size: 26px;
    color: var(--accent-mod);
    text-shadow: 0 0 8px var(--lamp-glow);
  }
  .names { display: flex; flex-direction: column; line-height: 1.05; color: var(--ink); }
  .names strong { font-family: var(--font-display); letter-spacing: 0.16em; font-size: 16px; }
  .names small { color: var(--ink-soft); letter-spacing: 0.14em; font-size: 10px; text-transform: uppercase; }

  .conn { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .sel { display: flex; align-items: center; gap: 5px; color: var(--ink); font-size: 12px; }
  .sel span { font-family: var(--font-display); letter-spacing: 0.1em; color: var(--ink-soft); }
  select {
    font-family: var(--font-label);
    background: var(--readout-bg);
    color: var(--readout-ink);
    border: 1px solid var(--module-line);
    border-radius: 5px;
    padding: 4px 6px;
    max-width: 180px;
  }
  .btn {
    font-family: var(--font-display);
    letter-spacing: 0.08em;
    font-size: 12px;
    color: var(--ink);
    background: linear-gradient(var(--panel-1), var(--panel-3));
    border: 1px solid var(--module-line);
    border-radius: 6px;
    padding: 6px 12px;
    box-shadow: inset 0 1px 0 var(--panel-hi), 0 2px 3px rgba(0, 0, 0, 0.3);
  }
  .btn:hover { filter: brightness(1.05); }
  .btn:active { transform: translateY(1px); }
  .btn.primary { color: #fff; background: linear-gradient(var(--accent-mod), color-mix(in srgb, var(--accent-mod) 60%, #000)); }
  .btn:disabled { opacity: 0.5; cursor: default; }

  .chip {
    font-family: var(--font-display);
    letter-spacing: 0.08em;
    font-size: 11px;
    color: #fff;
    background: linear-gradient(var(--accent-audio), color-mix(in srgb, var(--accent-audio) 60%, #000));
    border-radius: 20px;
    padding: 4px 11px;
  }

  .status { display: flex; align-items: center; gap: 7px; }
  .msg { font-size: 11px; color: var(--ink-soft); max-width: 280px; }
  .warn { color: var(--accent-mod); font-size: 12px; }

  .theme {
    margin-left: auto;
    font-family: var(--font-display);
    letter-spacing: 0.1em;
    font-size: 11px;
    color: var(--ink);
    background: linear-gradient(var(--panel-1), var(--panel-3));
    border: 1px solid var(--module-line);
    border-radius: 20px;
    padding: 6px 14px;
    box-shadow: inset 0 1px 0 var(--panel-hi), 0 2px 3px rgba(0, 0, 0, 0.3);
  }

  .info {
    width: 30px;
    height: 30px;
    flex: none;
    font-family: var(--font-display);
    font-style: italic;
    font-size: 15px;
    color: var(--ink);
    background: linear-gradient(var(--panel-1), var(--panel-3));
    border: 1px solid var(--module-line);
    border-radius: 50%;
    box-shadow: inset 0 1px 0 var(--panel-hi), 0 2px 3px rgba(0, 0, 0, 0.3);
    cursor: pointer;
  }
  .info:hover { filter: brightness(1.08); }
  .info:active { transform: translateY(1px); }
</style>
