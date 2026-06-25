<script lang="ts">
  import type { Accent } from '../midi/ccmap';

  interface Props {
    value: number;            // 0..127
    label: string;
    readout: string;
    accent?: Accent;
    size?: number;            // px
    oninput: (byte: number) => void;
  }
  let { value, label, readout, accent = 'audio', size = 64, oninput }: Props = $props();

  const SWEEP = 270;          // degrees of travel
  const START = -135;         // angle at value 0
  const uid = `kn${Math.random().toString(36).slice(2, 8)}`;

  let angle = $derived(START + (value / 127) * SWEEP);

  // 11 tick marks around the active arc
  const ticks = Array.from({ length: 11 }, (_, i) => START + (i / 10) * SWEEP);

  let dragging = $state(false);
  let startY = 0;
  let startVal = 0;

  function onPointerDown(e: PointerEvent) {
    dragging = true;
    startY = e.clientY;
    startVal = value;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    const fine = e.shiftKey ? 0.25 : 1;
    // 200px of vertical travel spans the full range
    const delta = ((startY - e.clientY) / 200) * 127 * fine;
    oninput(Math.max(0, Math.min(127, startVal + delta)));
  }
  function onPointerUp(e: PointerEvent) {
    dragging = false;
    try { (e.currentTarget as Element).releasePointerCapture(e.pointerId); } catch {}
  }
  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const step = e.shiftKey ? 1 : 3;
    oninput(Math.max(0, Math.min(127, value + (e.deltaY < 0 ? step : -step))));
  }
  function onKey(e: KeyboardEvent) {
    const step = e.shiftKey ? 1 : 4;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { oninput(Math.min(127, value + step)); e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { oninput(Math.max(0, value - step)); e.preventDefault(); }
  }

  const R = 50; // viewbox radius space (100x100)
  function pt(deg: number, r: number) {
    const a = ((deg - 90) * Math.PI) / 180;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  }
  // active arc path from START to current angle
  let arc = $derived.by(() => {
    const [x0, y0] = pt(START, 42);
    const [x1, y1] = pt(angle, 42);
    const large = angle - START > 180 ? 1 : 0;
    return `M ${x0} ${y0} A 42 42 0 ${large} 1 ${x1} ${y1}`;
  });
</script>

<div class="knob" style="--sz:{size}px" title={label}>
  <svg
    viewBox="0 0 100 100"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin="0"
    aria-valuemax="127"
    aria-valuetext={readout}
    class:dragging
    class={`accent-${accent}`}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onwheel={onWheel}
    onkeydown={onKey}
  >
    <defs>
      <radialGradient id={`${uid}-collar`} cx="38%" cy="32%" r="75%">
        <stop offset="0%" stop-color="var(--knob-collar-1)" />
        <stop offset="62%" stop-color="var(--knob-collar-1)" />
        <stop offset="100%" stop-color="var(--knob-collar-2)" />
      </radialGradient>
      <radialGradient id={`${uid}-cap`} cx="40%" cy="32%" r="78%">
        <stop offset="0%" stop-color="var(--knob-cap-1)" />
        <stop offset="100%" stop-color="var(--knob-cap-2)" />
      </radialGradient>
      <linearGradient id={`${uid}-spec`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(255,255,255,0.5)" />
        <stop offset="45%" stop-color="rgba(255,255,255,0)" />
      </linearGradient>
    </defs>

    <!-- inactive guide arc -->
    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--module-line)" stroke-width="2.4" opacity="0.4" />
    <!-- active value arc (accent) -->
    <path d={arc} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" class="value-arc" />

    <!-- tick marks -->
    {#each ticks as t}
      {@const [ox, oy] = pt(t, 47)}
      {@const [ix, iy] = pt(t, 43)}
      <line x1={ox} y1={oy} x2={ix} y2={iy} stroke="var(--panel-engrave)" stroke-width="1.2" opacity="0.7" />
    {/each}

    <!-- knob body -->
    <circle cx="50" cy="52" r="34" fill="var(--knob-shadow)" opacity="0.5" />
    <circle cx="50" cy="50" r="33" fill={`url(#${uid}-collar)`} />
    <circle cx="50" cy="50" r="27" fill={`url(#${uid}-cap)`} />
    <circle cx="50" cy="50" r="27" fill={`url(#${uid}-spec)`} opacity="0.7" />

    <!-- knurled rim ticks -->
    {#each Array(36) as _, i}
      {@const [kx0, ky0] = pt((i / 36) * 360 - 90, 30)}
      {@const [kx1, ky1] = pt((i / 36) * 360 - 90, 27)}
      <line x1={kx0} y1={ky0} x2={kx1} y2={ky1} stroke="rgba(0,0,0,0.35)" stroke-width="0.7" />
    {/each}

    <!-- pointer -->
    <g transform={`rotate(${angle} 50 50)`}>
      <line x1="50" y1="50" x2="50" y2="26" stroke="var(--knob-pointer)" stroke-width="3" stroke-linecap="round" />
    </g>
  </svg>

  <div class="readout" aria-hidden="true">{readout}</div>
  <div class="label engraved">{label}</div>
</div>

<style>
  .knob {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    user-select: none;
    width: var(--sz);
  }
  svg {
    width: var(--sz);
    height: var(--sz);
    cursor: ns-resize;
    touch-action: none;
    outline: none;
    filter: drop-shadow(0 2px 3px var(--knob-shadow));
  }
  svg:focus-visible {
    filter: drop-shadow(0 0 4px var(--lamp-glow)) drop-shadow(0 2px 3px var(--knob-shadow));
  }
  .accent-audio { color: var(--accent-audio); }
  .accent-mod { color: var(--accent-mod); }
  .accent-perf { color: var(--accent-perf); }
  .value-arc { transition: none; }
  .readout {
    font-family: var(--font-display);
    font-size: 10px;
    letter-spacing: 0.02em;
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
    margin-top: 1px;
    white-space: nowrap;
  }
</style>
