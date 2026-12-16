// C++ audio engine: synthesizes a per-shot score + foley stereo WAV from cues.
// Input file lines: "startSec durSec kind" where kind = hum|tick|boom|tape|buzz|wave
// Output: 48kHz stereo 16-bit WAV on stdout.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <vector>
#include <string>
#include <fstream>

static const int SR = 48000;
static uint32_t rng = 12345;
static float rnd() { rng = rng * 1664525u + 1013904223u; return ((rng >> 8) / 16777216.f) * 2.f - 1.f; }

struct Cue { float start, dur; std::string kind; };

int main(int argc, char **argv) {
  if (argc < 3) return 2;
  float total = atof(argv[1]);
  std::ifstream in(argv[2]);
  std::vector<Cue> cues;
  std::string kind;
  float st, du;
  while (in >> st >> du >> kind) cues.push_back({st, du, kind});
  size_t n = (size_t)(total * SR);
  std::vector<float> L(n, 0.f), R(n, 0.f);
  // Score bed: slow minor drone + pulsing fifth.
  for (size_t i = 0; i < n; i++) {
    float t = (float)i / SR;
    float bed = 0.035f * sinf(t * 1.7f) + 0.022f * sinf(t * 2.55f + 0.6f) + 0.012f * sinf(t * 0.85f);
    bed *= 0.8f + 0.2f * sinf(t * 0.31f);
    L[i] = bed; R[i] = bed * 0.94f + 0.006f * sinf(t * 1.31f);
  }
  // Foley cues.
  for (const Cue &c : cues) {
    size_t s = (size_t)(c.start * SR), e = s + (size_t)(c.dur * SR);
    if (e > n) e = n;
    for (size_t i = s; i < e; i++) {
      float t = (float)(i - s) / SR;
      float env = expf(-t * 3.f);
      float v = 0.f;
      if (c.kind == "tick") v = rnd() * 0.18f * expf(-t * 22.f);
      else if (c.kind == "boom") v = sinf(t * 62.f) * 0.22f * env + rnd() * 0.05f * env;
      else if (c.kind == "tape") v = (rnd() * 0.06f + sinf(t * 440.f) * 0.02f) * env;
      else if (c.kind == "buzz") v = sinf(t * 90.f) * 0.08f * env;
      else if (c.kind == "wave") v = (0.5f + 0.5f * sinf(t * 5.f)) * rnd() * 0.09f * env;
      L[i] += v; R[i] += v * 0.97f;
    }
  }
  // WAV header (16-bit stereo).
  uint32_t data = (uint32_t)(n * 4);
  auto w32 = [&](uint32_t x) { std::fputc(x & 255, stdout); std::fputc((x >> 8) & 255, stdout); std::fputc((x >> 16) & 255, stdout); std::fputc((x >> 24) & 255, stdout); };
  auto w16 = [&](uint16_t x) { std::fputc(x & 255, stdout); std::fputc((x >> 8) & 255, stdout); };
  std::fwrite("RIFF", 1, 4, stdout); w32(36 + data); std::fwrite("WAVEfmt ", 1, 8, stdout);
  w32(16); w16(1); w16(2); w32(SR); w32(SR * 4); w16(4); w16(16);
  std::fwrite("data", 1, 4, stdout); w32(data);
  for (size_t i = 0; i < n; i++) {
    int a = (int)(std::max(-1.f, std::min(1.f, L[i])) * 32767.f);
    int b = (int)(std::max(-1.f, std::min(1.f, R[i])) * 32767.f);
    w16((uint16_t)a); w16((uint16_t)b);
  }
  return 0;
}
