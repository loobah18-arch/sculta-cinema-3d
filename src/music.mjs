import fs from 'node:fs';

export function writeSuspenseMusic(outWav, durationSec = 50, sampleRate = 48000) {
  const n = Math.ceil((durationSec + 1) * sampleRate);
  const pcm = new Int16Array(n);
  const beatDur = 60 / 72;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const bar = Math.floor(t / (beatDur * 4)) % 4;
    const root = [55.0, 58.27, 49.0, 51.91][bar]; // dark A1 -> Bb1 -> G1 -> Ab1 museum drone
    const pad = Math.sin(2 * Math.PI * root * t) * 0.25 + Math.sin(2 * Math.PI * root * 1.5 * t) * 0.09 + Math.sin(2 * Math.PI * root * 2 * t) * 0.08;
    const b = (t % beatDur) / beatDur;
    const sub = Math.exp(-b * 6.5) * Math.sin(2 * Math.PI * root * 2 * t) * 0.14;
    const env = Math.min(1, t / 1.2) * Math.min(1, Math.max(0, (durationSec + 0.5 - t) / 1.8));
    pcm[i] = Math.max(-32767, Math.min(32767, Math.round((pad * (0.7 + 0.3 * Math.sin(2 * Math.PI * 0.16 * t)) + sub) * env * 0.6)));
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.byteLength, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(sampleRate, 24);
  h.writeUInt32LE(sampleRate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.byteLength, 40);
  fs.writeFileSync(outWav, Buffer.concat([h, Buffer.from(pcm.buffer)]));
}
