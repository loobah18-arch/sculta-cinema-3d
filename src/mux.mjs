import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

function formatChunkArgs(batch, duration, outWav) {
  const inputs = ['-y', '-v', 'error'];
  const filters = [];
  const labels = [];
  batch.forEach((item, i) => {
    inputs.push('-i', item.file);
    const ms = Math.round(Math.max(0, item.at) * 1000);
    const vol = item.gain ?? 1.0;
    const lbl = `c${i}`;
    filters.push(`[${i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${vol},adelay=${ms}|${ms}[${lbl}]`);
    labels.push(`[${lbl}]`);
  });
  filters.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=longest,alimiter=limit=0.98[out]`);
  return [...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', '-t', duration.toFixed(3), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outWav];
}

async function mergeTracksBatched(items, duration, tmpDir, tag) {
  const valid = items.filter((x) => x?.file && fs.existsSync(x.file));
  const outWav = path.join(tmpDir, `._${tag}_merged_${process.pid}.wav`);
  if (!valid.length) {
    await run(['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', duration.toFixed(3), '-c:a', 'pcm_s16le', outWav]);
    return outWav;
  }
  const B = 16;
  const temps = [];
  try {
    for (let i = 0; i < valid.length; i += B) {
      const part = valid.slice(i, i + B);
      const pw = path.join(tmpDir, `._${tag}_b${temps.length}_${process.pid}.wav`);
      await run(formatChunkArgs(part, duration, pw));
      temps.push(pw);
    }
    if (temps.length === 1) {
      fs.renameSync(temps[0], outWav);
      temps.length = 0;
    } else {
      await run(formatChunkArgs(temps.map((f) => ({ file: f, at: 0, gain: 1.0 })), duration, outWav));
    }
  } finally {
    temps.forEach((f) => fs.rmSync(f, { force: true }));
  }
  return outWav;
}

async function measureLoudnorm(wavPath) {
  try {
    const txt = await runCap(['-hide_banner', '-nostats', '-i', wavPath, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-']);
    const m = txt.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
    if (m) {
      const s = JSON.parse(m[0]);
      if (s.input_i && s.input_i !== '-inf') {
        console.log(`[audio] two-pass linear loudnorm measured_I=${s.input_i} TP=${s.input_tp}`);
        return `loudnorm=I=-14:TP=-1.0:LRA=11:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`;
      }
    }
  } catch {}
  return 'loudnorm=I=-14:TP=-1.0:LRA=11';
}

export async function muxFinal({ video, voiceEntries, sfxEntries = [], musicWav, duration, outMp4, outW = 1080, outH = 1920, outFps = 30, crf = 19, lutFile = '' }) {
  const tmpDir = path.dirname(outMp4);
  const voiceWav = await mergeTracksBatched(voiceEntries.map((v) => ({ file: v.mp3, at: v.start, gain: 1.0 })), duration, tmpDir, 'v');
  const sfxWav = await mergeTracksBatched(sfxEntries.map((s) => ({ file: s.file, at: s.at, gain: s.gain ?? 0.28 })), duration, tmpDir, 's');
  const tmpPremix = path.join(tmpDir, `._premix_${process.pid}.wav`);

  try {
    await run([
      '-y', '-v', 'error',
      '-i', voiceWav,
      '-i', sfxWav,
      '-stream_loop', '-1', '-i', musicWav,
      '-filter_complex', [
        '[0:a]highpass=f=85,equalizer=f=3200:t=q:w=1.4:g=2.4,acompressor=threshold=-18dB:ratio=3:attack=5:release=60,volume=1.18,asplit=2[vmain][vsc]',
        '[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,equalizer=f=2800:t=q:w=1.2:g=-3,volume=0.40[mraw]',
        '[mraw][vsc]sidechaincompress=threshold=0.028:ratio=4:attack=35:release=450[mduck]',
        '[vmain][mduck][1:a]amix=inputs=3:normalize=0:duration=first,alimiter=limit=0.95[apremix]',
      ].join(';'),
      '-map', '[apremix]', '-t', duration.toFixed(3), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
      tmpPremix,
    ]);

    const loudnorm = await measureLoudnorm(tmpPremix);
    await run([
      '-y', '-v', 'error',
      '-i', video,
      '-i', tmpPremix,
      '-filter_complex', `[0:v]fps=${outFps},scale=${outW}:${outH}:flags=lanczos,eq=contrast=1.05:saturation=1.06${lutFile ? `,lut3d=file='${lutFile}'` : ''},vignette=PI/8,unsharp=5:5:0.40:5:5:0.0,format=yuv420p[vout];[1:a]${loudnorm},aresample=48000[aout]`,
      '-map', '[vout]', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf),
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-t', duration.toFixed(3), '-movflags', '+faststart',
      outMp4,
    ]);
  } finally {
    fs.rmSync(voiceWav, { force: true });
    fs.rmSync(sfxWav, { force: true });
    fs.rmSync(tmpPremix, { force: true });
  }
}

export const muxLong = (opts) => muxFinal({ ...opts, outW: 1920, outH: 1080, outFps: 30, crf: 23 });

const run = (args) => new Promise((res, rej) => {
  const p = spawn('ffmpeg', args, { stdio: 'inherit' });
  p.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));
});
const runCap = (args) => new Promise((res, rej) => {
  const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', (c) => { err += c.toString(); });
  p.on('close', (c) => (c === 0 ? res(err) : rej(new Error(`ffmpeg exited ${c}`))));
});
