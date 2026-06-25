/**
 * SysEx framing + nibble codec for the rp2350-synth.
 *
 * Wire format (verified against rp2350-synth/src/control/midi.rs:606-705):
 *   Header bytes: F0 7D 01  <cmd>  ... F7
 *   Payload is nibbleized: each byte -> two bytes (high nibble first, then low).
 *
 *   Dump request  (host->device): F0 7D 01 01 F7
 *   Dump response (device->host): F0 7D 01 02 <nibbleized image> F7
 */

export const SYSEX_START = 0xf0;
export const SYSEX_END = 0xf7;
export const SYSEX_ID = 0x7d; // non-commercial manufacturer id
export const SYSEX_MODEL = 0x01;

export const CMD_DUMP_REQ = 0x01;
export const CMD_WRITE_REQ = 0x02;
export const CMD_WRITE_SUCCESS = 0x03;
export const CMD_WRITE_ERROR = 0x04;

/** Build the 5-byte "request full bank dump" message. */
export function buildDumpRequest(): Uint8Array {
  return Uint8Array.from([SYSEX_START, SYSEX_ID, SYSEX_MODEL, CMD_DUMP_REQ, SYSEX_END]);
}

/** Nibbleize: each byte -> [hi, lo]. */
export function nibbleEncode(bytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(bytes.length * 2);
  for (let i = 0; i < bytes.length; i++) {
    out[i * 2] = (bytes[i] >> 4) & 0x0f;
    out[i * 2 + 1] = bytes[i] & 0x0f;
  }
  return out;
}

/** De-nibbleize: pairs of [hi, lo] -> bytes. A trailing odd nibble is ignored. */
export function nibbleDecode(nibbles: Uint8Array): Uint8Array {
  const out = new Uint8Array(nibbles.length >> 1);
  for (let i = 0; i < out.length; i++) {
    out[i] = ((nibbles[i * 2] & 0x0f) << 4) | (nibbles[i * 2 + 1] & 0x0f);
  }
  return out;
}

export type SysexKind =
  | { kind: 'dump'; image: Uint8Array }
  | { kind: 'write-success' }
  | { kind: 'write-error'; code: number }
  | { kind: 'unknown'; cmd: number }
  | { kind: 'foreign' };

/**
 * Classify and decode an incoming complete SysEx message (including the F0..F7
 * frame). Returns `foreign` for messages that aren't ours.
 */
export function parseSysex(data: Uint8Array): SysexKind {
  if (
    data.length < 5 ||
    data[0] !== SYSEX_START ||
    data[1] !== SYSEX_ID ||
    data[2] !== SYSEX_MODEL ||
    data[data.length - 1] !== SYSEX_END
  ) {
    return { kind: 'foreign' };
  }
  const cmd = data[3];
  const payload = data.subarray(4, data.length - 1);
  switch (cmd) {
    case CMD_WRITE_REQ: // device sends the bank dump using WRITE_REQ
      return { kind: 'dump', image: nibbleDecode(payload) };
    case CMD_WRITE_SUCCESS:
      return { kind: 'write-success' };
    case CMD_WRITE_ERROR:
      return { kind: 'write-error', code: payload[0] ?? 0 };
    default:
      return { kind: 'unknown', cmd };
  }
}
