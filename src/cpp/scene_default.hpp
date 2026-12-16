#pragma once
void build(Scene &s, float t) {
  Ink cloth(0x9aa7b4), skin(0xd8a07a);
  for (int i = 0; i < 4; i++) {
    float x = (i - 1.5f) * 1.1f;
    s.box({x, 0.9f, -2}, {0.45f, 1.5f, 0.32f}, cloth);
    s.ball({x, 1.85f, -2}, {0.18f, 0.18f, 0.18f}, skin);
  }
}
void configure(DefaultShader &sh) {
  sh.fogColor = rgb(0x101820);
  sh.skyTop = rgb(0x2b3d52);
  sh.skyLow = rgb(0x6b5a46);
}
