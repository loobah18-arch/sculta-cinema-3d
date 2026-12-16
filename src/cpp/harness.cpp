// Fixed harness around our high-quality human renderer (renderlib.hpp on studio.h).
// AI writes scene.hpp with ONLY build(Scene&,t) and configure(FilmShader&).
// Camera, sun, stage and film finish are fixed so output stays cinematic.
#include "renderlib.hpp"
#include <cstdio>
#include <cstdlib>

void buildStage(Scene &s) {
  Ink rock = ink(0x2e2620, Fin::rock), floor = ink(0x3a3128, Fin::rock), rail = ink(0xd9b25c, Fin::metal);
  ground(s, {0, -0.5f, -3}, {14, 1.f, 14}, floor);
  ground(s, {0, 4, -7}, {14, 8, 0.5f}, rock);
  ground(s, {-7, 4, -2}, {0.5f, 8, 14}, rock);
  ground(s, {7, 4, -2}, {0.5f, 8, 14}, rock);
  s.rod({-4.5f, 0, -6.6f}, {-4.5f, 5.5f, -6.6f}, 0.045f, rail, 8);
  s.rod({-3.8f, 0, -6.6f}, {-3.8f, 5.5f, -6.6f}, 0.045f, rail, 8);
  for (int i = 0; i < 8; i++) {
    float y = 0.6f + i * 0.6f;
    s.rod({-4.5f, y, -6.6f}, {-3.8f, y, -6.6f}, 0.03f, rail, 8);
  }
}

#include "scene.hpp"

int main(int argc, char **argv) {
  if (argc < 6) return 2;
  int w = atoi(argv[1]), h = atoi(argv[2]);
  int start = atoi(argv[3]), count = atoi(argv[4]), total = atoi(argv[5]);
  if (w < 16 || h < 16 || count < 1 || total < 1) return 2;
  for (int f = 0; f < count; f++) {
    float t = (start + f) / (float)total;
    Scene s;
    buildStage(s);
    build(s, t);
    Camera cam;
    cam.look({0, 1.85f, 7.5f}, {0, 1.45f, -2}, 48);
    Sun sun;
    sun.dir = unit(V(-0.4f, 1, 0.6f));
    sun.target = {0, 1, -2};
    sun.extent = 26;
    FilmShader shader;
    configure(shader);
    Frame out = develop(s, cam, sun, w, h, 2, shader);
    finish(out, start + f);
    out.output();
  }
  return 0;
}
