<script lang="ts">
  interface Props {
    value: number;        // selected index
    options: string[];    // e.g. ['Sine','Tri','Saw','Sqr','Noise']
    label: string;
    onchange: (index: number) => void;
  }
  let { value, options, label, onchange }: Props = $props();

  // map an option name to a small waveform glyph path in a 24x16 viewBox
  function glyph(name: string): string {
    switch (name.toLowerCase()) {
      case 'sine': return 'M2 8 C5 1, 7 1, 10 8 S17 15, 22 8';
      case 'tri': return 'M2 13 L8 3 L14 13 L20 3 L22 7';
      case 'saw': return 'M2 13 L8 3 L8 13 L14 3 L14 13 L20 3';
      case 'sqr':
      case 'square': return 'M2 13 L2 4 L9 4 L9 13 L16 13 L16 4 L22 4';
      case 'noise': return 'M2 9 L4 4 L6 12 L8 5 L10 13 L12 3 L14 11 L16 6 L18 12 L20 5 L22 9';
      default: return 'M2 8 L22 8';
    }
  }
</script>

<div class="wave">
  <div class="seg" role="radiogroup" aria-label={label}>
    {#each options as opt, i}
      <button
        type="button"
        class="cell"
        class:active={i === value}
        role="radio"
        aria-checked={i === value}
        aria-label={opt}
        title={opt}
        onclick={() => onchange(i)}
      >
        <svg viewBox="0 0 24 16" aria-hidden="true">
          <path d={glyph(opt)} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" />
        </svg>
      </button>
    {/each}
  </div>
  <div class="label engraved">{label}</div>
</div>

<style>
  .wave {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .seg {
    display: flex;
    background: var(--readout-bg);
    border-radius: 6px;
    padding: 2px;
    gap: 2px;
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.7), 0 1px 0 var(--panel-hi);
  }
  .cell {
    width: 22px;
    height: 20px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--ink-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.12s ease;
  }
  .cell svg { width: 22px; height: 14px; }
  .cell:hover { color: var(--readout-ink); }
  .cell.active {
    background: linear-gradient(var(--panel-1), var(--panel-3));
    color: var(--accent-audio);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.5), inset 0 1px 0 var(--panel-hi);
  }
  .label {
    font-size: 10px;
    letter-spacing: 0.1em;
  }
</style>
