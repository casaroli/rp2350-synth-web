<script lang="ts">
  import { synth } from '../state/synth.svelte';
  import { CATEGORIES, categoryFor } from '../presetCategories';

  let search = $state('');
  let open = $state(false);

  interface Row { index: number; name: string; category: string; }

  let rows = $derived.by<Row[]>(() =>
    synth.presets.map((p) => ({ index: p.index, name: p.name, category: categoryFor(p.index) })),
  );

  let filtered = $derived.by<Row[]>(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q));
  });

  // group filtered rows by category preserving CATEGORIES order
  let groups = $derived.by(() => {
    const map = new Map<string, Row[]>();
    for (const r of filtered) {
      if (!map.has(r.category)) map.set(r.category, []);
      map.get(r.category)!.push(r);
    }
    return CATEGORIES.map((c) => ({ name: c.name, rows: map.get(c.name) ?? [] })).filter((g) => g.rows.length);
  });

  let currentName = $derived(synth.current?.name ?? '—');
  let currentCat = $derived(synth.currentIndex >= 0 ? categoryFor(synth.currentIndex) : '');

  function pick(index: number) {
    synth.loadPreset(index);
    open = false;
    search = '';
  }

  function focusOnMount(node: HTMLInputElement) {
    node.focus();
  }
</script>

<div class="patch">
  <button class="display" onclick={() => (open = !open)} disabled={!synth.presets.length}>
    <div class="screen">
      <div class="num">{synth.currentIndex >= 0 ? String(synth.currentIndex + 1).padStart(3, '0') : '---'}</div>
      <div class="meta">
        <div class="cat">{currentCat || 'PATCH LIBRARY'}</div>
        <div class="name">{synth.presets.length ? currentName : 'No bank loaded'}</div>
      </div>
      <div class="chev" class:open>▾</div>
    </div>
  </button>

  {#if open}
    <div class="dropdown">
      <input
        class="search"
        placeholder="Search presets…"
        bind:value={search}
        use:focusOnMount
      />
      <div class="list">
        {#each groups as g}
          <div class="group-name">{g.name}</div>
          {#each g.rows as r}
            <button class="item" class:active={r.index === synth.currentIndex} onclick={() => pick(r.index)}>
              <span class="i-num">{String(r.index + 1).padStart(3, '0')}</span>
              <span class="i-name">{r.name}</span>
            </button>
          {/each}
        {/each}
        {#if !groups.length}
          <div class="empty">No presets match “{search}”.</div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .patch { position: relative; min-width: 300px; }
  .display {
    width: 100%;
    border: none;
    padding: 0;
    background: none;
    cursor: pointer;
  }
  .display:disabled { cursor: default; opacity: 0.6; }
  .screen {
    display: flex;
    align-items: center;
    gap: 14px;
    background: var(--readout-bg);
    border-radius: 8px;
    padding: 8px 14px;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.7), 0 1px 0 var(--panel-hi);
    text-align: left;
  }
  .num {
    font-family: var(--font-display);
    font-size: 30px;
    font-weight: 600;
    color: var(--readout-ink);
    text-shadow: 0 0 8px var(--lamp-glow);
    letter-spacing: 0.04em;
  }
  .meta { flex: 1; min-width: 0; }
  .cat {
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--readout-ink) 70%, transparent);
  }
  .name {
    font-family: var(--font-display);
    font-size: 18px;
    color: var(--readout-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .chev { color: var(--readout-ink); font-size: 16px; transition: transform 0.15s ease; }
  .chev.open { transform: rotate(180deg); }

  .dropdown {
    position: absolute;
    z-index: 30;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    background: linear-gradient(var(--panel-1), var(--panel-2));
    border-radius: 10px;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5), inset 0 1px 0 var(--panel-hi);
    padding: 10px;
    max-height: 460px;
    display: flex;
    flex-direction: column;
  }
  .search {
    font-family: var(--font-label);
    font-size: 14px;
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid var(--module-line);
    background: var(--readout-bg);
    color: var(--readout-ink);
    margin-bottom: 8px;
  }
  .list { overflow-y: auto; }
  .group-name {
    position: sticky;
    top: 0;
    font-family: var(--font-display);
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--ink-soft);
    background: linear-gradient(var(--panel-1), var(--panel-1));
    padding: 6px 6px 3px;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    border: none;
    background: transparent;
    padding: 6px 8px;
    border-radius: 5px;
    text-align: left;
    color: var(--ink);
  }
  .item:hover { background: color-mix(in srgb, var(--accent-mod) 18%, transparent); }
  .item.active {
    background: var(--accent-mod);
    color: #fff;
  }
  .i-num { font-family: var(--font-display); font-size: 12px; color: var(--ink-soft); min-width: 28px; }
  .item.active .i-num { color: rgba(255, 255, 255, 0.8); }
  .i-name { font-size: 14px; }
  .empty { padding: 16px; color: var(--ink-soft); font-size: 13px; }
</style>
