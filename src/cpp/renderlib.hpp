// High-quality human renderer built on the MIT studio.h CPU rasterizer.
// Realistic procedural people (proportions, hands, helmets, poses), PBR-ish
// shading, and a film finish (bloom, grain, vignette, grade). Narration still
// drives everything: counts, positions, actions, scene shapes.
#pragma once
#include "studio.h"

// ---- Materials: Ink.mat selects finish in the shader ----
namespace Fin {
  enum { matte = 0, cloth = 1, skin = 2, metal = 3, glass = 4, lamp = 5, rock = 6 };
}
inline Ink ink(unsigned hex, int fin) { return Ink(hex, fin); }

// ---- Procedural human: proper proportions, hands, helmet, pose ----
// base = feet position; h = height (~2 units); yaw rotates the figure.
// pose: 0 idle, 1 walk, 2 wave, 3 work, 4 seated/trapped.
inline void human(Scene &s, V base, float h, Ink clothes, Ink skin, Ink helm,
                  float yaw, float t, int pose = 0, bool helmet = true, int variant = 0) {
  float sc = h / 2.0f;
  Basis b; b.p = base;
  b = b.yaw(yaw);
  auto at = [&](float x, float y, float z) { return b.at(x * sc, y * sc, z * sc); };
  // small per-person variation so the crowd isn't clones
  float bulk = 0.92f + 0.16f * randf(variant * 3 + 1);
  float tilt = (randf(variant * 5 + 2) - 0.5f) * 0.10f;
  Ink pants = ink(0x2a3240 + (variant % 3) * 0x060608, Fin::cloth);
  float sway = (pose == 1) ? sinf(t * 6.f + variant) * 0.35f : 0.f;
  float arm = (pose == 2) ? -0.9f + sinf(t * 8.f) * 0.18f : (pose == 3 ? -0.7f : 0.05f);
  // pose 5 = one arm raised (cheer/talk), 6 = hands together (worry/prayer)
  if (pose == 5) arm = 0.9f + sinf(t * 5.f + variant) * 0.25f;
  if (pose == 6) arm = 0.55f;
  float sit = (pose == 4 || pose == 6) ? 0.45f : 0.f;
  float sy = 1.f - sit * 0.2f;
  // gentle life even when seated: slow breathing shifts the torso/head
  float breathe = sinf(t * 2.f + variant * 0.7f) * 0.012f;
  sy += breathe;

  // legs with tapered thighs/calves
  s.oval(at(0.17f, 0.62f, 0), X * (0.11f * sc), Y * (0.42f * sc), Z * (0.11f * sc), pants, 8, 6);
  s.oval(at(-0.17f, 0.62f, 0), X * (0.11f * sc), Y * (0.42f * sc), Z * (0.11f * sc), pants, 8, 6);
  s.rod(at(0.17f, 0.95f, 0), at(0.17f + sway, 0.12f, 0), 0.085f * sc, pants, 8);
  s.rod(at(-0.17f, 0.95f, 0), at(-0.17f - sway, 0.12f, 0), 0.085f * sc, pants, 8);
  s.box(at(0.17f + sway, 0.06f, 0.07f), V(0.17f, 0.10f, 0.30f) * sc, ink(0x15191f, Fin::matte));
  s.box(at(-0.17f - sway, 0.06f, 0.07f), V(0.17f, 0.10f, 0.30f) * sc, ink(0x15191f, Fin::matte));

  // smooth ellipsoid torso with subtle lean
  V tp = at(tilt * 0.3f, 1.36f * sy, 0);
  s.oval(tp, X * (0.30f * bulk * sc), Y * (0.46f * sc), Z * (0.19f * sc), clothes, 12, 8);
  s.oval(at(tilt * 0.4f, 1.66f * sy, 0), X * (0.25f * bulk * sc), Y * (0.15f * sc), Z * (0.17f * sc), clothes, 10, 7);
  // reflective chest strip + belt
  s.box(at(tilt * 0.3f, 1.44f * sy, 0.19f), V(0.50f * bulk, 0.06f, 0.02f) * sc, ink(0xd2dbe4, Fin::lamp));
  s.oval(at(0, 1.02f * sy, 0), X * (0.24f * sc), Y * (0.05f * sc), Z * (0.17f * sc), ink(0x22262e, Fin::matte), 10, 6);

  // arms (tapered) with hands
  s.tube(at(0.40f, 1.66f * sy, 0), at(0.50f + arm * 0.5f, 1.02f, 0.05f), 0.075f * sc, 0.055f * sc, clothes, 8, true, true);
  s.tube(at(-0.40f, 1.66f * sy, 0), at(-0.50f - arm * 0.3f, 1.02f, 0.05f), 0.075f * sc, 0.055f * sc, clothes, 8, true, true);
  s.ball(at(0.50f + arm * 0.5f, 0.98f, 0.05f), V(0.09f, 0.12f, 0.08f) * sc, skin, 8, 6);
  s.ball(at(-0.50f - arm * 0.3f, 0.98f, 0.05f), V(0.09f, 0.12f, 0.08f) * sc, skin, 8, 6);

  // neck + smooth head with face details
  float hy = 2.06f * sy;
  s.rod(at(0, 1.74f * sy, 0), at(0, hy - 0.10f, 0), 0.085f * sc, skin, 8);
  Ink faceSkin = ink((variant % 4 == 0) ? 0xa9683f : ((variant % 4 == 1) ? 0xe0b08a : 0xc98f68), Fin::skin);
  s.oval(at(0, hy, 0), X * (0.19f * sc), Y * (0.24f * sc), Z * (0.18f * sc), faceSkin, 12, 9);
  // brow, eyes, nose, mouth (face toward +z)
  Ink dark = ink(0x1c1512, Fin::matte);
  s.box(at(-0.075f, hy + 0.05f, 0.165f), V(0.06f, 0.018f, 0.02f) * sc, dark); // eyebrow
  s.box(at(0.075f, hy + 0.05f, 0.165f), V(0.06f, 0.018f, 0.02f) * sc, dark);
  s.ball(at(-0.075f, hy + 0.02f, 0.175f), V(0.028f, 0.022f, 0.012f) * sc, ink(0xf2f2ee, Fin::matte), 8, 6);
  s.ball(at(0.075f, hy + 0.02f, 0.175f), V(0.028f, 0.022f, 0.012f) * sc, ink(0xf2f2ee, Fin::matte), 8, 6);
  s.oval(at(0, hy - 0.04f, 0.18f), X * (0.03f * sc), Y * (0.04f * sc), Z * (0.06f * sc), faceSkin, 8, 6); // nose
  s.box(at(0, hy - 0.13f, 0.17f), V(0.08f, 0.02f, 0.015f) * sc, ink(0x6b3b2e, Fin::skin)); // mouth
  // ears
  s.ball(at(-0.19f, hy, 0), V(0.035f, 0.06f, 0.03f) * sc, faceSkin, 8, 6);
  s.ball(at(0.19f, hy, 0), V(0.035f, 0.06f, 0.03f) * sc, faceSkin, 8, 6);
  if (helmet) {
    s.ball(at(0, hy + 0.15f, -0.01f), V(0.22f, 0.12f, 0.20f) * sc, helm, 12, 8);
    s.box(at(0, hy + 0.09f, 0.19f), V(0.34f, 0.04f, 0.13f) * sc, ink(0xcfae5e, Fin::metal)); // brim
    s.box(at(0, hy + 0.20f, 0.10f), V(0.06f, 0.03f, 0.20f) * sc, ink(0xf5e4b0, Fin::lamp)); // helmet lamp
  } else {
    s.ball(at(0, hy + 0.13f, -0.01f), V(0.20f, 0.11f, 0.19f) * sc, ink(0x2a201a + (variant % 3) * 0x0a0806, Fin::matte), 10, 7); // hair
  }
}

// ---- Environment helpers ----
inline void ground(Scene &s, V center, V size, Ink c) { s.box(center, size, c); }
inline void rockpile(Scene &s, V center, float spread, Ink c, int seed); // forward decl

// Distinct scene sets for different narration beats (all build inside the fixed stage).
inline void surfaceCamp(Scene &s, Ink tent, Ink groundC, Ink steel) {
  ground(s, {0, -0.5f, -3}, {14, 1.f, 14}, groundC);
  for (int i = 0; i < 3; i++) {
    float x = (i - 1) * 3.f;
    s.oval({x, 0.9f, -4.5f}, X * 1.4f, Y * 1.1f, Z * 1.4f, tent, 10, 7); // dome tent
  }
  s.rod({-2, 0.6f, -1}, {2, 0.6f, -1}, 0.04f, steel, 8); // rope line
  for (int i = 0; i < 6; i++) s.box({-2 + i * 0.8f, 0.75f, -1}, {0.5f, 0.3f, 0.02f}, ink(0xe8e2d0, Fin::cloth)); // signs
}
inline void drillRig(Scene &s, Ink steel, Ink rock, Ink lamp) {
  ground(s, {0, -0.5f, -3}, {14, 1.f, 14}, rock);
  s.box({0, 2.2f, -4}, {1.6f, 4.4f, 1.6f}, steel);        // derrick tower
  s.rod({0, 4.4f, -4}, {0, 0.2f, -4}, 0.12f, steel, 10);  // drill pipe
  s.box({0, 4.6f, -4}, {2.4f, 0.3f, 2.4f}, steel);
  s.rod({-2, 0.1f, -4}, {2, 0.1f, -4}, 0.06f, lamp, 8);
  rockpile(s, {2.5f, 0, -5}, 1.5f, rock, 4);
}
inline void refugeRoom(Scene &s, Ink wall, Ink floorC) {
  ground(s, {0, -0.5f, -3}, {12, 1.f, 12}, floorC);
  ground(s, {0, 2.5f, -6.5f}, {12, 5, 0.4f}, wall);
  ground(s, {-6, 2.5f, -2}, {0.4f, 5, 12}, wall);
  ground(s, {6, 2.5f, -2}, {0.4f, 5, 12}, wall);
  s.box({-2, 0.5f, -4}, {2.4f, 0.2f, 0.8f}, ink(0x7a5a3a, Fin::rock)); // bench
  s.box({2, 0.5f, -4}, {2.4f, 0.2f, 0.8f}, ink(0x7a5a3a, Fin::rock));
}
// A receding mine tunnel: timber supports getting smaller into darkness, rails, rubble.
inline void mineSet(Scene &s, V lightPos, Ink timber, Ink steel, Ink rock) {
  for (int i = 0; i < 7; i++) {
    float z = -1.5f - i * 1.15f;
    float span = 3.2f - i * 0.22f;
    float hgt = 4.2f - i * 0.28f;
    s.box({-span, hgt * 0.5f, z}, {0.16f, hgt, 0.16f}, timber);   // left post
    s.box({span, hgt * 0.5f, z}, {0.16f, hgt, 0.16f}, timber);    // right post
    s.box({0, hgt, z}, {span * 2.f, 0.18f, 0.16f}, timber);       // cross beam
  }
  s.rod({-0.7f, 0.05f, 0}, {-0.7f, 0.05f, -9}, 0.05f, steel, 8); // rails
  s.rod({0.7f, 0.05f, 0}, {0.7f, 0.05f, -9}, 0.05f, steel, 8);
  for (int i = 0; i < 10; i++) s.box({0, 0.02f, -i * 0.9f}, {1.9f, 0.04f, 0.12f}, timber); // sleepers
  rockpile(s, {2.2f, 0, -4.5f}, 1.8f, rock, 3);
  rockpile(s, {-2.4f, 0, -6}, 1.4f, rock, 9);
  // warm work lamp on a tripod at the side, not floating in the crowd.
  V lp = lightPos;
  if (lp.y < 0.8f) lp.y = 0.8f;
  s.rod({lp.x, 0.f, lp.z}, lp, 0.05f, ink(0x4a3a2a, Fin::metal), 8);
  s.ball(lp, V(0.11f, 0.11f, 0.11f), ink(0xe8c98a, Fin::lamp), 10, 7);
  s.ball(lp, V(0.20f, 0.20f, 0.20f), ink(0x2b2b30, Fin::metal), 10, 7); // dark housing behind bulb
  s.rod(lp, lp + V(0, 0.3f, 0), 0.02f, ink(0x3a3a40, Fin::metal), 6);
  s.box(lp + V(0, 0.32f, 0), V(0.28f, 0.06f, 0.28f), ink(0x222228, Fin::metal)); // cap
  // halo disc so it reads as a lamp, not an orb head
  s.rod(lp + V(0, 0.26f, 0), lp + V(0, 0.60f, 0), 0.02f, ink(0x6b6b73, Fin::metal), 6);
}
inline void rockpile(Scene &s, V center, float spread, Ink c, int seed = 0) {
  for (int i = 0; i < 9; i++) {
    float a = (i * 2.399f + seed), r = spread * (0.3f + 0.7f * randf(i + seed));
    V p = center + V(cosf(a) * r, randf(i + 3 + seed) * 0.5f, sinf(a) * r);
    s.ball(p, V(0.3f + randf(i + seed) * 0.5f, 0.25f + randf(i + 7) * 0.4f, 0.3f + randf(i + 11) * 0.5f), c, 7, 5);
  }
}
inline void lampPost(Scene &s, V p, Ink pole, Ink glow) {
  s.rod(p, p + V(0, 1, 0) * 4.f, 0.06f, pole, 8);
  s.ball(p + V(0, 4.1f, 0), V(0.28f, 0.28f, 0.28f), glow, 10, 7);
}

// ---- High-quality PBR-ish shader ----
struct FilmShader {
  V fogColor = rgb(0x0a0f16), skyTop = rgb(0x243247), skyLow = rgb(0x6b5a46);
  int cameraPreset = 0; // 0 front,1 low,2 high,3 left,4 right,5 dolly,6 orbit,7 wide
  V sky(V ray) const {
    float k = sat(ray.y * 0.5f + 0.5f);
    V c = mix(skyLow, skyTop, k);
    float sun = pow(max(0.f, dot(ray, unit(V(-0.4f, 0.8f, 0.5f)))), 24.f);
    return c + V(1.f, 0.82f, 0.6f) * sun * 0.35f;
  }
  V surface(Pixel a, Raster &r) const {
    V base = a.ink.color;
    int fin = a.ink.mat;
    float rough = fin == Fin::metal ? 0.18f : (fin == Fin::skin ? 0.55f : (fin == Fin::lamp ? 0.25f : 0.8f));
    float metal = (fin == Fin::metal || fin == Fin::lamp) ? 0.85f : 0.f;
    V n = a.n, v = -a.ray;
    V sunDir = unit(V(-0.4f, 1.f, 0.6f));
    V fillDir = unit(V(0.7f, 0.35f, 0.8f));   // soft fill from camera side
    V rimDir = unit(V(0.1f, 0.6f, -1.f));     // rim from behind
    V h = unit(v + sunDir);
    float spec = pow(max(0.f, dot(n, h)), mix(8.f, 90.f, 1.f - rough)) * (1.f - rough) * (metal > 0.5f ? 1.6f : 0.55f);
    float diff = max(0.f, a.nd) * a.l;
    float fill = max(0.f, dot(n, fillDir)) * 0.28f;
    float rim = pow(max(0.f, dot(n, rimDir)), 3.f) * 0.35f;
    float amb = 0.30f + 0.18f * max(0.f, n.y);
    // warm key from camera-left so faces (facing +z) are lit
    float key = max(0.f, dot(n, unit(V(-0.35f, 0.35f, 1.f)))) * 0.55f;
    float fres = pow(1.f - max(0.f, dot(n, v)), 4.f) * 0.22f;
    V light = base * (amb + diff * 0.85f + fill + key) + rgb(0xffe8c8) * spec + rgb(0x9fc4ff) * rim + rgb(0xffe8c8) * fres * diff;
    // Emissive only for small bright accents; never flood large surfaces.
    if (fin == Fin::lamp) light += base * 0.18f;
    light *= mix(0.5f, 1.f, a.ao);
    float f = 1.f - expf(-a.d * 0.010f);
    return mix(light, fogColor, f);
  }
};

// ---- Safe cinematic cameras. The AI only picks a preset; framing stays valid. ----
inline Camera pickCamera(int preset, float t) {
  Camera c;
  float push = 1.f - 0.10f * t;              // dolly-in over the beat
  switch (preset) {
    case 1: c.look({0.3f, 0.85f, 4.0f * push}, {0, 1.6f, -1.5f}, 42); break;   // low hero, close
    case 2: c.look({0, 6.5f, 5.0f * push}, {0, 0.8f, -2.5f}, 52); break;       // steep high overview
    case 3: c.look({-5.5f, 1.9f, 4.5f * push}, {0, 1.4f, -2}, 46); break;      // strong left
    case 4: c.look({5.5f, 1.9f, 4.5f * push}, {0, 1.4f, -2}, 46); break;       // strong right
    case 5: c.look({0.6f, 1.7f, 3.2f * push}, {0, 1.5f, -1.2f}, 38); break;    // tight medium-close
    case 6: {                                                                   // wide orbit sweep
      float a = (t - 0.5f) * 1.6f;
      c.look({sinf(a) * 7.5f, 2.4f, cosf(a) * 7.5f}, {0, 1.3f, -2}, 52);
      break;
    }
    case 7: c.look({0, 3.2f, 12.0f * push}, {0, 1.2f, -4}, 58); break;         // very wide establishing
    default: c.look({0, 1.85f, 7.5f * push}, {0, 1.45f, -2}, 48);              // front
  }
  return c;
}

// ---- Film finish: bloom + grain + vignette + grade ----
inline void finish(Frame &f, int frame) {
  f.halo(0.42f, 0.80f, 0.012f);            // bloom
  for (int y = 0; y < f.h; y++) for (int x = 0; x < f.w; x++) {
    V &c = f.at(x, y);
    float u = (x - f.w * 0.5f) / f.w, v = (y - f.h * 0.5f) / f.h;
    float vig = 1.f - 0.55f * (u * u + 1.1f * v * v);
    c *= vig;
    c = (c - 0.28f) * 1.06f + 0.28f;        // contrast
    c = V(powf(sat(c.x), 1.02f), powf(sat(c.y), 0.99f), powf(sat(c.z), 0.96f)); // warm grade
    c += (randf(x + frame * 131, y) - 0.5f) * 0.018f; // grain
    c = saturate(c);
  }
}
