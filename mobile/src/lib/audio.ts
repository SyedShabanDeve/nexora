/**
 * Audio plumbing for voice.
 *
 * The awkward bit: `MediaRecorder` on Android produces WebM/Opus, and the
 * speech APIs reject it. So everything recorded is decoded, resampled to
 * 16 kHz mono and re-encoded as WAV before it goes anywhere. Doing that here
 * rather than asking the model to cope is what makes voice work at all.
 */

/** 16 kHz is what speech models want; anything higher is wasted upload. */
const TARGET_RATE = 16_000;

export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true); // header size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeText(36, "data");
  view.setUint32(40, samples.length * 2, true);

  // Float [-1, 1] to signed 16-bit, clamped — clipping sounds better than
  // the wraparound you get from letting it overflow.
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

/** Averages channels and resamples linearly. Good enough for speech. */
function toMono16k(audio: AudioBuffer): Float32Array {
  const channels = audio.numberOfChannels;
  const source = audio.getChannelData(0);

  let mono: Float32Array;
  if (channels === 1) {
    mono = source;
  } else {
    mono = new Float32Array(source.length);
    for (let c = 0; c < channels; c++) {
      const data = audio.getChannelData(c);
      for (let i = 0; i < data.length; i++) mono[i] += data[i] / channels;
    }
  }

  if (audio.sampleRate === TARGET_RATE) return mono;

  const ratio = audio.sampleRate / TARGET_RATE;
  const out = new Float32Array(Math.floor(mono.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const at = i * ratio;
    const lower = Math.floor(at);
    const upper = Math.min(lower + 1, mono.length - 1);
    const t = at - lower;
    out[i] = mono[lower] * (1 - t) + mono[upper] * t;
  }
  return out;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  // Chunked because String.fromCharCode blows the stack on a long argument
  // list, and a minute of audio is well past that limit.
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Decodes whatever MediaRecorder produced into a 16 kHz mono WAV. */
export async function blobToWavBase64(blob: Blob): Promise<string> {
  const bytes = await blob.arrayBuffer();
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(bytes);
    const mono = toMono16k(decoded);
    return arrayBufferToBase64(encodeWav(mono, TARGET_RATE));
  } finally {
    void context.close();
  }
}

/** Gemini returns headerless 24 kHz PCM; wrap it so an <audio> can play it. */
export function pcmBase64ToWavUrl(pcmBase64: string, sampleRate = 24_000): string {
  const pcm = new Int16Array(base64ToArrayBuffer(pcmBase64));
  const floats = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) floats[i] = pcm[i] / 0x8000;

  const wav = encodeWav(floats, sampleRate);
  return URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
}

/**
 * Picks a container the device can actually record. Android WebViews vary in
 * what they support, and an unsupported mimeType makes the constructor throw
 * rather than fall back.
 */
export function pickRecorderMimeType(): string | undefined {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported?.(type)) return type;
  }
  return undefined;
}
