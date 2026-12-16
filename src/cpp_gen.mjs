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

const API_GUIDE = `You write C++ scene.hpp for our high-quality CPU human renderer. Camera is FIXED at (0,1.85,7.5) looking at (0,1.45,-2). Build inside stage x -4..4, y 0..5, z -7..0.
Available API (from renderlib.hpp):
- V{x,y,z}. Ink via ink(0xRRGGBB, finish) where finish = Fin::matte|cloth|skin|metal|glass|lamp|rock. CRITICAL: clothes MUST use Fin::cloth, skin MUST use Fin::skin, helmets Fin::metal, rock/timber Fin::rock. NEVER use Fin::lamp for people's clothing — it makes them glow blue/white. Only lamps and reflective strips use Fin::lamp.
- humAN: human(Scene &s, V feet, float height, Ink clothes, Ink skin, Ink helmet, float yaw, float t, int pose, bool helmet, int variant). pose 0 idle,1 walk,2 wave,3 work,4 seated,5 cheering,6 worried. Faces point toward +z (camera) at yaw 0. Vary yaw slightly per person for natural grouping.
- SCENE SETS — pick ONE that matches the narration and call it at the start of build():
  * mineSet(Scene &s, V lampPos, Ink timber, Ink steel, Ink rock) — underground tunnel, rails, rubble. For cave-in / trapped underground / shaft.
  * refugeRoom(Scene &s, Ink wall, Ink floorC) — enclosed refuge with benches. For men sheltering / sharing food / waiting inside.
  * surfaceCamp(Scene &s, Ink tent, Ink groundC, Ink steel) — desert tents and signs. For families waiting / surface camp / Camp Esperanza.
  * drillRig(Scene &s, Ink steel, Ink rock, Ink lamp) — drilling derrick and pipe. For drilling / borehole / rescue rig.
  Use DIFFERENT sets across beats so the video changes location with the story. Only one set per beat. ALWAYS add at least 4-6 people (via human()) in EVERY beat — never leave a scene empty, even for abstract beats like "silence" or "days passed". Keep people inside the stage x -3..3, z -5..-1.
- ground(Scene &s, V center, V size, Ink), rockpile(Scene &s, V center, float spread, Ink, int seed), lampPost(Scene &s, V pos, Ink pole, Ink glow).
- Scene s: s.box(V,V,Ink), s.ball(V,V,Ink), s.rod(V,V,float,Ink), s.tube(V,V,float,float,Ink), s.oval(V,V,V,V,Ink), s.beam(V,V,float,float,Ink), s.quad(V,V,V,V,Ink).
- FilmShader sh: sh.fogColor, sh.skyTop, sh.skyLow (V via rgb()), sh.cameraPreset (int 0..7). Pick the camera that fits the beat: 0 front group,1 low hero,2 high overview,3 from left,4 from right,5 dolly close,6 slow orbit,7 wide establishing. Set sh.cameraPreset=<number> in configure(). Different beats should use different presets for cinematic variety.
- Helpers: rgb(0xRRGGBB), unit(V), randf(int) returns a float in -1..1, mix, sat, pi.
- CRITICAL crowd positioning: randf returns -1..1. To spread N people across the stage use a grid, e.g. for(int i=0;i<N;i++){ float x=-3.f+(i%7)*1.f; float z=-1.f-(i/7)*0.8f; human(s,{x,0,z},1.7f,...); }. NEVER multiply randf by 0.001 or divide by 1000 — that stacks everyone at one spot. Use the grid, with a tiny randf jitter of +/-0.1f at most.
A fixed stage (floor/walls/ladder) already exists — do NOT rebuild it. ADD only the subject: people and props described by the narration. Use human() for people (NOT boxes). For "33 men trapped" place 33 humans with pose 4/6 (some 5). Give EACH person a slightly different yaw, e.g. yaw=0.15f*(randf(i)-0.5f), so they don't all stare identically. Vary their height 1.6f+0.2f*randf(i) and alternate clothes colors between two inks. For "man enters shaft" place 1 human with pose 1 near the ladder. Use mineSet() for underground scenes.
Produce EXACTLY two functions:
void build(Scene &s, float t) { ... }
void configure(FilmShader &sh) { sh.fogColor=rgb(0x140f0c); sh.skyTop=rgb(0x2a1f18); sh.skyLow=rgb(0x4a3526); sh.cameraPreset=0; }
Rules: first line "#pragma once". ONLY the API above. No includes/structs/classes/lambdas. Float literals (1.f). Use a loop with randf() for crowds. Return JSON: {"code":"<full scene.hpp source>"}.`;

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
