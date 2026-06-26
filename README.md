# PicoDSP — Control Surface

A front-end-only WebMIDI control surface for the
[**picoDSP-BLE**](https://github.com/casaroli/picoDSP-BLE) synth (RP2350).
Browse the device's preset bank, load patches, see every DSP parameter on
hand-crafted SVG knobs/sliders/switches, and tweak them live over MIDI CC —
**or run the synth's DSP locally in your browser** with no hardware at all.

Two switchable looks: **Skeuomorphic** (walnut + brushed aluminium, glossy
knobs, color-coded rockers, glowing lamps) and **Neumorphic** (soft monochrome
relief).

![skeuomorphic](docs/skeuo.png)

## Two ways to use it

**Hardware mode** — connect the synth over USB. The device has no "list presets"
command, so on connect the app sends a single SysEx **bank dump request**
(`F0 7D 01 01 F7`), receives the entire 28,672-byte storage image (all 128
presets) nibble-encoded, and parses every 200-byte preset struct locally.

- **Select a preset** → sends a MIDI Program Change *and* repaints all controls
  from the locally-parsed values (the device does not echo parameters back).
- **Tweak a control** → sends the mapped MIDI CC (scaled to match the device's
  `cc_map.rs` exactly). Knob drags are coalesced to one CC per parameter per
  animation frame.

Writing presets back to the device is intentionally out of scope.

**Local mode** — click **"Try it locally instead"** on the start screen. This
boots an in-browser [AudioWorklet](src/lib/audio/synth-processor.js) port of the
firmware's DSP (mono voice: 3 band-limited oscillators + noise, a 4-pole ZDF
ladder filter, two ADSR envelopes, an LFO, portamento, velocity and pitch bend,
then a stereo delay / reverb / widener chain) and loads the real factory bank.
The browser produces the audio; play it from the on-screen keyboard, your
computer keyboard, or an attached MIDI controller.

## Playable keyboard

A keyboard sits below the panel and works in both modes — mouse/touch, the
computer keyboard (the `A`–`L` row, `Z`/`X` to shift octave), and incoming MIDI
all drive whichever engine is active (the device in hardware mode, the local
engine in local mode).

## Requirements

- **Hardware mode** needs a **Chromium browser** (Chrome / Edge / Opera) — Web
  MIDI with SysEx is required and is unavailable in Firefox/Safari — and the
  synth connected over USB.
- **Local mode** works in any browser with Web Audio; an external MIDI keyboard
  additionally needs Web MIDI (Chromium).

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
  App.svelte                     shell (ConnectBar + Panel + Keyboard)
  theme/themes.css               design tokens per [data-theme]
  lib/
    midi/
      webmidi.ts                 Web MIDI access, port selection, message routing
      sysex.ts                   nibble codec + SysEx framing/parsing
      preset.ts                  storage-image -> Preset model (LE, #[repr(C)])
      ccmap.ts                   single source of truth: param <-> CC scaling
      program.ts                 Program Change / CC / note senders
    audio/
      synth-processor.js         AudioWorklet DSP port (voice + stereo FX)
      engine.ts                  LocalEngine: AudioContext + worklet lifecycle
      factory-bank.bin           the real 128 factory presets (storage image)
    state/synth.svelte.ts        runes store (mode routing, bank, live params)
    components/                  Knob, Slider, RockerSwitch, WaveSelector, Lamp,
                                 Module, Param, Panel, PresetMenu, ConnectBar,
                                 Keyboard, InfoModal
```

The wire protocol and the DSP both mirror the firmware. If a future firmware
bumps `STORAGE_VERSION` or the preset layout, update `src/lib/midi/preset.ts`
(offsets live in one place) and `ccmap.ts`; `factory-bank.bin` is regenerated
from the firmware's `get_default_presets()`.

## Credits & license

MIT © 2026 Marco Casaroli. See [LICENSE](LICENSE).

All credit for the original work belongs to the original authors:

- The **picoDSP-BLE** firmware and **[picoDSP](https://github.com/Na1w/picoDSP)**
  it derives from.
- The local DSP engine is a JavaScript port of
  **[infinitedsp-core](https://github.com/Na1w/infinitedsp)** by Fredrik
  Andersson (MIT).
