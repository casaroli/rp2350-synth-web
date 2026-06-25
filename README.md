# PicoDSP — Moog Control Surface

A beautiful, front-end-only WebMIDI control surface for the
[`rp2350-synth`](../rp2350-synth), styled after classic Moog hardware
(Minimoog Model D / Moog One). Browse the device's preset bank, load patches,
see every DSP parameter on hand-crafted SVG knobs/sliders/switches, and tweak
them live over MIDI CC.

Two switchable looks: **Skeuomorphic** (walnut + brushed aluminium, glossy
knobs, color-coded rockers, glowing lamps) and **Neumorphic** (soft monochrome
relief).

![skeuomorphic](docs/skeuo.png)

## How it works

The synth has no "list presets" command, so on connect the app sends a single
SysEx **bank dump request** (`F0 7D 01 01 F7`), receives the entire 28,672-byte
storage image (all 128 presets) nibble-encoded, and parses every 200-byte
preset struct locally.

- **Select a preset** → sends a MIDI Program Change *and* repaints all controls
  from the locally-parsed values (the device does not echo parameters back).
- **Tweak a control** → sends the mapped MIDI CC (scaled to match the device's
  `cc_map.rs` exactly). Knob drags are coalesced to one CC per parameter per
  animation frame.

Writing presets back to the device is intentionally out of scope.

## Requirements

A **Chromium browser** (Chrome / Edge / Opera) — Web MIDI with SysEx is required
and is not available in Firefox/Safari. The synth must be connected over USB.

## Develop

```bash
npm install
npm run dev          # http://localhost:5173
npm run dev          # then open /?demo for an offline preview (synthetic bank)
npm test             # parser / codec / cc-map unit tests
npm run build        # type-check + production build to dist/
```

## Layout

```
src/
  App.svelte                     shell (ConnectBar + Panel)
  theme/themes.css               design tokens per [data-theme]
  lib/
    midi/
      webmidi.ts                 Web MIDI access + port selection
      sysex.ts                   nibble codec + SysEx framing/parsing
      preset.ts                  storage-image -> Preset model (LE, #[repr(C)])
      ccmap.ts                   single source of truth: param <-> CC scaling
      program.ts                 Program Change / CC senders (rAF-throttled)
    presetCategories.ts          factory-bank category blocks
    state/synth.svelte.ts        runes store (engine, bank, live params, theme)
    components/                  Knob, Slider, RockerSwitch, WaveSelector,
                                 Lamp, Module, Param, Panel, PresetMenu,
                                 ConnectBar
```

The wire protocol mirrors the firmware in `rp2350-synth/src/control/{midi,cc_map}.rs`
and `rp2350-synth/src/data/presets.rs`. If a future firmware bumps
`STORAGE_VERSION` or the preset layout, update `src/lib/midi/preset.ts` (offsets
live in one place) and `ccmap.ts`.
