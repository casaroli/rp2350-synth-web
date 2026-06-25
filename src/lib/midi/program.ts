/**
 * High-level senders: Program Change (preset select), Control Change, and a
 * full-bank dump request. CC output is coalesced per-parameter to one message
 * per animation frame so knob drags can't flood USB-MIDI.
 */

import type { MidiEngine } from './webmidi';
import { buildDumpRequest } from './sysex';

const STATUS_CC = 0xb0; // channel 1
const STATUS_PC = 0xc0; // channel 1

export class MidiSender {
  private pending = new Map<number, number>(); // cc -> value
  private rafScheduled = false;

  constructor(
    private engine: MidiEngine,
    public channel = 0,
  ) {}

  requestDump(): void {
    this.engine.send(buildDumpRequest());
  }

  programChange(index: number): void {
    this.engine.send([STATUS_PC | this.channel, index & 0x7f]);
  }

  /** Queue a CC; flushed at most once per frame per CC number. */
  controlChange(cc: number, value: number): void {
    this.pending.set(cc, value & 0x7f);
    if (!this.rafScheduled) {
      this.rafScheduled = true;
      requestAnimationFrame(() => this.flush());
    }
  }

  /** Send a CC immediately (for discrete toggles / enum changes). */
  controlChangeNow(cc: number, value: number): void {
    this.pending.delete(cc);
    this.engine.send([STATUS_CC | this.channel, cc & 0x7f, value & 0x7f]);
  }

  private flush(): void {
    this.rafScheduled = false;
    for (const [cc, value] of this.pending) {
      this.engine.send([STATUS_CC | this.channel, cc & 0x7f, value]);
    }
    this.pending.clear();
  }
}
