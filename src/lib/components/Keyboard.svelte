<script lang="ts">
  import { onMount } from 'svelte';
  import { synth } from '../state/synth.svelte';

  const NUM_WHITE = 15; // two octaves (C..C)
  const WHITE_DEGREE = [0, 2, 4, 5, 7, 9, 11]; // semitone of each white key in an octave
  // White-key degrees that have a black key to their right (C,D,F,G,A).
  const HAS_BLACK_RIGHT = new Set([0, 1, 3, 4, 5]);
  // QWERTY -> semitone offset from the low C (Ableton-style two rows).
  const KEYMAP: Record<string, number> = {
    a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11,
    k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17,
  };

  let baseMidi = $state(48); // C3

  interface WKey { midi: number; deg: number; }
  let whites = $derived.by<WKey[]>(() => {
    const out: WKey[] = [];
    for (let i = 0; i < NUM_WHITE; i++) {
      const oct = Math.floor(i / 7);
      const deg = i % 7;
      out.push({ midi: baseMidi + oct * 12 + WHITE_DEGREE[deg], deg });
    }
    return out;
  });
  // Black keys sit between two whites: store the index of the white to their left.
  let blacks = $derived.by<{ midi: number; leftIndex: number }[]>(() =>
    whites
      .map((w, i) => ({ w, i }))
      .filter(({ w, i }) => i < NUM_WHITE - 1 && HAS_BLACK_RIGHT.has(w.deg))
      .map(({ w, i }) => ({ midi: w.midi + 1, leftIndex: i })),
  );

  const whitePct = 100 / NUM_WHITE;

  // --- pointer (mouse/touch) play, with glissando ---
  const mouseHeld = new Set<number>();
  let pointerDown = $state(false);

  function press(midi: number) {
    if (mouseHeld.has(midi)) return;
    mouseHeld.add(midi);
    synth.noteOn(midi);
  }
  function release(midi: number) {
    if (!mouseHeld.has(midi)) return;
    mouseHeld.delete(midi);
    synth.noteOff(midi);
  }
  function onDown(midi: number, e: PointerEvent) {
    pointerDown = true;
    press(midi);
    e.preventDefault();
  }
  function onEnter(midi: number) {
    if (pointerDown) press(midi);
  }

  // --- computer keyboard play ---
  const qwertyHeld = new Set<number>();
  function releaseAllQwerty() {
    for (const m of qwertyHeld) synth.noteOff(m);
    qwertyHeld.clear();
  }
  function shiftOctave(delta: number) {
    releaseAllQwerty();
    baseMidi = Math.max(0, Math.min(108, baseMidi + delta * 12));
  }

  onMount(() => {
    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === 'z') return shiftOctave(-1), e.preventDefault();
      if (k === 'x') return shiftOctave(1), e.preventDefault();
      const off = KEYMAP[k];
      if (off === undefined) return;
      const midi = baseMidi + off;
      if (!qwertyHeld.has(midi)) {
        qwertyHeld.add(midi);
        synth.noteOn(midi);
      }
      e.preventDefault();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const off = KEYMAP[e.key.toLowerCase()];
      if (off === undefined) return;
      const midi = baseMidi + off;
      if (qwertyHeld.has(midi)) {
        qwertyHeld.delete(midi);
        synth.noteOff(midi);
      }
    };
    const onUp = () => {
      pointerDown = false;
      for (const m of [...mouseHeld]) release(m);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      releaseAllQwerty();
    };
  });
</script>

<div class="kb">
  <div class="octave">
    <button onclick={() => shiftOctave(-1)} aria-label="Octave down">−</button>
    <span>C{Math.floor(baseMidi / 12) - 1}</span>
    <button onclick={() => shiftOctave(1)} aria-label="Octave up">+</button>
  </div>

  <div class="keys" role="group" aria-label="Playable keyboard">
    {#each whites as w (w.midi)}
      <button
        class="white"
        class:on={synth.activeNotes.has(w.midi)}
        style={`width:${whitePct}%`}
        onpointerdown={(e) => onDown(w.midi, e)}
        onpointerenter={() => onEnter(w.midi)}
        onpointerleave={() => release(w.midi)}
        aria-label={`Note ${w.midi}`}
      ></button>
    {/each}
    {#each blacks as b (b.midi)}
      <button
        class="black"
        class:on={synth.activeNotes.has(b.midi)}
        style={`left:${(b.leftIndex + 1) * whitePct}%`}
        onpointerdown={(e) => onDown(b.midi, e)}
        onpointerenter={() => onEnter(b.midi)}
        onpointerleave={() => release(b.midi)}
        aria-label={`Note ${b.midi}`}
      ></button>
    {/each}
  </div>
  <p class="hint">Play with the mouse or your computer keyboard (A–L row) · Z/X shift octave</p>
</div>

<style>
  .kb {
    width: fit-content;
    max-width: calc(100vw - 20px);
    margin: 0 auto 22px;
    padding: 14px 16px 10px;
    border-radius: 12px;
    background: linear-gradient(150deg, var(--panel-1), var(--panel-3));
    border: 1px solid var(--module-line);
    box-shadow: 0 14px 30px rgba(0, 0, 0, 0.4);
  }
  .octave {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-bottom: 10px;
    font-family: var(--font-display);
    letter-spacing: 0.1em;
    font-size: 12px;
    color: var(--ink);
  }
  .octave button {
    width: 26px;
    height: 26px;
    border-radius: 6px;
    border: 1px solid var(--module-line);
    background: linear-gradient(var(--panel-1), var(--panel-3));
    color: var(--ink);
    font-size: 16px;
    line-height: 1;
  }
  .octave button:active { transform: translateY(1px); }

  .keys {
    position: relative;
    display: flex;
    width: min(760px, calc(100vw - 60px));
    height: 150px;
    touch-action: none;
    user-select: none;
  }
  .white {
    height: 100%;
    background: linear-gradient(#fff, #e9e9ee);
    border: 1px solid #b6b6c0;
    border-radius: 0 0 5px 5px;
    box-shadow: inset 0 -6px 8px rgba(0, 0, 0, 0.12);
    padding: 0;
  }
  .white + .white { border-left: none; }
  .white.on { background: linear-gradient(var(--accent-audio), color-mix(in srgb, var(--accent-audio) 70%, #fff)); }

  .black {
    position: absolute;
    top: 0;
    transform: translateX(-50%);
    width: calc(100% / 15 * 0.62);
    height: 62%;
    background: linear-gradient(#2a2a30, #050507);
    border: 1px solid #000;
    border-radius: 0 0 4px 4px;
    box-shadow: 0 3px 4px rgba(0, 0, 0, 0.5);
    z-index: 2;
    padding: 0;
  }
  .black.on { background: linear-gradient(color-mix(in srgb, var(--accent-audio) 80%, #000), var(--accent-audio)); }

  .hint {
    margin: 8px 0 0;
    text-align: center;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--ink-soft);
    opacity: 0.75;
  }
</style>
