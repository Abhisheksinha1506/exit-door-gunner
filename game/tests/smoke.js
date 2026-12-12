'use strict';
global.DATA = require('../js/data.js');
const D = global.DATA;
const SIM = require('../js/sim.js');
let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const s=SIM.create();
ok(s.phase==='title','title');
SIM.start(s);ok(s.phase==='play','level 1 loads');
ok(s.s.player.hp===100&&s.s.player.armor===50,'hp+armor init');
const NOP={up:false,down:false,left:false,right:false,jump:false,fire:false,mouseFire:false,weaponKey:false,aimX:0,aimY:0};
// settle on ground
for(let i=0;i<120;i++)SIM.step(s,NOP,1/60);
ok(s.s.player.onGround,'lands on ground');
// move right
const x0=s.s.player.x;
for(let i=0;i<60;i++)SIM.step(s,{...NOP,right:true},1/60);
ok(s.s.player.x>x0+50,'runs right');
// jump
const y0=s.s.player.y;
SIM.step(s,{...NOP,jump:true},1/60);
ok(s.s.player.vy<0||s.s.player.y<y0,'jump launches');
for(let i=0;i<120;i++)SIM.step(s,NOP,1/60);
ok(s.s.player.onGround,'lands after jump');
// weapon cycle
s.s.player.weapon='pistol';
SIM.step(s,{...NOP,weaponKey:true},1/60);
ok(s.s.player.weapon==='shotgun','weapon cycle');
// fire consumes shotgun ammo
const a0=s.s.player.ammo.shotgun;
for(let i=0;i<60;i++)SIM.step(s,{...NOP,fire:true,aimX:s.s.player.x+100,aimY:s.s.player.y},1/60);
ok(s.s.player.ammo.shotgun<a0,'shotgun ammo consumed');
// turret shoots player
const s2=SIM.create();SIM.start(s2);
s2.s.player.x=1500;s2.s.player.y=300;s2.s.player.hp=1e9;s2.s.player.armor=0;s2.s.player.iframes=0;
let shot=false;
for(let i=0;i<600;i++){SIM.step(s2,NOP,1/60);if(s2.s.bullets.some(b=>!b.friendly))shot=true;}
ok(shot,'turret fires at player');
// bullet kills walker
const s3=SIM.create();SIM.start(s3);
const w=s3.s.enemies.find(e=>e.type==='walker');
s3.s.player.x=w.x-60;s3.s.player.y=w.y;s3.s.player.hp=1e9;s3.s.player.iframes=0;
const whp=w.hp;const k0=s3.s.kills;
for(let i=0;i<300;i++){
  const t=s3.s.enemies.find(e=>!e.dead&&e.type==='walker');
  if(!t)break;
  SIM.step(s3,{...NOP,fire:true,weaponKey:false,aimX:t.x+t.w/2,aimY:t.y+t.h/2},1/60);
}
ok(s3.s.kills>k0,'gunfire kills enemy');
// armor absorbs
const s4=SIM.create();SIM.start(s4);
s4.s.player.iframes=0;s4.s.player.armor=50;s4.s.player.hp=100;
s4.s.bullets.push({x:s4.s.player.x+8,y:s4.s.player.y+12,vx:0,vy:0,life:1,dmg:30,friendly:false});
SIM.step(s4,NOP,1/60);
ok(s4.s.player.hp===100&&s4.s.player.armor===20,'armor absorbs first');
// full campaign -> win (god mode, teleport near exits)
const s5=SIM.create();SIM.start(s5);
let g=0;
while(s5.phase!=='win'&&s5.phase!=='lose'&&g++<600000){
  s5.s.player.hp=1e9;s5.s.player.armor=50;s5.s.player.iframes=0;
  s5.s.player.weapon='chaingun';s5.s.player.ammo.chaingun=99999;
  const L=D.LEVELS[s5.level];
  const t=s5.s.enemies.find(e=>!e.dead);
  if(t){
    // teleport beside target at same height for a clean shot
    s5.s.player.x=Math.max(10,t.x-70);s5.s.player.y=t.y+t.h/2-12;s5.s.player.vx=0;s5.s.player.vy=0;
    SIM.step(s5,{...NOP,fire:true,aimX:t.x+t.w/2,aimY:t.y+t.h/2},1/60);
  }else{
    // all clear — step into exit door
    const ex=L.exit;
    s5.s.player.x=ex.x+ex.w/2-8;s5.s.player.y=ex.y+ex.h-30;s5.s.player.vx=0;s5.s.player.vy=0;
    SIM.step(s5,NOP,1/60);
  }
}
ok(s5.phase==='win','3 episodes -> win');
// death by damage
const s6=SIM.create();SIM.start(s6);
s6.s.player.iframes=0;s6.s.player.armor=0;
for(let i=0;i<4000&&s6.phase==='play';i++){
  s6.s.bullets=[{x:s6.s.player.x+8,y:s6.s.player.y+12,vx:0,vy:0,life:2,dmg:999,friendly:false}];
  SIM.step(s6,NOP,1/60);
}
ok(s6.phase==='lose','lethal -> lose');
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
