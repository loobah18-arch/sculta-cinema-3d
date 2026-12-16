#pragma once
// Subject only — stage (floor/walls/ladder) and camera are fixed by the harness.
void build(Scene &s, float t) {
  Ink vest = ink(0xe08b2c, Fin::cloth), shirt = ink(0x2a5d8f, Fin::cloth);
  Ink skin = ink(0xc98f68, Fin::skin), helm = ink(0xf2c14e, Fin::lamp);
  rockpile(s, {2.5f, 0, -4}, 1.6f, ink(0x4a3c30, Fin::rock), 7);
  for (int i = 0; i < 33; i++) {
    float x = (i % 9 - 4) * 0.78f;
    float z = -0.8f - (i / 9) * 0.85f;
    human(s, {x, 0, z}, 1.68f + randf(i) * 0.12f, (i % 2 ? vest : shirt), skin, helm, 0.f, t, 4, true, i);
  }
}
void configure(FilmShader &sh) {
  sh.fogColor = rgb(0x140f0c);
  sh.skyTop = rgb(0x2a1f18);
  sh.skyLow = rgb(0x4a3526);
}
