<script lang="ts">
  import ConnectBar from './lib/components/ConnectBar.svelte';
  import Panel from './lib/components/Panel.svelte';
</script>

<main>
  <ConnectBar />
  <Panel />
  <footer>
    <span>Front-end-only WebMIDI editor · SysEx bank dump + Program Change + CC · no preset writes</span>
  </footer>
</main>

<style>
  main { min-height: 100vh; display: flex; flex-direction: column; }
  footer {
    margin-top: auto;
    padding: 14px 22px 26px;
    text-align: center;
    font-size: 11px;
    letter-spacing: 0.08em;
    color: var(--ink-soft);
    opacity: 0.7;
  }
</style>
