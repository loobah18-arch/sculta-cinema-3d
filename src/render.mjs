import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import { CASE_DATA } from './script_data.mjs';
import { fetchCasePhotos } from './fetch_photos.mjs';
import { writeSuspenseMusic } from './music.mjs';
import { muxFinal } from './mux.mjs';

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const WORK = path.join(ROOT, 'work');
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : ''; };

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
function startServer() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      const clean = (req.url || '/').split('?')[0];
      const fp = path.join(ROOT, clean === '/' ? 'src/page.html' : clean);
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { resp.writeHead(404); resp.end(); return; }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }));
  });
}

async function mp3Dur(f) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', f]);
  return Math.max(1.2, Number(stdout.trim()) || 3.0);
}

const prepFile = path.join(WORK, 'prep.json');

if (flag('prepare-only')) {
  const photos = await fetchCasePhotos(CASE_DATA.photos, path.join(WORK, 'photos'));
  const ttsIn = path.join(WORK, 'tts_in.json');
  fs.writeFileSync(ttsIn, JSON.stringify({ voice: CASE_DATA.voice, rate: '+8%', outDir: path.join(WORK, 'audio'), lines: CASE_DATA.shots.map((s) => s.line) }));
  const { stdout } = await run('python3', [path.join(ROOT, 'src', 'tts.py'), ttsIn]);
  const ttsRows = JSON.parse(stdout);
  let cursor = 0.25;
  const shots = [];
  const voiceEntries = [];
  for (let i = 0; i < CASE_DATA.shots.length; i++) {
    const d = await mp3Dur(ttsRows[i].mp3);
    shots.push({ ...CASE_DATA.shots[i], start: cursor, dur: d + 0.36, words: ttsRows[i].words });
    voiceEntries.push({ mp3: ttsRows[i].mp3, start: cursor });
    cursor += d + 0.36;
  }
  const duration = cursor + 0.7;
  writeSuspenseMusic(path.join(WORK, 'music.wav'), duration);
  fs.writeFileSync(prepFile, JSON.stringify({ title: CASE_DATA.title, subtitle: CASE_DATA.subtitle, shots, voiceEntries, photos, duration, fps: 30, frames: Math.ceil(duration * 30) }));
  console.log(`[sculta-3d] prep complete: ${duration.toFixed(2)}s (${Math.ceil(duration * 30)} frames)`);
  process.exit(0);
}

const shardArg = flag('shard');
if (shardArg) {
  const [si, st] = shardArg.split('/').map(Number);
  const prep = JSON.parse(fs.readFileSync(prepFile, 'utf8'));
  const per = Math.ceil(prep.frames / st);
  const f0 = si * per, fc = Math.max(0, Math.min(per, prep.frames - f0));
  if (fc <= 0) process.exit(0);
  const { srv, port } = await startServer();
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.evaluate((p) => window.initScene(p), { title: prep.title, subtitle: prep.subtitle, shots: prep.shots, photos: prep.photos });
  const outShard = path.join(WORK, `shard-${String(si).padStart(2, '0')}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(prep.fps), '-vcodec', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', outShard], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < fc; i++) {
    const b64 = await page.evaluate((t) => window.renderAt(t), (f0 + i) / prep.fps);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 45 === 0 || i === fc - 1) console.log(`[shard ${si}] ${i + 1}/${fc}`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error(`ff ${c}`)))));
  await browser.close();
  srv.close();
  process.exit(0);
}

if (flag('stitch')) {
  const prep = JSON.parse(fs.readFileSync(prepFile, 'utf8'));
  const files = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const fp = path.join(dir, e.name); if (e.isDirectory()) walk(fp); else if (/^shard-\d+\.mp4$/.test(e.name)) files.push(fp); } };
  walk(WORK);
  files.sort((a, b) => path.basename(a).localeCompare(path.basename(b)));
  const listFile = path.join(WORK, 'concat.txt');
  fs.writeFileSync(listFile, files.map((f) => `file '${f}'`).join('\n'));
  const joined = path.join(WORK, 'joined.mp4');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', joined]);
  const finalMp4 = path.join(OUT, 'sculta-cinema-3d.mp4');
  await muxFinal({ video: joined, voiceEntries: prep.voiceEntries, musicWav: path.join(WORK, 'music.wav'), duration: prep.duration, outMp4: finalMp4 });
  fs.copyFileSync(path.join(WORK, 'photos', 'credits.md'), path.join(OUT, 'credits.md'));
  await run('ffmpeg', ['-y', '-v', 'error', '-i', finalMp4, '-vf', "fps=1/4,scale=320:-1,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.7,tile=4x3", '-frames:v', '1', path.join(OUT, 'sheet.jpg')]);
  console.log(`[sculta-3d] DONE -> ${finalMp4}`);
}
