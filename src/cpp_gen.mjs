// For each narration beat, Groq writes a C++ scene.hpp for the vendored MIT
// renderer, we compile it with g++, and retry with compiler errors if it fails.
// Failed beats fall back to the archive photo (handled by the caller).
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
export const CPP_DIR = path.resolve(import.meta.dirname, 'cpp');

const API = 'https://api.groq.com/openai/v1/chat/completions';
async function groq(prompt, apiKey) {
  for (const model of ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'llama-3.1-8b-instant']) {
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.25,
          max_tokens: 3000,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(90000),
      });
      if (!res.ok) continue;
      const txt = (await res.json())?.choices?.[0]?.message?.content || '';
      const s = txt.indexOf('{'), e = txt.lastIndexOf('}');
      if (s >= 0 && e > s) return JSON.parse(txt.slice(s, e + 1));
    } catch {}
  }
  return null;
}

function extractCode(raw) {
  if (typeof raw === 'string') return raw;
  const code = raw?.code || raw?.cpp || raw?.scene || '';
  return typeof code === 'string' ? code : '';
}

const API_GUIDE = `You write C++ scene.hpp files for a C++20 CPU 3D renderer. The camera is FIXED at (0,2.6,8) looking at (0,1.4,-2), so build your scene inside a stage with x in -4..4, y in 0..5, z in -6..0. Anything outside will not be seen.
Available API (from studio.h):
- V{x,y,z}, Ink(0xRRGGBB). Helpers: rgb(0xRRGGBB), unit(V), mix(float,float,float), sat(float), pi.
- Scene s: s.box(V center, V size, Ink), s.ball(V center, V radiusVec, Ink), s.rod(V a,V b,float radius,Ink,int sides=8), s.quad(V a,V b,V c,V d,Ink), s.beam(V a,V b,float w,float h,Ink).
- DefaultShader sh: sh.fogColor, sh.skyTop, sh.skyLow (all V via rgb()).
A fixed stage ALREADY exists: floor, three walls and a ladder. Do NOT add walls or floor. Only ADD the subject/people/props described by the narration inside the stage (x -3..3, y 0..4, z -5..-1). For people use box bodies with ball heads. For a specified count, place that many figures.
Produce EXACTLY these two functions and nothing else:
void build(Scene &s, float t) { ...add only the subject... }
void configure(DefaultShader &sh) { sh.fogColor=rgb(0x101820); sh.skyTop=rgb(0x2b3d52); sh.skyLow=rgb(0x6b5a46); }
Rules: first line "#pragma once". Use ONLY the API above. No includes, no iostream, no structs, no classes, no lambdas. Float literals like 1.f. Make the scene clearly show the narration (e.g. 33 people for "33 men trapped", a person for "man enters shaft") within the stage. Return JSON: {"code":"<the full scene.hpp source>"}.`;

export async function generateCppScene({ line, note, seed = 0 }, apiKey, workDir) {
  if (!apiKey) return null;
  fs.mkdirSync(workDir, { recursive: true });
  const bin = path.join(workDir, `scene_${seed}.bin`);
  let compileError = '';

  for (let attempt = 0; attempt < 3; attempt++) {
    const extra = compileError
      ? `\nThe previous C++ failed to compile with this error. Fix it and return corrected full source:\n${compileError.slice(0, 1200)}`
      : '';
    const parsed = await groq(`${API_GUIDE}\nNarration beat: ${String(line || '').slice(0, 400)}\nVisual note: ${String(note || '').slice(0, 200)}${extra}`, apiKey);
    const code = extractCode(parsed);
    if (!code.includes('void build') || code.includes('cameraAt')) continue;
    fs.writeFileSync(path.join(CPP_DIR, 'scene.hpp'), code);
    try {
      await run('c++', ['-std=c++20', '-O2', '-pthread', 'harness.cpp', '-o', bin], { cwd: CPP_DIR, timeout: 120000 });
      return bin;
    } catch (e) {
      compileError = String(e.stderr || e.message || 'compile failed');
    }
  }
  return null;
}
