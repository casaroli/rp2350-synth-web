<script lang="ts">
  interface Props {
    open: boolean;
    onclose: () => void;
  }
  let { open, onclose }: Props = $props();

  const REPO = 'https://github.com/casaroli/picoDSP-BLE';

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window onkeydown={open ? onKey : undefined} />

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="backdrop" onclick={(e) => e.target === e.currentTarget && onclose()}>
    <div class="card" role="dialog" aria-modal="true" aria-label="About PicoDSP">
      <button class="close" onclick={onclose} aria-label="Close">×</button>

      <h2>PicoDSP <span>· Control Surface</span></h2>
      <p class="lead">
        A WebMIDI control surface for the picoDSP-BLE synth — browse and load the
        preset bank and tweak every DSP parameter live. It can also run the synth's
        DSP locally in your browser, playable from the on-screen or a MIDI keyboard.
      </p>

      <a class="repo" href={REPO} target="_blank" rel="noopener noreferrer">
        ↗ View the project on GitHub
      </a>

      <h3>License</h3>
      <p>
        MIT License · Copyright © 2026 Marco Casaroli. See the
        <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">LICENSE</a>
        for the full text.
      </p>

      <h3>Credits</h3>
      <ul>
        <li>
          Derived from <a href="https://github.com/Na1w/picoDSP" target="_blank" rel="noopener noreferrer">picoDSP</a>
          — all credit for the original work belongs to the picoDSP authors.
        </li>
        <li>
          The in-browser DSP engine is a port of
          <a href="https://github.com/Na1w/infinitedsp" target="_blank" rel="noopener noreferrer">infinitedsp-core</a>
          by Fredrik Andersson (MIT).
        </li>
      </ul>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(2px);
  }
  .card {
    position: relative;
    width: min(520px, 100%);
    max-height: calc(100vh - 40px);
    overflow-y: auto;
    padding: 26px 28px;
    border-radius: 12px;
    background: linear-gradient(150deg, var(--panel-1), var(--panel-3));
    border: 1px solid var(--module-line);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
    color: var(--ink);
  }
  .close {
    position: absolute;
    top: 12px;
    right: 14px;
    width: 30px;
    height: 30px;
    border-radius: 7px;
    border: 1px solid var(--module-line);
    background: linear-gradient(var(--panel-1), var(--panel-3));
    color: var(--ink);
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
  }
  .close:hover { filter: brightness(1.08); }

  h2 {
    margin: 0 30px 10px 0;
    font-family: var(--font-display);
    letter-spacing: 0.1em;
    font-size: 20px;
  }
  h2 span { color: var(--ink-soft); font-size: 13px; letter-spacing: 0.16em; }
  h3 {
    margin: 18px 0 6px;
    font-family: var(--font-display);
    letter-spacing: 0.12em;
    font-size: 12px;
    text-transform: uppercase;
    color: var(--ink-soft);
  }
  .lead { margin: 0 0 16px; font-size: 13px; line-height: 1.5; color: var(--ink-soft); }
  p { font-size: 13px; line-height: 1.5; margin: 0; }
  ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; color: var(--ink-soft); }

  a { color: var(--accent-mod); text-decoration: none; }
  a:hover { text-decoration: underline; }

  .repo {
    display: inline-block;
    margin-bottom: 4px;
    font-family: var(--font-display);
    letter-spacing: 0.06em;
    font-size: 13px;
    color: #fff;
    background: linear-gradient(var(--accent-mod), color-mix(in srgb, var(--accent-mod) 60%, #000));
    border-radius: 7px;
    padding: 9px 16px;
  }
  .repo:hover { filter: brightness(1.06); text-decoration: none; }
</style>
