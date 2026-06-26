<script lang="ts">
  import ConnectBar from './lib/components/ConnectBar.svelte';
  import Panel from './lib/components/Panel.svelte';
  import Keyboard from './lib/components/Keyboard.svelte';
</script>

<main>
  <ConnectBar />
  <Panel />
  <Keyboard />
  <footer>
    <span>WebMIDI control surface · SysEx bank dump + Program Change + CC · or run the DSP locally in your browser</span>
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
