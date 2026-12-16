#pragma once
void build(Scene &s, float t) {
    // Set the desert camp environment
    surfaceCamp(s,
        ink(0xC2A679, Fin::cloth), // tent fabric
        ink(0x8B5A2B, Fin::rock),  // ground cover
        ink(0x777777, Fin::metal) // steel frames
    );
    // Simple signs held by families (matte yellow)
    Ink signInk = ink(0xFFD700, Fin::matte);
    s.box({-3.f,0.f,-2.f},{0.2f,1.f,0.05f},signInk);
    s.box({0.f,0.f,-3.f},{0.2f,1.f,0.05f},signInk);
    s.box({3.f,0.f,-1.f},{0.2f,1.f,0.05f},signInk);
    // Populate the camp with families waiting for rescuers
    Ink clothA = ink(0x556B2F, Fin::cloth); // olive
    Ink clothB = ink(0x8B4513, Fin::cloth); // saddle brown
    Ink skinInk = ink(0xF1C27D, Fin::skin);
    int N = 24; // number of people
    for (int i = 0; i < N; ++i) {
        float x = -3.f + (i % 6) * 1.f + 0.1f * randf(i);
        float z = -2.f - (i / 6) * 0.8f + 0.1f * randf(i + 100);
        float h = 1.6f + 0.2f * randf(i + 200);
        Ink clothes = (i % 2 == 0) ? clothA : clothB;
        float yaw = 0.15f * (randf(i + 300) - 0.5f);
        human(s, {x,0.f,z}, h, clothes, skinInk, Ink{}, yaw, t, 0, false, 0);
    }
}
void configure(FilmShader &sh) {
    sh.fogColor = rgb(0x140f0c);
    sh.skyTop   = rgb(0x2a1f18);
    sh.skyLow   = rgb(0x4a3526);
    sh.cameraPreset = 0;
}
