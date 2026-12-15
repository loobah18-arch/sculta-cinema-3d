import fs from 'node:fs';

// Writes a seamless bar-aligned ambient documentary drone loop (small artifact, safe for -stream_loop -1).
export function writeSuspenseMusic(outWav, durationSec = 80, sampleRate = 48000) {
  const beatDur = 60 / 72; // 0.8333s
  const cycleSec = beatDur * 16; // 13.3333s = 4 bars
  const cycles = Math.max(1, Math.round(Math.min(durationSec, 80) / cycleSec));
  const loopSec = cycles * cycleSec;
  const n = Math.round(loopSec * sampleRate);
  const pcm = new Int16Array(n);
  const fade = Math.round(sampleRate * 0.25);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const bar = Math.floor(t / (beatDur * 4)) % 4;
    const root = [55.0, 58.27, 49.0, 51.91][bar]; // dark A1 -> Bb1 -> G1 -> Ab1 drone
    const pad = Math.sin(2 * Math.PI * root * t) * 0.24
      + Math.sin(2 * Math.PI * root * 1.5 * t) * 0.08
      + Math.sin(2 * Math.PI * root * 2 * t) * 0.07;
    const b = (t % beatDur) / beatDur;
    const sub = Math.exp(-b * 6.5) * Math.sin(2 * Math.PI * root * 2 * t) * 0.13;
    const lfo = 0.72 + 0.28 * Math.sin(2 * Math.PI * (t / loopSec) * 2);
    const edge = Math.min(1, i / fade, (n - 1 - i) / fade);
    pcm[i] = Math.max(-32767, Math.min(32767, Math.round((pad * lfo + sub) * edge * 0.56)));
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.byteLength, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(sampleRate, 24);
  h.writeUInt32LE(sampleRate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.byteLength, 40);
  fs.writeFileSync(outWav, Buffer.concat([h, Buffer.from(pcm.buffer)]));
  return loopSec;
}
