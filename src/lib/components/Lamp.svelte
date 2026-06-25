<script lang="ts">
  interface Props { lit: boolean; size?: number; }
  let { lit, size = 10 }: Props = $props();
</script>

<span class="lamp" class:lit style="--d:{size}px" aria-hidden="true"></span>

<style>
  .lamp {
    display: inline-block;
    width: var(--d);
    height: var(--d);
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #5a2a08, #200d02);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.6);
    transition: box-shadow 0.2s ease, background 0.2s ease;
  }
  .lamp.lit {
    background: radial-gradient(circle at 35% 30%, #fff2cc, var(--lamp) 60%, #c2660a);
    box-shadow: 0 0 8px var(--lamp-glow), 0 0 3px var(--lamp), inset 0 0 2px rgba(255, 255, 255, 0.8);
    animation: flicker 4s infinite;
  }
  @keyframes flicker {
    0%, 100% { opacity: 1; }
    47% { opacity: 0.96; }
    49% { opacity: 0.86; }
    51% { opacity: 0.98; }
  }
</style>
