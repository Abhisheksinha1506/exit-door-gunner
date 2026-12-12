'use strict';
(function () {
  const cv = document.getElementById('game');
  RENDER.init(cv);
  const s = SIM.create();
  const inp = { up: false, down: false, left: false, right: false, jump: false, fire: false, mouseFire: false, weaponKey: false, aimX: 0, aimY: 0 };
  const keys = {};
  function sync() {
    inp.left = !!(keys.KeyA || keys.ArrowLeft); inp.right = !!(keys.KeyD || keys.ArrowRight);
    inp.jump = !!(keys.Space || keys.KeyW || keys.ArrowUp);
    inp.fire = !!keys.KeyJ || keys.KeyF;
    inp.mouseFire = mouse.down;
  }
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyQ') inp.weaponKey = true;
    if (e.code === 'Enter' && (s.phase === 'title' || s.phase === 'win' || s.phase === 'lose')) SIM.start(s);
    sync();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; sync(); });
  const mouse = { down: false };
  cv.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect();
    const sx = (e.clientX - r.left) * (640 / r.width);
    const sy = (e.clientY - r.top) * (400 / r.height);
    inp.aimX = sx + (s.s ? s.s.cam : 0); inp.aimY = sy;
  });
  cv.addEventListener('mousedown', () => { mouse.down = true; sync(); });
  window.addEventListener('mouseup', () => { mouse.down = false; sync(); });
  function title() {
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0d2818'; ctx.fillRect(0, 0, 640, 400);
    ctx.fillStyle = 'rgba(6,10,6,0.85)'; ctx.fillRect(0, 0, 640, 400);
    ctx.fillStyle = '#66bb6a'; ctx.font = 'bold 36px monospace'; ctx.textAlign = 'center';
    ctx.fillText('EXIT DOOR GUNNER', 320, 130);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 20px monospace';
    ctx.fillText('THREE EPISODES', 320, 162);
    ctx.fillStyle = '#b0bec5'; ctx.font = '12px monospace';
    ctx.fillText('Fight your way to the exit', 320, 192);
    ctx.fillStyle = '#eceff1'; ctx.font = '13px monospace';
    ['A/D or ←/→ move · SPACE/W/↑ jump · mouse aim · click/J fire', 'Q weapon: pistol / shotgun / chaingun', '3 episodes — reach each EXIT door', 'ENTER start'].forEach((l, i) => ctx.fillText(l, 320, 240 + i * 26));
  }
  function overlay(t, sub, color) {
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(6,8,14,0.7)'; ctx.fillRect(160, 140, 320, 140);
    ctx.fillStyle = color; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
    ctx.fillText(t, 320, 200); ctx.fillStyle = '#eceff1'; ctx.font = '15px monospace';
    ctx.fillText(sub, 320, 232); ctx.fillStyle = '#ffd54f'; ctx.font = '12px monospace';
    ctx.fillText('ENTER', 320, 268);
  }
  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000; last = now;
    if (s.phase === 'title') title();
    else {
      SIM.step(s, inp, dt); RENDER.draw(s, dt);
      if (s.phase === 'win') overlay('IT\'S DONE', `SCORE ${s.score}`, '#66bb6a');
      if (s.phase === 'lose') overlay('GAME OVER', `SCORE ${s.score}`, '#ef5350');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
