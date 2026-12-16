import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import { resolveCase } from './script_writer.mjs';
import { resolveLongAndShort } from './long_writer.mjs';
import { generateSceneRecipes } from './scene_recipe.mjs';
import { ensureRocketboxAssets } from './rocketbox.mjs';
import { fetchCasePhotos } from './fetch_photos.mjs';
import { writeSuspenseMusic } from './music.mjs';
import { generateSfxBank } from './sfx.mjs';
import { muxFinal, muxLong } from './mux.mjs';
import { writeDocWarmCube } from './cinema/lut.mjs';

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const WORK = path.join(ROOT, 'work');
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(WORK, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : ''; };

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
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

function fmtChapterTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60), r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

async function buildPrep(c, { target, width, height, fps, gapSec, cardBonusSec, photos, sfxBank, customGlbUrl = '', rocketbox = null }) {
  const audioDir = path.join(WORK, `audio_${target}`);
  const ttsIn = path.join(WORK, `tts_in_${target}.json`);
  fs.writeFileSync(ttsIn, JSON.stringify({
    voice: c.voice,
    rate: c.rate || (target === 'long' ? '-8%' : '+8%'),
    concurrency: target === 'long' ? 5 : 4,
    outDir: audioDir,
    lines: c.shots.map((s) => s.line),
  }));
  const { stdout } = await run('python3', [path.join(ROOT, 'src', 'tts.py'), ttsIn], { maxBuffer: 32 * 1024 * 1024 });
  const ttsRows = JSON.parse(stdout);

  let cursor = target === 'long' ? 0.5 : 0.25;
  const shots = [], voiceEntries = [], sfxEntries = [], chapterMarks = [];
  for (let i = 0; i < c.shots.length; i++) {
    const d = await mp3Dur(ttsRows[i].mp3);
    const s = c.shots[i];
    if (s.mode === 'card' || (i === 0 && target === 'long')) {
      chapterMarks.push({ time: cursor, label: s.cardTitle || s.chapterLabel || 'Intro' });
    }
    const extra = s.mode === 'card' ? cardBonusSec : 0;
    const dur = d + gapSec + extra;
    shots.push({ ...s, start: cursor, dur, words: ttsRows[i].words });
    voiceEntries.push({ mp3: ttsRows[i].mp3, start: cursor });
    if (s.sfx && sfxBank[s.sfx]) {
      const gain = s.sfx === 'boom' ? 0.32 : (s.sfx === 'tick' ? 0.14 : 0.24);
      sfxEntries.push({ file: sfxBank[s.sfx], at: cursor + (s.sfx === 'slice' ? 0.35 : 0.02), gain });
    }
    cursor += dur;
  }
  const duration = cursor + 1.2;
  const prep = {
    target, id: c.id, title: c.title, subtitle: c.subtitle, world: c.world, label: c.label,
    pedestalProps: c.pedestalProps, customGlbUrl, rocketbox, shots, voiceEntries, sfxEntries, chapterMarks,
    photos: target === 'short'
      ? Object.fromEntries(Object.entries(photos).filter(([k]) => ['hero_art', 'left_art', 'right_art'].includes(k)))
      : photos,
    width, height, fps, duration, frames: Math.ceil(duration * fps),
  };
  fs.writeFileSync(path.join(WORK, `prep_${target}.json`), JSON.stringify(prep));
  console.log(`[prep:${target}] ${c.id} | ${shots.length} beats | ${(duration / 60).toFixed(2)} min | ${prep.frames} frames @ ${width}x${height} ${fps}fps`);
  return prep;
}

if (flag('prepare-only')) {
  const mode = process.env.MODE || 'long_and_short';
  const topic = process.env.TOPIC || 'auto';
  const worldOverride = process.env.WORLD || 'auto';
  const seed = Number(process.env.GITHUB_RUN_NUMBER || Date.now()) || 0;
  const sfxBank = generateSfxBank(path.join(WORK, 'sfx'));
  writeSuspenseMusic(path.join(WORK, 'music.wav'), 80);
  writeDocWarmCube(path.join(WORK, 'cinema.cube'));

  if (mode === 'short_only') {
    const c = await resolveCase(topic, { worldOverride, seed });
    const photos = await fetchCasePhotos(c.photos, path.join(WORK, 'photos'));
    let customGlbUrl = '';
    if (c.customSculta?.script) {
      const specFile = path.join(WORK, 'sculta_spec.json');
      const outGlb = path.join(WORK, 'custom_prop.glb');
      fs.writeFileSync(specFile, JSON.stringify(c.customSculta));
      try {
        const { stdout } = await run('python3', [path.join(ROOT, 'src', 'sculta_builder.py'), specFile, outGlb]);
        const parsed = JSON.parse(stdout || '{}');
        if (parsed.glb && fs.existsSync(parsed.glb)) customGlbUrl = '/work/custom_prop.glb';
      } catch {}
    }
    await buildPrep({ ...c, rate: '+8%' }, { target: 'short', width: 720, height: 1280, fps: 30, gapSec: 0.36, cardBonusSec: 0, photos, sfxBank, customGlbUrl });
  } else {
    const { longCase, shortCase } = await resolveLongAndShort(topic, { worldOverride });
    const testBeats = Number(process.env.TEST_BEATS || 0);
    if (testBeats > 0) longCase.shots = longCase.shots.slice(0, testBeats);
    console.log(`[sculta-3d] case="${longCase.title}" world=${longCase.world} mode=${mode} longBeats=${longCase.shots.length} shortBeats=${shortCase.shots.length}`);
    const photos = await fetchCasePhotos(longCase.photos, path.join(WORK, 'photos'));
    const rocketbox = await ensureRocketboxAssets(path.join(WORK, 'rocketbox'));

    const idx3d = longCase.shots.map((s, i) => (s.mode === '3d' ? i : -1)).filter((i) => i >= 0);
    const recipes = await generateSceneRecipes(idx3d.map((i) => longCase.shots[i]), process.env.GROQ_API_KEY || '');
    const fallbackBeats = [];
    idx3d.forEach((shotIndex, j) => {
      const r = recipes[j];
      const s = longCase.shots[shotIndex];
      if (!r || r.usePhoto) {
        fallbackBeats.push({ beat: shotIndex, line: String(s.line || '').slice(0, 160) });
        longCase.shots[shotIndex] = { ...s, mode: 'photo', photoSlot: s.photoSlot || 'hero_art' };
      } else {
        longCase.shots[shotIndex] = { ...s, mode: 'story', recipe: r };
      }
    });
    fs.writeFileSync(path.join(WORK, 'quality_report.json'), JSON.stringify({
      case: longCase.title, totalBeats: longCase.shots.length,
      generated3D: idx3d.length - fallbackBeats.length, photoFallbacks: fallbackBeats,
      generatedAt: new Date().toISOString(),
    }, null, 2));
    await buildPrep(longCase, { target: 'long', width: 1280, height: 720, fps: 15, gapSec: 0.65, cardBonusSec: 0.8, photos, sfxBank, rocketbox });
    if (mode !== 'long_only') {
      await buildPrep(shortCase, { target: 'short', width: 720, height: 1280, fps: 30, gapSec: 0.36, cardBonusSec: 0, photos, sfxBank });
    }
  }
  process.exit(0);
}

const shardArg = flag('shard');
if (shardArg) {
  const target = flag('target') || 'short';
  const [si, st] = shardArg.split('/').map(Number);
  const prep = JSON.parse(fs.readFileSync(path.join(WORK, `prep_${target}.json`), 'utf8'));
  const per = Math.ceil(prep.frames / st);
  const f0 = si * per, fc = Math.max(0, Math.min(per, prep.frames - f0));
  if (fc <= 0) process.exit(0);
  const { srv, port } = await startServer();
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: prep.width, height: prep.height } });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.evaluate((p) => window.initScene(p), {
    width: prep.width, height: prep.height, duration: prep.duration,
    title: prep.title, subtitle: prep.subtitle, world: prep.world, label: prep.label,
    pedestalProps: prep.pedestalProps, customGlbUrl: prep.customGlbUrl, rocketbox: prep.rocketbox,
    shots: prep.shots, photos: prep.photos,
  });
  const outShard = path.join(WORK, `${target}-shard-${String(si).padStart(2, '0')}.mp4`);
  const crf = target === 'long' ? '22' : '18';
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(prep.fps), '-vcodec', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-pix_fmt', 'yuv420p', outShard,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const stepLog = target === 'long' ? 120 : 45;
  for (let i = 0; i < fc; i++) {
    const b64 = await page.evaluate((t) => window.renderAt(t), (f0 + i) / prep.fps);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % stepLog === 0 || i === fc - 1) console.log(`[${target} shard ${si}] ${i + 1}/${fc} (${Math.round(((i + 1) / fc) * 100)}%)`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error(`ff ${c}`)))));
  await browser.close(); srv.close();
  process.exit(0);
}

if (flag('stitch')) {
  const target = flag('target') || 'short';
  const prep = JSON.parse(fs.readFileSync(path.join(WORK, `prep_${target}.json`), 'utf8'));
  const re = new RegExp(`^${target}-shard-\\d+\\.mp4$`);
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const fp = path.join(d, e.name); if (e.isDirectory()) walk(fp); else if (re.test(e.name)) files.push(fp); } };
  walk(WORK); files.sort((a, b) => path.basename(a).localeCompare(path.basename(b)));
  if (!files.length) throw new Error(`No shards found matching ${re}`);
  const listFile = path.join(WORK, `concat_${target}.txt`);
  fs.writeFileSync(listFile, files.map((f) => `file '${f}'`).join('\n'));
  const joined = path.join(WORK, `joined_${target}.mp4`);
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', joined]);

  const slug = String(prep.id || `sculta-${target}`).replace(/[^a-z0-9-]+/g, '-');
  const finalMp4 = path.join(OUT, `${slug}.mp4`);
  const muxFn = target === 'long' ? muxLong : muxFinal;
  await muxFn({
    video: joined, voiceEntries: prep.voiceEntries, sfxEntries: prep.sfxEntries || [],
    musicWav: path.join(WORK, 'music.wav'), duration: prep.duration, outMp4: finalMp4,
    lutFile: path.join(WORK, 'cinema.cube'),
  });

  if (fs.existsSync(path.join(WORK, 'photos', 'credits.md'))) {
    fs.copyFileSync(path.join(WORK, 'photos', 'credits.md'), path.join(OUT, 'credits.md'));
  }
  if (fs.existsSync(path.join(WORK, 'quality_report.json'))) {
    fs.copyFileSync(path.join(WORK, 'quality_report.json'), path.join(OUT, 'quality_report.json'));
  }

  if (target === 'long') {
    const chLines = (prep.chapterMarks || []).map((c, i) => `${i === 0 ? '00:00' : fmtChapterTime(c.time)} ${c.label}`);
    fs.writeFileSync(path.join(OUT, 'chapters.txt'), chLines.join('\n') + '\n');
    fs.writeFileSync(path.join(OUT, 'metadata-long.json'), JSON.stringify({
      title: `${prep.title}: Full Animated Case Documentary`,
      description: `${prep.subtitle}\n\nChapters:\n${chLines.join('\n')}\n\nImages sourced from Wikimedia Commons (see credits.md).`,
      tags: ['documentary', 'rescue', 'police', 'truecrime', prep.world],
    }, null, 2));
    // Thumbnail, 4x4 contact sheet spanning the full video, and 75s preview clip
    const thumbAt = Math.min(prep.duration * 0.12, 22).toFixed(2);
    await run('ffmpeg', ['-y', '-v', 'error', '-ss', thumbAt, '-i', finalMp4, '-frames:v', '1', '-q:v', '2', path.join(OUT, 'thumbnail.jpg')]);
    const step = Math.max(10, Math.floor(prep.duration / 16));
    await run('ffmpeg', ['-y', '-v', 'error', '-i', finalMp4, '-vf', `fps=1/${step},scale=384:-1,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.7,tile=4x4`, '-frames:v', '1', path.join(OUT, 'sheet-long.jpg')]);
    await run('ffmpeg', ['-y', '-v', 'error', '-ss', '0', '-i', finalMp4, '-t', '75', '-vf', 'scale=1280:720', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(OUT, 'long-preview-75s.mp4')]);
  } else {
    fs.writeFileSync(path.join(OUT, 'metadata-short.json'), JSON.stringify({
      title: `${prep.title} #shorts`,
      description: `${prep.subtitle} — watch the full animated documentary breakdown on our channel.\n\nImages sourced from Wikimedia Commons (see credits.md).`,
      tags: ['shorts', 'rescue', 'police', 'truecrime', prep.world],
    }, null, 2));
    await run('ffmpeg', ['-y', '-v', 'error', '-i', finalMp4, '-vf', "fps=1/4,scale=320:-1,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.7,tile=4x3", '-frames:v', '1', path.join(OUT, 'sheet-short.jpg')]);
  }
  console.log(`[stitch:${target}] DONE -> ${finalMp4}`);
}
