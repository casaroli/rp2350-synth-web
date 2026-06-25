<script lang="ts">
  import type { Accent } from '../midi/ccmap';

  interface Props {
    on: boolean;
    label: string;
    accent?: Accent;
    onchange: (on: boolean) => void;
  }
  let { on, label, accent = 'mod', onchange }: Props = $props();

  function toggle() { onchange(!on); }
  function onKey(e: KeyboardEvent) {
    if (e.key === ' ' || e.key === 'Enter') { toggle(); e.preventDefault(); }
  }
</script>

<div class="rocker-wrap">
  <button
    type="button"
    class={`rocker accent-${accent}`}
    class:on
    role="switch"
    aria-checked={on}
    aria-label={label}
    onclick={toggle}
    onkeydown={onKey}
  >
    <span class="face up">I</span>
    <span class="face down">O</span>
    <span class="lamp" class:lit={on}></span>
  </button>
  <div class="label engraved">{label}</div>
</div>

<style>
  .rocker-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .accent-mod { --ac: var(--accent-mod); }
  .accent-audio { --ac: var(--accent-audio); }
  .accent-perf { --ac: var(--accent-perf); }
  .rocker {
    position: relative;
    width: 40px;
    height: 52px;
    border: none;
    border-radius: 6px;
    background: var(--switch-body);
    box-shadow: inset 0 2px 3px var(--switch-hi), 0 3px 5px rgba(0, 0, 0, 0.4);
    padding: 3px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    cursor: pointer;
  }
  .face {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-display);
    font-size: 13px;
    color: var(--switch-face-ink);
    border-radius: 4px;
    transition: all 0.12s ease;
  }
  /* the "up" half is lit (pressed in) when ON */
  .rocker.on .up {
    background: var(--ac);
    color: #fff;
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.5);
  }
  .rocker:not(.on) .down {
    background: var(--switch-down-bg);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.4);
    color: var(--switch-face-ink);
  }
  .lamp {
    position: absolute;
    top: 5px;
    right: 5px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #401a05;
  }
  .lamp.lit {
    background: var(--lamp);
    box-shadow: 0 0 6px var(--lamp-glow), 0 0 2px var(--lamp);
  }
  .label {
    font-size: 10px;
    letter-spacing: 0.1em;
    white-space: nowrap;
  }
</style>
