import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { resolveLongAndShort } from './long_writer.mjs';
import { generateCppScene, CPP_DIR } from './cpp_gen.mjs';

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const WORK = path.join(ROOT, 'work');
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : ''; };

async function mp3Dur(f) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', f]);
  return Math.max(1.2, Number(stdout.trim()) || 3);
}

// Prepare: narration beats -> timing from TTS, one compiled C++ binary per beat.
if (flag('prepare-only')) {
  const topic = process.env.TOPIC || 'auto';
  const testBeats = Number(process.env.TEST_BEATS || 0);
  const apiKey = process.env.GROQ_API_KEY || '';
  const { longCase } = await resolveLongAndShort(topic, { worldOverride: 'auto' });
  const shots = (testBeats > 0 ? longCase.shots.slice(0, testBeats) : longCase.shots)
    .filter((s) => s.mode !== 'card' || testBeats > 0);
  const audioDir = path.join(WORK, 'audio_cpp');
  fs.mkdirSync(audioDir, { recursive: true });
  const ttsIn = path.join(WORK, 'tts_cpp.json');
  fs.writeFileSync(ttsIn, JSON.stringify({
    voice: longCase.voice, rate: '-8%', concurrency: 5, outDir: audioDir,
    lines: shots.map((s) => s.line),
  }));
  const { stdout } = await run('python3', [path.join(ROOT, 'src', 'tts.py'), ttsIn], { maxBuffer: 32 * 1024 * 1024 });
  const tts = JSON.parse(stdout);

  const sceneDir = path.join(WORK, 'cpp-scenes');
  fs.mkdirSync(sceneDir, { recursive: true });
  let cursor = 0.5;
  const built = [], cues = [], voiceEntries = [];
  for (let i = 0; i < shots.length; i++) {
    const dur = await mp3Dur(tts[i].mp3) + 0.55;
    const s = shots[i];
    const note = s.cardTitle || (String(s.line || '').slice(0, 110));
    let bin = '';
    if (s.mode !== 'card' && s.mode !== 'timeline' && s.mode !== 'map') {
      bin = await generateCppScene({ line: s.line, note, seed: i }, apiKey, sceneDir);
    }
    if (!bin) {
      // Fallback: copy the last good scene, or a minimal one.
      const fallback = path.join(sceneDir, 'fallback.bin');
      if (!fs.existsSync(fallback)) {
        fs.writeFileSync(path.join(CPP_DIR, 'scene.hpp'), fs.readFileSync(path.join(CPP_DIR, 'scene_default.hpp')));
        await run('c++', ['-std=c++20', '-O2', '-pthread', 'harness.cpp', '-o', fallback], { cwd: CPP_DIR, timeout: 120000 });
      }
      bin = fallback;
    }
    built.push({ ...s, start: cursor, dur, bin: path.relative(ROOT, bin), words: tts[i].words });
    voiceEntries.push({ mp3: tts[i].mp3, start: cursor });
    const kind = /boom|collapse|slam/i.test(s.line) ? 'boom' : (/tick|map|note/i.test(s.line) ? 'tick' : 'wave');
    cues.push(`${cursor.toFixed(2)} ${Math.min(1.2, dur * 0.5).toFixed(2)} ${kind}`);
    cursor += dur;
  }
  const duration = cursor + 1;
  const prep = { title: longCase.title, subtitle: longCase.subtitle, shots: built, voiceEntries, cues, duration, fps: 15, width: 640, height: 360 };
  fs.writeFileSync(path.join(WORK, 'prep_cpp.json'), JSON.stringify(prep));
  fs.writeFileSync(path.join(WORK, 'cues.txt'), cues.join('\n') + '\n');
  // C++ audio bed + foley (stereo WAV on stdout).
  await run('c++', ['-std=c++20', '-O2', 'audio.cpp', '-o', path.join(CPP_DIR, 'audio_bin')], { cwd: CPP_DIR });
  const au = await run(path.join(CPP_DIR, 'audio_bin'), [String(duration), path.join(WORK, 'cues.txt')], { cwd: CPP_DIR, maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' });
  fs.writeFileSync(path.join(WORK, 'cpp-audio.wav'), au.stdout);
  console.log(`[cpp-prep] ${built.length} beats, ${(duration / 60).toFixed(2)} min, ${built.filter((b) => b.bin).length} with C++ scenes`);
  process.exit(0);
}

// Render: run each beat's compiled C++ binary for its frames, pipe raw RGB to ffmpeg.
if (flag('render')) {
  const prep = JSON.parse(fs.readFileSync(path.join(WORK, 'prep_cpp.json'), 'utf8'));
  const rawOut = path.join(WORK, 'cpp-video.mp4');
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error', '-f', 'rawvideo', '-pixel_format', 'rgb24',
    '-video_size', `${prep.width}x${prep.height}`, '-framerate', String(prep.fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', rawOut,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < prep.shots.length; i++) {
    const s = prep.shots[i];
    const total = Math.max(1, Math.round(s.dur * prep.fps));
    const { stdout } = await run(path.resolve(ROOT, s.bin), [String(prep.width), String(prep.height), '0', String(total), String(total), String(i)], { maxBuffer: 512 * 1024 * 1024, timeout: 600000, encoding: 'buffer' });
    if (!ff.stdin.write(stdout)) await new Promise((r) => ff.stdin.once('drain', r));
    console.log(`[cpp-render] beat ${i + 1}/${prep.shots.length} done`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error(`ffmpeg ${c}`)))));
  // Mux voice + C++ score/foley.
  const mux = await import('./mux.mjs');
  const slug = String(prep.title || 'cpp-story').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  await mux.muxLong({
    video: rawOut, voiceEntries: prep.voiceEntries, sfxEntries: [],
    musicWav: path.join(WORK, 'cpp-audio.wav'), duration: prep.duration,
    outMp4: path.join(OUT, `${slug}.mp4`),
  });
  console.log('[cpp-render] DONE');
}
