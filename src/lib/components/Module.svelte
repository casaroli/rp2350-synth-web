<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Accent } from '../midi/ccmap';

  interface Props {
    title: string;
    accent?: Accent;
    children: Snippet;
    header?: Snippet;
    /** stack controls vertically instead of wrapping horizontally */
    column?: boolean;
  }
  let { title, accent = 'audio', children, header, column = false }: Props = $props();
</script>

<section class={`module accent-${accent}`}>
  <div class="hdr">
    <span class="bar"></span>
    <h2 class="engraved">{title}</h2>
    {#if header}<div class="hdr-extra">{@render header()}</div>{/if}
  </div>
  <div class="body" class:column>
    {@render children()}
  </div>
</section>

<style>
  .module {
    position: relative;
    border-radius: 8px;
    padding: 8px 12px 12px;
    background:
      linear-gradient(var(--panel-1), var(--panel-2));
    box-shadow:
      inset 0 1px 0 var(--panel-hi),
      inset 0 0 0 1px var(--module-frame),
      0 2px 6px rgba(0, 0, 0, 0.35);
    display: flex;
    flex-direction: column;
  }
  .accent-audio { --mac: var(--accent-audio); }
  .accent-mod { --mac: var(--accent-mod); }
  .accent-perf { --mac: var(--accent-perf); }
  .hdr {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }
  .bar {
    width: 14px;
    height: 14px;
    border-radius: 3px;
    background: var(--mac);
    box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.4), 0 1px 2px rgba(0, 0, 0, 0.4);
  }
  h2 {
    margin: 0;
    font-size: 13px;
    letter-spacing: 0.18em;
  }
  .hdr-extra { margin-left: auto; }
  .body {
    display: flex;
    flex-wrap: wrap;
    gap: 14px 16px;
    align-items: flex-start;
    flex: 1;
  }
  .body.column {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 10px;
  }
</style>
