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
                  float yaw, float t, int pose = 0, bool helmet = true) {
  float sc = h / 2.0f;
  Basis b; b.p = base;
  b = b.yaw(yaw);
  auto at = [&](float x, float y, float z) { return b.at(x * sc, y * sc, z * sc); };
  float sway = (pose == 1) ? sinf(t * 6.f) * 0.35f : 0.f;
  float arm = (pose == 2) ? -0.9f + sinf(t * 8.f) * 0.18f : (pose == 3 ? -0.7f : 0.05f);
  float sit = (pose == 4) ? 0.45f : 0.f;

  // legs
  s.rod(at(0.18f, 0.95f, 0), at(0.18f + sway, 0.12f, 0), 0.09f * sc, ink(0x24313f, Fin::cloth), 8);
  s.rod(at(-0.18f, 0.95f, 0), at(-0.18f - sway, 0.12f, 0), 0.09f * sc, ink(0x24313f, Fin::cloth), 8);
  // boots
  s.box(at(0.18f + sway, 0.07f, 0.06f), V(0.18f, 0.12f, 0.32f) * sc, ink(0x14181d, Fin::matte));
  s.box(at(-0.18f - sway, 0.07f, 0.06f), V(0.18f, 0.12f, 0.32f) * sc, ink(0x14181d, Fin::matte));
  // torso (tapered via stacked boxes)
  s.box(at(0, 1.28f - sit * 0.2f, 0), V(0.66f, 0.80f, 0.42f) * sc, clothes);
  s.box(at(0, 1.58f - sit * 0.2f, 0), V(0.58f, 0.28f, 0.38f) * sc, clothes);
  s.box(at(0, 1.02f - sit * 0.2f, 0), V(0.52f, 0.16f, 0.38f) * sc, ink(0x2a2f38, Fin::cloth)); // belt
  // reflective safety strip on the chest
  s.box(at(0, 1.42f - sit * 0.2f, 0.22f), V(0.60f, 0.08f, 0.03f) * sc, ink(0xcfd8e0, Fin::lamp));
  // arms with hands
  s.rod(at(0.44f, 1.72f, 0), at(0.50f + arm * 0.5f, 1.05f, 0.06f), 0.075f * sc, clothes, 8);
  s.rod(at(-0.44f, 1.72f, 0), at(-0.50f - arm * 0.3f, 1.05f, 0.06f), 0.075f * sc, clothes, 8);
  s.ball(at(0.52f + arm * 0.5f, 1.0f, 0.06f), V(0.10f, 0.13f, 0.09f) * sc, skin, 8, 6);
  s.ball(at(-0.52f - arm * 0.3f, 1.0f, 0.06f), V(0.10f, 0.13f, 0.09f) * sc, skin, 8, 6);
  // neck + head (face points toward +z, i.e. toward camera at yaw 0)
  float hy = 2.10f - sit * 0.2f;
  s.rod(at(0, 1.80f - sit * 0.2f, 0), at(0, hy - 0.10f, 0), 0.09f * sc, skin, 8);
  s.ball(at(0, hy, 0), V(0.21f, 0.25f, 0.20f) * sc, skin, 12, 8);
  // face details so expressions read at a distance
  s.box(at(-0.08f, hy + 0.03f, 0.18f), V(0.045f, 0.03f, 0.02f) * sc, ink(0x1a1512, Fin::matte));
  s.box(at(0.08f, hy + 0.03f, 0.18f), V(0.045f, 0.03f, 0.02f) * sc, ink(0x1a1512, Fin::matte));
  s.ball(at(0, hy - 0.12f, 0.19f), V(0.07f, 0.04f, 0.04f) * sc, ink(0x6b3b2e, Fin::skin), 8, 6); // mouth
  if (helmet) {
    // open-face helmet: cap sits high, face stays visible
    s.ball(at(0, hy + 0.16f, -0.02f), V(0.23f, 0.13f, 0.21f) * sc, helm, 12, 8);
    s.box(at(0, hy + 0.10f, 0.20f), V(0.36f, 0.05f, 0.14f) * sc, ink(0xd9b25c, Fin::metal)); // brim
  }
}

// ---- Environment helpers ----
inline void ground(Scene &s, V center, V size, Ink c) { s.box(center, size, c); }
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
    V h = unit(v + unit(V(-0.4f, 1.f, 0.6f)));
    float spec = pow(max(0.f, dot(n, h)), mix(8.f, 90.f, 1.f - rough)) * (1.f - rough) * (metal > 0.5f ? 1.6f : 0.5f);
    float diff = max(0.f, a.nd) * a.l;
    float amb = 0.16f + 0.14f * max(0.f, n.y);
    float fres = pow(1.f - max(0.f, dot(n, v)), 4.f) * 0.22f;
    V light = base * (amb + 0.95f * diff) + rgb(0xffe8c8) * (spec + fres * diff);
    if (fin == Fin::lamp) light += base * 0.55f;
    light *= mix(0.5f, 1.f, a.ao);
    float f = 1.f - expf(-a.d * 0.010f);
    return mix(light, fogColor, f);
  }
};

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
