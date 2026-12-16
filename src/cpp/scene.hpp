#pragma once

void build(Scene &s, float t) {
    // Mine entrance
    s.box(V{0.f,1.f,-2.f}, V{2.f,2.f,2.f}, rgb(0x8B4513));
    // Dust particles floating in the air
    s.ball(V{-1.f,0.2f,-3.f}, V{0.1f,0.1f,0.1f}, rgb(0xCCCCCC));
    s.ball(V{0.5f,0.3f,-2.5f}, V{0.08f,0.08f,0.08f}, rgb(0xCCCCCC));
    s.ball(V{1.2f,0.15f,-4.f}, V{0.07f,0.07f,0.07f}, rgb(0xCCCCCC));
    s.ball(V{-0.8f,0.25f,-1.5f}, V{0.09f,0.09f,0.09f}, rgb(0xCCCCCC));
    s.ball(V{0.f,0.2f,-3.5f}, V{0.06f,0.06f,0.06f}, rgb(0xCCCCCC));
}

void configure(DefaultShader &sh) {
    sh.fogColor=rgb(0x101820);
    sh.skyTop=rgb(0x2b3d52);
    sh.skyLow=rgb(0x6b5a46);
}
