'use strict';
/* Exit Door Gunner renderer: a side-scrolling run through three episodes,
   each with its own parallax world (jungle road, stone fortress, neon HQ),
   themed ground and platforms, and a lit EXIT door. The commando, walkers,
   heavies and wall turrets are drawn as shaded figures with running legs
   and aimed guns, plus muzzle flashes, tracers and explosions. Reads the
   state and draws it; it never changes the rules.

   The stage stays 640 x 400 at a fixed shape, because game.js turns mouse
   positions into world positions with that size. */
const RENDER = (() => {
  const D = DATA, V = D.VIEW, W = V.w, H = V.h;
  const TAU = Math.PI * 2;
  const INK = '#0a0d12';
  const FONT = "'Trebuchet MS',Verdana,sans-serif";
  const rnd = n => FX.rnd(n);
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const THEMES = {
    jungle: { sky: ['#0e2a1f', '#2f6b47', '#e0b06a'], far: '#163d27', mid: '#1f5432', ground: ['#5d4037', '#3e2723'], top: '#4caf50', plat: ['#8d6e4f', '#5d4030'], accent: '#a5d6a7' },
    fortress: { sky: ['#161a2e', '#3c4366', '#8a7ea8'], far: '#252a44', mid: '#343b5c', ground: ['#5c6670', '#37404a'], top: '#8796a4', plat: ['#7b8794', '#4f5963'], accent: '#cfd8dc' },
    hq: { sky: ['#0b0518', '#2b0f4a', '#5e1f6e'], far: '#1c0d33', mid: '#2e1650', ground: ['#3b2a55', '#1d1330'], top: '#e040fb', plat: ['#5a4a7a', '#352a4d'], accent: '#ea80fc' },
  };
  const look = { last: 0, world: null, enemies: new Set(), bullets: new WeakSet(), hp: 0, hurt: 0, flash: 0, step: 0 };
  let ctx;

  function init(cv) { ctx = cv.getContext('2d'); }

  /** Sizes the canvas to its CSS box (kept at the stage's shape) and maps the 640 x 400 stage onto it. */
  function begin() {
    const c = ctx.canvas, ratio = Math.min(2, window.devicePixelRatio || 1), r = c.getBoundingClientRect();
    const pw = Math.max(1, Math.round((r.width || W) * ratio)), ph = Math.max(1, Math.round((r.height || H) * ratio));
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now;
    v.t += v.dt; v.calm = calmQuery.matches;
    v.k = Math.min(pw / W, ph / H); v.x = 0; v.y = 0; v.w = W; v.h = H;
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return v;
  }

  /** One cached canvas per key; rebuilt, and the old one dropped, when the scale changes. */
  const layers = {};
  function layer(key, w, h, paint) {
    const scale = FX.view.k, hit = layers[key];
    if (hit && hit.k === scale) return hit.canvas;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round';
    paint(g, w, h);
    layers[key] = { k: scale, canvas: c };
    return c;
  }

  // ---------- parallax backdrop ----------
  function sky(theme) {
    const th = THEMES[theme];
    return layer('sky_' + theme, W, H, g => {
      g.fillStyle = FX.fade(g, 0, 0, 0, H, th.sky); g.fillRect(0, 0, W, H);
      if (theme === 'jungle') { FX.disc(g, 470, 250, 70); g.fillStyle = 'rgba(255,200,120,.35)'; g.fill(); FX.disc(g, 470, 250, 40); g.fillStyle = '#ffcc80'; g.fill(); }
      else { for (let i = 0; i < 70; i++) { g.globalAlpha = 0.3 + rnd(i) * 0.6; g.fillStyle = '#fff'; g.fillRect(rnd(i * 3) * W, rnd(i * 7) * H * 0.6, 1.4, 1.4); } g.globalAlpha = 1; }
      if (theme === 'fortress') { FX.disc(g, 140, 80, 26); g.fillStyle = '#eceff1'; g.fill(); }
    });
  }
  function wrapX(base, cam, rate, span) { return ((base - cam * rate) % span + span) % span - 120; }
  function backdrop(theme, cam, t) {
    const th = THEMES[theme], span = W + 240;
    ctx.drawImage(sky(theme), 0, 0, W, H);
    for (let i = 0; i < 9; i++) { // far
      const x = wrapX(i * 110, cam, 0.2, span), h = 90 + rnd(i + 3) * 90;
      ctx.fillStyle = th.far;
      if (theme === 'jungle') { FX.disc(ctx, x + 40, H - 120 - h * 0.6, 60, h * 0.6); ctx.fill(); ctx.fillRect(x + 36, H - 130 - h * 0.2, 8, 100); }
      else if (theme === 'fortress') { ctx.fillRect(x, H - 120 - h, 70, h + 120); for (let k = 0; k < 4; k++) ctx.fillRect(x + k * 20, H - 130 - h, 12, 12); }
      else { ctx.fillRect(x, H - 140 - h, 54, h + 140); ctx.fillStyle = 'rgba(234,128,252,.35)'; for (let k = 0; k < 5; k++) ctx.fillRect(x + 8 + (k % 2) * 24, H - 130 - h + k * 22, 12, 4); }
    }
    for (let i = 0; i < 10; i++) { // mid
      const x = wrapX(i * 96 + 40, cam, 0.5, span), h = 50 + rnd(i * 5) * 60;
      ctx.fillStyle = th.mid;
      if (theme === 'jungle') { for (let k = 0; k < 3; k++) { FX.poly(ctx, [x + k * 18, H - 40, x + 20 + k * 18, H - 80 - h, x + 40 + k * 18, H - 40]); ctx.fill(); } }
      else if (theme === 'fortress') { ctx.fillRect(x, H - 60 - h, 90, h + 60); ctx.fillStyle = 'rgba(255,214,120,.4)'; ctx.fillRect(x + 20, H - 40 - h, 6, 10); ctx.fillRect(x + 60, H - 30 - h, 6, 10); }
      else { ctx.fillRect(x, H - 60 - h, 80, h + 60); ctx.strokeStyle = 'rgba(224,64,251,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, H - 60 - h); ctx.lineTo(x + 80, H - 60 - h); ctx.stroke(); }
    }
    if (theme === 'jungle' && !FX.view.calm) for (let i = 0; i < 16; i++) { // fireflies
      const x = wrapX(i * 47, cam, 0.7, span) + Math.sin(t + i) * 10, y = 150 + rnd(i * 9) * 150 + Math.cos(t * 1.3 + i) * 8;
      FX.glow(ctx, x, y, 6, '#f4ff81', 0.4 + Math.sin(t * 3 + i) * 0.3);
    }
  }

  // ---------- level geometry ----------
  function solid(r, theme, ground) {
    const th = THEMES[theme], [x, y, w, h] = r, hh = Math.min(h, H - y + 4);
    if (ground) {
      ctx.fillStyle = FX.fade(ctx, 0, y, 0, y + hh, th.ground); ctx.fillRect(x, y, w, hh);
      ctx.fillStyle = th.top; ctx.fillRect(x, y, w, 4);
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      for (let gx = Math.floor(x / 32) * 32; gx < x + w; gx += 32) ctx.fillRect(gx, y + 10 + (gx / 32 % 2) * 8, 14, 3);
      if (theme === 'jungle') { ctx.fillStyle = '#66bb6a'; for (let gx = Math.floor(x / 9) * 9; gx < x + w; gx += 9) FX.poly(ctx, [gx, y, gx + 3, y - 4 - rnd(gx) * 4, gx + 6, y]), ctx.fill(); }
      return;
    }
    if (h > 14) { // pillars
      ctx.fillStyle = FX.fade(ctx, x, 0, x + w, 0, [th.plat[0], th.plat[1]]); ctx.fillRect(x, y, w, hh);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + w - 5, y, 5, hh);
      return;
    }
    FX.shadow(ctx, x + w / 2, y + h + 6, w * 0.45, 4, 0.25);
    FX.box(ctx, x, y, w, h, 3); FX.ink(ctx, FX.fade(ctx, 0, y, 0, y + h, th.plat), 1.5, INK);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 2, y + 1, w - 4, 2);
    if (theme === 'jungle') { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let k = x + 18; k < x + w; k += 18) { ctx.beginPath(); ctx.moveTo(k, y + 2); ctx.lineTo(k, y + h - 2); ctx.stroke(); } }
    if (theme === 'hq') { ctx.fillStyle = 'rgba(224,64,251,.6)'; ctx.fillRect(x + 4, y + h - 3, w - 8, 1.5); }
  }
  function exitDoor(L, t) {
    const e = L.exit, th = THEMES[L.theme];
    FX.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, 70, '#69f0ae', FX.view.calm ? 0.3 : 0.3 + Math.sin(t * 3) * 0.1);
    ctx.fillStyle = '#263238'; ctx.fillRect(e.x - 6, e.y - 6, e.w + 12, e.h + 6);
    ctx.fillStyle = FX.fade(ctx, e.x, 0, e.x + e.w, 0, ['#546e7a', '#90a4ae', '#455a64']); ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(e.x + e.w / 2, e.y); ctx.lineTo(e.x + e.w / 2, e.y + e.h); ctx.stroke();
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(e.x + e.w / 2 - 6, e.y + e.h * 0.5, 4, 2); ctx.fillRect(e.x + e.w / 2 + 2, e.y + e.h * 0.5, 4, 2);
    FX.box(ctx, e.x + e.w / 2 - 18, e.y - 22, 36, 14, 3); FX.ink(ctx, '#0b2e1a', 1.5, '#69f0ae');
    FX.text(ctx, 'EXIT', e.x + e.w / 2, e.y - 15, { size: 10, weight: 900, font: FONT, color: '#b9f6ca' });
    void th;
  }

  // ---------- figures ----------
  function soldier(x, y, w, h, o) {
    const cx = x + w / 2, run = o.run, sw = o.calm ? 0 : Math.sin(o.phase) * run;
    FX.shadow(ctx, cx, y + h, w * 0.7, 3, 0.35);
    ctx.lineCap = 'round';
    ctx.strokeStyle = o.pants; ctx.lineWidth = w * 0.3; // legs
    ctx.beginPath(); ctx.moveTo(cx - 2, y + h * 0.6); ctx.lineTo(cx - 2 + sw * 4, y + h - 1); ctx.moveTo(cx + 2, y + h * 0.6); ctx.lineTo(cx + 2 - sw * 4, y + h - 1); ctx.stroke();
    FX.box(ctx, cx - w * 0.45, y + h * 0.28, w * 0.9, h * 0.4, 3); FX.ink(ctx, o.blink ? '#fff' : FX.fade(ctx, cx - w / 2, 0, cx + w / 2, 0, o.body), 1.5, INK);
    FX.disc(ctx, cx, y + h * 0.17, w * 0.32); FX.ink(ctx, o.blink ? '#fff' : o.skin, 1.5, INK);
    ctx.fillStyle = o.hat; ctx.beginPath(); ctx.arc(cx, y + h * 0.15, w * 0.34, Math.PI, 0); ctx.fill();
    if (o.visor) { ctx.fillStyle = o.visor; ctx.fillRect(cx + (o.face > 0 ? 0 : -w * 0.32), y + h * 0.14, w * 0.32, 2.5); }
    // gun arm
    ctx.save(); ctx.translate(cx, y + h * 0.38); ctx.rotate(o.aim);
    ctx.fillStyle = '#263238'; ctx.fillRect(2, -2, o.gun, 4); ctx.fillRect(2, 0, 4, 4);
    ctx.fillStyle = o.skin; FX.disc(ctx, 3, 0, 2.2); ctx.fill();
    ctx.restore();
  }
  function turret(e, p, t, blink) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2, a = Math.atan2(p.y + p.h / 2 - cy, p.x + p.w / 2 - cx);
    ctx.fillStyle = '#37474f'; ctx.fillRect(e.x - 2, e.y + e.h - 4, e.w + 4, 6);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = '#263238'; ctx.fillRect(4, -3, 16, 6); ctx.restore();
    FX.disc(ctx, cx, cy, e.w * 0.55); FX.ink(ctx, blink ? '#fff' : FX.fade(ctx, e.x, e.y, e.x + e.w, e.y + e.h, ['#b0bec5', '#546e7a', '#37474f']), 1.5, INK);
    FX.disc(ctx, cx, cy, 3); ctx.fillStyle = '#ff1744'; ctx.fill(); FX.glow(ctx, cx, cy, 10, '#ff1744', 0.5 + Math.sin(t * 6) * 0.2);
  }

  // ---------- events seen between frames ----------
  function track(st) {
    if (look.world !== st) { look.world = st; look.enemies = new Set(st.enemies.filter(e => !e.dead)); look.hp = st.player.hp + st.player.armor; FX.clear(); }
    for (const b of st.bullets) if (!look.bullets.has(b)) {
      look.bullets.add(b);
      if (b.friendly) { look.flash = 0.06; FX.burst(3, 60, { x: b.x, y: b.y, life: 0.12, size: 2, color: '#ffe082', kind: 'spark' }); }
    }
    const now = new Set(st.enemies.filter(e => !e.dead));
    for (const e of look.enemies) if (!now.has(e)) {
      const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      FX.burst(22, 150, { x: cx, y: cy, life: 0.5, size: 3, color: '#ffab40', kind: 'spark', drag: 2 });
      FX.burst(8, 40, { x: cx, y: cy, life: 1, size: 8, grow: 16, color: 'rgba(80,80,90,.6)', kind: 'smoke', drag: 2, g: -40 });
      FX.emit({ x: cx, y: cy, life: 0.35, size: 6, grow: 90, color: 'rgba(255,214,120,.7)', kind: 'ring' });
    }
    look.enemies = now;
    const hp = st.player.hp + st.player.armor;
    if (hp < look.hp) look.hurt = 0.35;
    look.hp = hp;
  }

  // ---------- frame ----------
  function draw(s, dt) {
    const v = begin();
    const st = s.s; if (!st) return;
    const L = D.LEVELS[s.level], th = THEMES[L.theme] || THEMES.jungle;
    track(st);
    const t = st.time;
    backdrop(L.theme, st.cam, v.t);
    const sh = st.shake && !v.calm ? st.shake : 0;
    ctx.save(); ctx.translate(-st.cam + (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    const left = st.cam - 40, right = st.cam + W + 40;
    st.solids.forEach((r, i) => { if (r[0] + r[2] > left && r[0] < right) solid(r, L.theme, i === 0); });
    exitDoor(L, v.t);
    for (const u of st.pickups) {
      if (u.taken) continue;
      const bob = v.calm ? 0 : Math.sin(t * 4 + u.x) * 2, col = u.type === 'hp' ? '#66bb6a' : u.type === 'armor' ? '#42a5f5' : '#ffd54f';
      FX.glow(ctx, u.x, u.y + bob, 16, col, 0.5);
      FX.box(ctx, u.x - 8, u.y - 7 + bob, 16, 13, 3); FX.ink(ctx, FX.fade(ctx, 0, u.y - 7, 0, u.y + 6, ['#fff', col]), 1.2, INK);
      ctx.fillStyle = INK;
      if (u.type === 'hp') { ctx.fillRect(u.x - 1.2, u.y - 5 + bob, 2.4, 8); ctx.fillRect(u.x - 4, u.y - 2.2 + bob, 8, 2.4); }
      else if (u.type === 'armor') { FX.poly(ctx, [u.x - 4, u.y - 5 + bob, u.x + 4, u.y - 5 + bob, u.x + 4, u.y - 1 + bob, u.x, u.y + 4 + bob, u.x - 4, u.y - 1 + bob]); ctx.fill(); }
      else for (let k = -1; k <= 1; k++) ctx.fillRect(u.x + k * 3 - 0.8, u.y - 4 + bob, 1.8, 7);
    }
    const p = st.player;
    for (const e of st.enemies) {
      if (e.dead || e.x + e.w < left || e.x > right) continue;
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      if (e.type === 'turret') turret(e, p, t, blink);
      else {
        const heavy = e.type === 'heavy', aim = Math.atan2(p.y + p.h / 2 - (e.y + e.h * 0.38), p.x + p.w / 2 - (e.x + e.w / 2));
        soldier(e.x, e.y, e.w, e.h, { run: Math.min(1, Math.abs(e.vx) / 30), phase: t * 12 + e.x * 0.1, calm: v.calm, blink, face: e.dir, aim: Math.abs(aim) < 1.2 || Math.abs(aim) > 1.9 ? aim : (e.dir > 0 ? 0 : Math.PI),
          body: heavy ? ['#8d6e63', '#4e342e'] : ['#c0ca33', '#6b7a1f'], pants: heavy ? '#3e2723' : '#556b2f', skin: '#d7a77a', hat: heavy ? '#3e2723' : '#827717', visor: heavy ? '#ff5252' : null, gun: heavy ? 16 : 11 });
      }
      FX.bar(ctx, e.x - 3, e.y - 9, e.w + 6, 4, Math.max(0, e.hp / e.maxHp), e.hp / e.maxHp > 0.35 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#c62828']);
    }
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      const cx = p.x + p.w / 2, cy = p.y + p.h * 0.38, aim = Math.atan2(p.aimY - cy, p.aimX - cx);
      if (!blink) soldier(p.x, p.y, p.w, p.h, { run: p.onGround ? Math.min(1, Math.abs(p.vx) / 80) : 0.3, phase: p.x * 0.18, calm: v.calm, face: p.face, aim,
        body: ['#42a5f5', '#0d47a1'], pants: '#263238', skin: '#ffcc80', hat: '#1b2b44', visor: '#ffd54f', gun: p.weapon === 'chaingun' ? 18 : p.weapon === 'shotgun' ? 15 : 10 });
      if (look.flash > 0) { FX.glow(ctx, cx + Math.cos(aim) * 20, cy + Math.sin(aim) * 20, 14, '#ffe082', 0.9); look.flash -= v.dt; }
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; FX.disc(ctx, p.aimX, p.aimY, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.aimX - 10, p.aimY); ctx.lineTo(p.aimX - 3, p.aimY); ctx.moveTo(p.aimX + 3, p.aimY); ctx.lineTo(p.aimX + 10, p.aimY);
      ctx.moveTo(p.aimX, p.aimY - 10); ctx.lineTo(p.aimX, p.aimY - 3); ctx.moveTo(p.aimX, p.aimY + 3); ctx.lineTo(p.aimX, p.aimY + 10); ctx.stroke();
    }
    for (const b of st.bullets) {
      ctx.strokeStyle = b.friendly ? 'rgba(255,224,130,.35)' : 'rgba(255,82,82,.35)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke();
      ctx.strokeStyle = b.friendly ? '#fff8e1' : '#ff8a80'; ctx.lineWidth = 2; ctx.stroke();
    }
    for (const pt of st.parts) { ctx.globalAlpha = Math.max(0, Math.min(1, pt.t * 2)); ctx.fillStyle = pt.color; FX.disc(ctx, pt.x, pt.y, 1.8); ctx.fill(); }
    ctx.globalAlpha = 1;
    FX.particles(ctx);
    ctx.restore();
    const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (look.hurt > 0) { ctx.fillStyle = `rgba(220,30,20,${look.hurt})`; ctx.fillRect(0, 0, W, H); look.hurt = Math.max(0, look.hurt - v.dt); }
    hud(s, th);
    if (s.msg && s.msgT > 0 && s.msgT < 900) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      ctx.font = `900 13px ${FONT}`; const tw = ctx.measureText(s.msg).width + 30;
      FX.box(ctx, W / 2 - tw / 2, H - 38, tw, 26, 13); FX.ink(ctx, 'rgba(8,10,16,.85)', 1.5, th.accent);
      FX.text(ctx, s.msg, W / 2, H - 24.5, { size: 13, weight: 900, font: FONT, color: '#ffd54f' });
      ctx.globalAlpha = 1;
    }
  }

  function hud(s, th) {
    const st = s.s, p = st.player, L = D.LEVELS[s.level], gun = D.PLAYER.weapons[p.weapon];
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, 32, ['rgba(12,16,24,.95)', 'rgba(8,10,16,.85)']); ctx.fillRect(0, 0, W, 32);
    ctx.fillStyle = th.accent; ctx.globalAlpha = 0.6; ctx.fillRect(0, 32, W, 1.5); ctx.globalAlpha = 1;
    FX.text(ctx, `EPISODE ${s.level + 1}/${D.LEVELS.length}`, 10, 10, { size: 9, weight: 900, font: FONT, align: 'left', color: th.accent });
    FX.text(ctx, L.name.replace(/^LEVEL [^—]*— /, ''), 10, 23, { size: 12, weight: 900, font: FONT, align: 'left', color: '#eceff1', fit: 180 });
    // progress to the exit
    const prog = Math.max(0, Math.min(1, (p.x - L.spawn.x) / (L.exit.x - L.spawn.x)));
    FX.bar(ctx, 200, 12, 130, 8, prog, ['#b9f6ca', '#00c853']);
    FX.text(ctx, 'EXIT', 336, 16.5, { size: 9, weight: 900, font: FONT, align: 'left', color: '#69f0ae' });
    FX.text(ctx, String(s.score).padStart(6, '0'), 412, 16.5, { size: 16, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 3 });
    FX.text(ctx, 'HP', W - 178, 9, { size: 8, weight: 900, font: FONT, align: 'left', color: '#a5d6a7' });
    FX.text(ctx, 'AR', W - 178, 21, { size: 8, weight: 900, font: FONT, align: 'left', color: '#90caf9' });
    FX.bar(ctx, W - 164, 4, 74, 8, p.hp / D.PLAYER.maxHp, p.hp > 30 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#c62828']);
    FX.bar(ctx, W - 164, 16, 74, 8, p.armor / D.PLAYER.maxArmor, ['#bbdefb', '#1e88e5']);
    FX.text(ctx, gun.name, W - 10, 10, { size: 10, weight: 900, font: FONT, align: 'right', color: '#eceff1' });
    FX.text(ctx, p.weapon === 'pistol' ? '∞' : String(p.ammo[p.weapon]), W - 10, 23, { size: 12, weight: 900, font: FONT, align: 'right', color: '#ffe082' });
  }

  /** Win and lose panel over the last frame. */
  function overlay(title, sub, color) {
    ctx.fillStyle = 'rgba(4,6,10,.5)'; ctx.fillRect(0, 0, W, H);
    FX.box(ctx, 160, 130, 320, 150, 16); FX.ink(ctx, 'rgba(10,14,22,.92)', 2, color);
    FX.text(ctx, title, W / 2, 178, { size: 30, weight: 900, font: FONT, color, line: INK, width: 5 });
    FX.text(ctx, sub, W / 2, 216, { size: 15, weight: 700, font: FONT, color: '#eceff1' });
    ctx.globalAlpha = FX.view.calm ? 1 : 0.65 + Math.sin(FX.view.t * 3) * 0.35;
    FX.text(ctx, 'Press Enter', W / 2, 252, { size: 14, weight: 900, font: FONT, color: '#ffd54f' });
    ctx.globalAlpha = 1;
  }

  function title() {
    const v = begin(), t = v.t;
    backdrop('jungle', t * 40, t);
    ctx.fillStyle = FX.fade(ctx, 0, 340, 0, H, THEMES.jungle.ground); ctx.fillRect(0, 340, W, 60);
    ctx.fillStyle = THEMES.jungle.top; ctx.fillRect(0, 340, W, 4);
    ctx.fillStyle = 'rgba(4,10,6,.45)'; ctx.fillRect(0, 0, W, H);
    // the glowing door on the right, a runner heading for it
    const door = { x: 520, y: 250, w: 46, h: 90 };
    exitDoor({ exit: door, theme: 'jungle' }, t);
    soldier(440, 316, 16, 24, { run: 1, phase: t * 12, calm: v.calm, face: 1, aim: -0.15, body: ['#42a5f5', '#0d47a1'], pants: '#263238', skin: '#ffcc80', hat: '#1b2b44', visor: '#ffd54f', gun: 12 });
    FX.text(ctx, 'EXIT DOOR', 250, 92, { size: 52, weight: 900, font: FONT, color: '#a5d6a7', line: INK, width: 7 });
    FX.text(ctx, 'GUNNER', 250, 146, { size: 44, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 6 });
    FX.text(ctx, 'Three episodes · fight your way to the exit', 250, 182, { size: 13, weight: 700, font: FONT, color: '#e0f2f1', line: INK, width: 3 });
    FX.box(ctx, 40, 204, 420, 104, 12); FX.ink(ctx, 'rgba(6,14,10,.86)', 1.5, 'rgba(165,214,167,.5)');
    ['A / D or ← / → move · Space / W / ↑ jump', 'Mouse aim · click or J fire', 'Q weapon: pistol / shotgun / chaingun', 'Reach the EXIT door in each episode']
      .forEach((l, i) => FX.text(ctx, l, 250, 224 + i * 22, { size: 12.5, font: FONT, color: '#eceff1' }));
    ctx.globalAlpha = v.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
    FX.text(ctx, 'Press Enter to start', 250, 370, { size: 18, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 4 });
    ctx.globalAlpha = 1;
  }

  return { init, draw, title, overlay };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
