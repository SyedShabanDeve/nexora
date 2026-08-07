import { describe, expect, it } from "vitest";
import { arrayBufferToBase64, base64ToArrayBuffer, encodeWav } from "./audio";

/**
 * The speech APIs reject WebM/Opus, so everything recorded is re-encoded as
 * WAV before it goes anywhere. A wrong byte in this header is not a crash —
 * it is transcription silently returning nothing, which is much harder to
 * diagnose from a bug report.
 */

const read = (buffer: ArrayBuffer) => new DataView(buffer);
const text = (view: DataView, at: number, length: number) =>
  Array.from({ length }, (_, i) => String.fromCharCode(view.getUint8(at + i))).join("");

describe("encodeWav — the RIFF header", () => {
  const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const wav = encodeWav(samples, 16_000);
  const view = read(wav);

  it("is 44 bytes of header plus 16-bit samples", () => {
    expect(wav.byteLength).toBe(44 + samples.length * 2);
  });

  it("declares RIFF/WAVE/fmt/data in the right places", () => {
    expect(text(view, 0, 4)).toBe("RIFF");
    expect(text(view, 8, 4)).toBe("WAVE");
    expect(text(view, 12, 4)).toBe("fmt ");
    expect(text(view, 36, 4)).toBe("data");
  });

  it("declares mono 16-bit PCM at the rate it was given", () => {
    expect(view.getUint16(20, true)).toBe(1); // format: PCM
    expect(view.getUint16(22, true)).toBe(1); // channels: mono
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint16(34, true)).toBe(16); // bits per sample
  });

  it("gets the derived fields right", () => {
    // byte rate = rate × channels × bytes per sample; block align = 2 for mono 16-bit
    expect(view.getUint32(28, true)).toBe(16_000 * 2);
    expect(view.getUint16(32, true)).toBe(2);
    expect(view.getUint32(4, true)).toBe(36 + samples.length * 2);
    expect(view.getUint32(40, true)).toBe(samples.length * 2);
  });

  it("converts floats to signed 16-bit", () => {
    expect(view.getInt16(44, true)).toBe(0);
    // setInt16 truncates toward zero rather than rounding. The one-LSB
    // difference is inaudible, so the encoder leaves it alone.
    expect(view.getInt16(46, true)).toBe(Math.trunc(0.5 * 0x7fff));
    expect(view.getInt16(48, true)).toBe(-0.5 * 0x8000);
  });

  it("clamps rather than wrapping around", () => {
    // Wrapping turns a loud moment into a burst of noise that sounds like a
    // different word; clipping just sounds loud.
    const hot = encodeWav(new Float32Array([2, -2]), 16_000);
    const hotView = read(hot);
    expect(hotView.getInt16(44, true)).toBe(0x7fff);
    expect(hotView.getInt16(46, true)).toBe(-0x8000);
  });

  it("handles an empty recording without producing a broken file", () => {
    const empty = encodeWav(new Float32Array(0), 16_000);
    expect(empty.byteLength).toBe(44);
    expect(read(empty).getUint32(40, true)).toBe(0);
  });
});

describe("base64", () => {
  it("round-trips bytes unchanged", () => {
    const original = new Uint8Array([0, 1, 127, 128, 255, 42]);
    const back = new Uint8Array(base64ToArrayBuffer(arrayBufferToBase64(original.buffer)));
    expect(Array.from(back)).toEqual(Array.from(original));
  });

  it("survives a payload long enough to blow the argument limit", () => {
    // String.fromCharCode(...bytes) throws past ~65k arguments, which is a
    // few seconds of audio — the encoder chunks to avoid exactly that.
    const big = new Uint8Array(200_000).map((_, i) => i % 256);
    expect(() => arrayBufferToBase64(big.buffer)).not.toThrow();
    expect(base64ToArrayBuffer(arrayBufferToBase64(big.buffer)).byteLength).toBe(200_000);
  });
});
