#pragma once
void build(Scene &s,float t){
V lampPos={0.f,2.f,-3.f};
Ink timber=ink(0x8b5a2b,Fin::rock);
Ink steel=ink(0x777777,Fin::metal);
Ink rock=ink(0x555555,Fin::rock);
mineSet(s,lampPos,timber,steel,rock);
Ink clothes=ink(0x555555,Fin::cloth);
Ink skin=ink(0xe0c0a0,Fin::skin);
Ink helmet=ink(0x333333,Fin::metal);
int N=33;
for(int i=0;i<N;i++){
float x=-2.f+(i%7)*0.6f+0.1f*randf(0);
float z=-4.f-(i/7)*0.5f+0.1f*randf(0);
human(s,{x,0.f,z},1.7f,clothes,skin,helmet,0.f,t,6,true,0);
}
}
void configure(FilmShader &sh){sh.fogColor=rgb(0x140f0c);sh.skyTop=rgb(0x2a1f18);sh.skyLow=rgb(0x4a3526);}