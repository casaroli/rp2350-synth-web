<script lang="ts">
  import { synth } from '../state/synth.svelte';
  import { SPEC_BY_ID, type ParamId } from '../midi/ccmap';
  import Knob from './Knob.svelte';
  import Slider from './Slider.svelte';
  import RockerSwitch from './RockerSwitch.svelte';
  import WaveSelector from './WaveSelector.svelte';

  interface Props {
    id: ParamId;
    variant?: 'knob' | 'slider';
    size?: number;
  }
  let { id, variant = 'knob', size = 60 }: Props = $props();

  let spec = $derived(SPEC_BY_ID[id]);
  let value = $derived(synth.params[id] ?? 0);
  let readout = $derived(spec.format(value));
</script>

{#if spec.kind === 'bool'}
  <RockerSwitch
    on={value >= 64}
    label={spec.label}
    accent={spec.accent}
    onchange={(on) => synth.setParamNow(id, on ? 127 : 0)}
  />
{:else if spec.kind === 'enum'}
  <WaveSelector
    value={spec.fromByte(value)}
    options={spec.options ?? []}
    label={spec.label}
    onchange={(i) => synth.setParamNow(id, i)}
  />
{:else if variant === 'slider'}
  <Slider
    {value}
    label={spec.label}
    {readout}
    accent={spec.accent}
    oninput={(b) => synth.setParam(id, b)}
  />
{:else}
  <Knob
    {value}
    {size}
    label={spec.label}
    {readout}
    accent={spec.accent}
    oninput={(b) => synth.setParam(id, b)}
  />
{/if}
