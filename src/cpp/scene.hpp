#pragma once
void build(Scene &s, float t) {
  Ink vest = ink(0xd9832a, Fin::cloth), skin = ink(0xc98f68, Fin::skin);
  Ink helm = ink(0xf0c24e, Fin::lamp), timber = ink(0x6b4a2f, Fin::rock);
  Ink steel = ink(0x6b7785, Fin::metal), rock = ink(0x4a3c30, Fin::rock);
  mineSet(s, {-3.2f, 0.2f, -2}, timber, steel, rock);
  for (int i = 0; i < 12; i++) {
    float x = -3.f + (i % 5) * 1.3f;
    float z = -1.f - (i / 5) * 0.9f;
    human(s, {x, 0, z}, 1.7f, vest, skin, helm, 0.f, t, 4, true, i);
  }
}
void configure(FilmShader &sh) {
  sh.fogColor = rgb(0x140f0c);
  sh.skyTop = rgb(0x2a1f18);
  sh.skyLow = rgb(0x4a3526);
  sh.cameraPreset = 0;
}
