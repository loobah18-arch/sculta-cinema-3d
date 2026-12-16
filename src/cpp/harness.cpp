// Fixed harness around the vendored MIT renderer (studio.h).
// The AI writes scene.hpp with ONLY build(Scene&,t) and configure(Shader&).
// Camera and sun are FIXED here so generated scenes can never aim away or go dark.
#include "studio.h"
#include <cstdio>
#include <cstdlib>

struct DefaultShader {
  V fogColor = rgb(0x101820), skyTop = rgb(0x2b3d52), skyLow = rgb(0x6b5a46);
  V sky(V ray) const {
    float k = sat(ray.y * 0.5f + 0.5f);
    return mix(skyLow, skyTop, k);
  }
  V surface(Pixel a, Raster &r) const {
    V base = a.ink.color;
    float diff = max(0.f, a.nd) * a.l;
    V lit = base * (0.18f + 0.95f * diff) + rgb(0xffe6c0) * a.nd * a.l * 0.12f;
    lit *= mix(0.55f, 1.f, a.ao);
    float f = 1.f - expf(-a.d * 0.012f);
    return mix(lit, fogColor, f);
  }
};

#include "scene.hpp"

// Fixed stage so generated scenes always have depth, floor, walls and a light.
void buildStage(Scene &s) {
  Ink floor(0x3a3630), wall(0x5a4a3c), rail(0xffd9a0, 1);
  s.box({0, -0.5f, -3}, {12, 1.f, 12}, floor);
  s.box({0, 4, -7}, {12, 8, 0.5f}, wall);
  s.box({-6, 4, -2}, {0.5f, 8, 12}, wall);
  s.box({6, 4, -2}, {0.5f, 8, 12}, wall);
  s.rod({-4, 0.5f, -6.6f}, {-4, 5, -6.6f}, 0.04f, rail, 8);
  s.rod({-3.4f, 0.5f, -6.6f}, {-3.4f, 5, -6.6f}, 0.04f, rail, 8);
  for (int i = 0; i < 7; i++) {
    float y = 0.8f + i * 0.6f;
    s.rod({-4, y, -6.6f}, {-3.4f, y, -6.6f}, 0.03f, rail, 8);
  }
}

int main(int argc, char **argv) {
  if (argc < 6) return 2;
  int w = atoi(argv[1]), h = atoi(argv[2]);
  int start = atoi(argv[3]), count = atoi(argv[4]), total = atoi(argv[5]);
  if (w < 16 || h < 16 || count < 1 || total < 1) return 2;
  for (int f = 0; f < count; f++) {
    float t = (start + f) / (float)total;
    Scene s;
    buildStage(s);      // fixed, well-composed room; AI only adds the subject
    build(s, t);
    Camera cam;
    cam.look({0, 2.6f, 8}, {0, 1.4f, -2}, 55);   // fixed framing on the stage
    Sun sun;
    sun.dir = unit(V(-0.4f, 1, 0.6f));
    sun.target = {0, 1, -2};
    sun.extent = 24;
    DefaultShader shader;
    configure(shader);
    Frame out = develop(s, cam, sun, w, h, 2, shader);
    out.output();
  }
  return 0;
}
