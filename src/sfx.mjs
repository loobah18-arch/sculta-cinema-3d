import fs from 'node:fs';
import path from 'node:path';

// Pure synthesized PCM WAV sound effects matched to documentary story beats.
// Zero downloads, zero copyright issues.
function writeWav(outFile, samples, sr = 48000) {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    pcm[i] = Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767)));
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.byteLength, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.byteLength, 40);
  fs.writeFileSync(outFile, Buffer.concat([h, Buffer.from(pcm.buffer)]));
}

const sr = 48000;
const makeNoise = (len, seed = 1) => {
  let s = seed;
  const arr = new Float32Array(len);
  for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; arr[i] = (s / 2147483647) * 2 - 1; }
  return arr;
};

export function generateSfxBank(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const files = {};

  // 1. Deep subtle sub-bass documentary boom
  {
    const len = Math.floor(sr * 1.1);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const f = 92 * Math.exp(-t * 2.8) + 34;
      s[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 3.1) * 0.55;
    }
    files.boom = path.join(outDir, 'boom.wav');
    writeWav(files.boom, s, sr);
  }

  // 2. Metallic handcuff / lock clink
  {
    const len = Math.floor(sr * 0.35);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      s[i] = (Math.sin(2 * Math.PI * 2450 * t) * 0.32 + Math.sin(2 * Math.PI * 3870 * t) * 0.22 + Math.sin(2 * Math.PI * 5120 * t) * 0.14) * Math.exp(-t * 24);
    }
    files.clink = path.join(outDir, 'clink.wav');
    writeWav(files.clink, s, sr);
  }

  // 3. Tape deck click + subtle reel hiss
  {
    const len = Math.floor(sr * 0.65);
    const n = makeNoise(len, 42);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const click = t < 0.03 ? Math.sin(2 * Math.PI * 620 * t) * Math.exp(-t * 140) * 0.5 : 0;
      const hiss = n[i] * Math.min(1, t * 8) * Math.exp(-Math.max(0, t - 0.15) * 4) * 0.09;
      s[i] = click + hiss;
    }
    files.tape = path.join(outDir, 'tape.wav');
    writeWav(files.tape, s, sr);
  }

  // 4. Canvas slice swish
  {
    const len = Math.floor(sr * 0.42);
    const n = makeNoise(len, 99);
    const s = new Float32Array(len);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.sin(Math.min(1, t / 0.42) * Math.PI);
      const hp = n[i] - prev; prev = n[i];
      s[i] = hp * env * 0.28;
    }
    files.slice = path.join(outDir, 'slice.wav');
    writeWav(files.slice, s, sr);
  }

  // 5. Security door buzzer tone
  {
    const len = Math.floor(sr * 0.45);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const sq = Math.sign(Math.sin(2 * Math.PI * 165 * t)) * 0.14 + Math.sin(2 * Math.PI * 330 * t) * 0.08;
      s[i] = sq * Math.min(1, t * 40) * Math.min(1, (0.45 - t) * 30);
    }
    files.buzz = path.join(outDir, 'buzz.wav');
    writeWav(files.buzz, s, sr);
  }

  // 6. Quiet clock / watch tick
  {
    const len = Math.floor(sr * 0.14);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      s[i] = Math.sin(2 * Math.PI * 1950 * t) * Math.exp(-t * 68) * 0.34;
    }
    files.tick = path.join(outDir, 'tick.wav');
    writeWav(files.tick, s, sr);
  }

  return files;
}
