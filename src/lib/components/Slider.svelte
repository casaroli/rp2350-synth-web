<script lang="ts">
  import type { Accent } from '../midi/ccmap';

  interface Props {
    value: number; // 0..127
    label: string;
    readout: string;
    accent?: Accent;
    height?: number;
    oninput: (byte: number) => void;
  }
  let { value, label, readout, accent = 'audio', height = 120, oninput }: Props = $props();

  let track: HTMLDivElement;
  let dragging = $state(false);

  function setFromClientY(clientY: number) {
    const r = track.getBoundingClientRect();
    const t = 1 - (clientY - r.top) / r.height; // 0 bottom .. 1 top
    oninput(Math.max(0, Math.min(127, t * 127)));
  }
  function onPointerDown(e: PointerEvent) {
    dragging = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setFromClientY(e.clientY);
    e.preventDefault();
  }
  function onPointerMove(e: PointerEvent) {
    if (dragging) setFromClientY(e.clientY);
  }
  function onPointerUp(e: PointerEvent) {
    dragging = false;
    try { (e.currentTarget as Element).releasePointerCapture(e.pointerId); } catch {}
  }
  function onKey(e: KeyboardEvent) {
    const step = e.shiftKey ? 1 : 4;
    if (e.key === 'ArrowUp') { oninput(Math.min(127, value + step)); e.preventDefault(); }
    if (e.key === 'ArrowDown') { oninput(Math.max(0, value - step)); e.preventDefault(); }
  }

  let pct = $derived((value / 127) * 100);
</script>

<div class="fader" style="--h:{height}px">
  <div
    class={`track accent-${accent}`}
    bind:this={track}
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin="0"
    aria-valuemax="127"
    aria-valuetext={readout}
    class:dragging
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onkeydown={onKey}
  >
    <div class="fill" style="height:{pct}%"></div>
    <div class="cap" style="bottom:calc({pct}% - 9px)">
      <span class="grip"></span>
    </div>
  </div>
  <div class="readout">{readout}</div>
  <div class="label engraved">{label}</div>
</div>

<style>
  .fader {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    user-select: none;
  }
  .track {
    position: relative;
    width: 16px;
    height: var(--h);
    border-radius: 8px;
    background: var(--slider-track);
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.7), inset 0 -1px 0 var(--panel-hi);
    cursor: ns-resize;
    touch-action: none;
    outline: none;
  }
  .track:focus-visible { box-shadow: inset 0 2px 5px rgba(0,0,0,0.7), 0 0 0 2px var(--lamp-glow); }
  .accent-audio { --fc: var(--accent-audio); }
  .accent-mod { --fc: var(--accent-mod); }
  .accent-perf { --fc: var(--accent-perf); }
  .fill {
    position: absolute;
    bottom: 0;
    left: 2px;
    right: 2px;
    border-radius: 6px;
    background: linear-gradient(var(--fc), color-mix(in srgb, var(--fc) 55%, #000));
    opacity: 0.85;
  }
  .cap {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    width: 30px;
    height: 18px;
    border-radius: 4px;
    background: linear-gradient(var(--slider-cap-1), var(--slider-cap-2));
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .grip {
    width: 22px;
    height: 2px;
    background: rgba(0, 0, 0, 0.45);
    box-shadow: 0 3px 0 rgba(0, 0, 0, 0.25), 0 -3px 0 rgba(0, 0, 0, 0.25);
  }
  .readout {
    font-family: var(--font-display);
    font-size: 10px;
    color: var(--readout-ink);
    background: var(--readout-bg);
    padding: 0 5px;
    border-radius: 3px;
    line-height: 14px;
    min-width: 38px;
    text-align: center;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.6);
  }
  .label {
    font-size: 10px;
    letter-spacing: 0.1em;
    white-space: nowrap;
  }
</style>
