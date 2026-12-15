import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

export async function muxFinal({ video, voiceEntries, sfxEntries = [], musicWav, duration, outMp4, outW = 1080, outH = 1920 }) {
  const inputs = ['-y', '-v', 'error'];
  const filters = [];
  const vLabels = [];
  const sLabels = [];
  let idx = 0;

  for (const v of voiceEntries) {
    inputs.push('-i', v.mp3);
    const ms = Math.round(v.start * 1000);
    const lbl = `v${idx}`;
    filters.push(`[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${ms}|${ms}[${lbl}]`);
    vLabels.push(`[${lbl}]`);
    idx++;
  }
  for (const s of sfxEntries) {
    if (!s?.file || !fs.existsSync(s.file)) continue;
    inputs.push('-i', s.file);
    const ms = Math.round(Math.max(0, s.at) * 1000);
    const lbl = `s${idx}`;
    filters.push(`[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${s.gain ?? 0.32},adelay=${ms}|${ms}[${lbl}]`);
    sLabels.push(`[${lbl}]`);
    idx++;
  }
  inputs.push('-i', musicWav);
  const mIdx = idx++;
  filters.push(`${vLabels.join('')}amix=inputs=${vLabels.length}:normalize=0:duration=longest,highpass=f=85,equalizer=f=3200:t=q:w=1.4:g=2.5,acompressor=threshold=-18dB:ratio=3:attack=5:release=60,volume=1.18,asplit=2[vmain][vsc]`);
  filters.push(`[${mIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,equalizer=f=2800:t=q:w=1.2:g=-3,volume=0.45[mraw]`);
  filters.push(`[mraw][vsc]sidechaincompress=threshold=0.028:ratio=4:attack=35:release=450[mduck]`);
  const allMix = ['[vmain]', '[mduck]', ...sLabels];
  filters.push(`${allMix.join('')}amix=inputs=${allMix.length}:normalize=0:duration=longest,alimiter=limit=0.95[apremix]`);

  const tmpPremix = path.join(path.dirname(outMp4), `._premix_${process.pid}.wav`);
  try {
    await run([...inputs, '-filter_complex', filters.join(';'), '-map', '[apremix]', '-t', duration.toFixed(3), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', tmpPremix]);
    let loudnorm = 'loudnorm=I=-14:TP=-1.0:LRA=11';
    try {
      const txt = await runCap(['-hide_banner', '-nostats', '-i', tmpPremix, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-']);
      const m = txt.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
      if (m) {
        const s = JSON.parse(m[0]);
        if (s.input_i && s.input_i !== '-inf') {
          loudnorm = `loudnorm=I=-14:TP=-1.0:LRA=11:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`;
          console.log(`[audio] two-pass linear loudnorm measured_I=${s.input_i} TP=${s.input_tp}`);
        }
      }
    } catch {}
    await run([
      '-y', '-v', 'error', '-i', video, '-i', tmpPremix,
      '-filter_complex', `[0:v]scale=${outW}:${outH}:flags=lanczos,eq=contrast=1.06:saturation=1.08,vignette=PI/7,noise=alls=2:allf=t,unsharp=5:5:0.45:5:5:0.0,format=yuv420p[vout];[1:a]${loudnorm},aresample=48000[aout]`,
      '-map', '[vout]', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-t', duration.toFixed(3), '-movflags', '+faststart',
      outMp4,
    ]);
  } finally {
    fs.rmSync(tmpPremix, { force: true });
  }
}

const run = (args) => new Promise((res, rej) => {
  const p = spawn('ffmpeg', args, { stdio: 'inherit' });
  p.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));
});
const runCap = (args) => new Promise((res, rej) => {
  const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', (c) => { err += c.toString(); });
  p.on('close', (c) => (c === 0 ? res(err) : rej(new Error(`ffmpeg exited ${c}`))));
});
