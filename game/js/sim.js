'use strict';
const SIM = (() => {
  const D = DATA, V = D.VIEW;
  const rand = (a, b) => a + Math.random() * (b - a);

  function create() { return { phase: 'title', score: 0, level: 0, msg: '', msgT: 0 }; }
  function toast(s, m) { s.msg = m; s.msgT = 2; }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.s.parts.push({ x, y, vx: rand(-90, 90), vy: rand(-140, 20), t: rand(0.3, 0.6), color });
  }
  function loadLevel(s, idx) {
    const L = D.LEVELS[idx];
    s.level = idx;
    const st = {
      time: 0, score: s.score, kills: 0,
      cam: 0, shake: 0,
      player: { x: L.spawn.x, y: L.spawn.y, w: D.PLAYER.w, h: D.PLAYER.h,
        vx: 0, vy: 0, onGround: false, face: 1, hp: D.PLAYER.maxHp, armor: D.PLAYER.maxArmor,
        weapon: s.weapon || 'pistol',
        ammo: { pistol: Infinity, shotgun: 40, chaingun: 160 },
        fireCd: 0, hurtT: 0, dead: false, iframes: 0 },
      enemies: L.enemies.map(e => ({ ...e, ...D.ENEMIES[e.type], hp: D.ENEMIES[e.type].hp,
        maxHp: D.ENEMIES[e.type].hp, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1,
        fireCd: rand(0.8, 2), hitT: 0, onGround: false })),
      bullets: [], parts: [], pickups: L.pickups.map(p => ({ ...p, taken: false })),
      solids: L.solids, levelW: L.width, levelH: 400,
    };
    s.s = st;
    s.phase = 'play';
    toast(s, L.name);
    s.msgT = 3;
  }
  function start(s) { s.weapon = 'pistol'; loadLevel(s, 0); }

  function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function solidAt(st, x, y, w, h) {
    for (const r of st.solids) {
      if (x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]) return r;
    }
    return null;
  }
  // move entity with AABB collision vs solids; returns landed flag
  function moveBody(st, e, dt) {
    e.onGround = false;
    // X axis
    let nx = e.x + e.vx * dt;
    const hitX = solidAt(st, nx, e.y, e.w, e.h);
    if (hitX) {
      if (e.vx > 0) nx = hitX[0] - e.w; else if (e.vx < 0) nx = hitX[0] + hitX[2];
      e.vx = 0;
    }
    e.x = Math.max(0, Math.min(st.levelW - e.w, nx));
    // Y axis
    let ny = e.y + e.vy * dt;
    const hitY = solidAt(st, e.x, ny, e.w, e.h);
    if (hitY) {
      if (e.vy > 0) { ny = hitY[1] - e.h; e.onGround = true; }
      else if (e.vy < 0) ny = hitY[1] + hitY[3];
      e.vy = 0;
    }
    e.y = ny;
  }

  function hurtPlayer(s, dmg) {
    const p = s.s.player;
    if (p.dead || p.iframes > 0) return;
    if (p.armor > 0) { const ab = Math.min(p.armor, dmg); p.armor -= ab; dmg -= ab; }
    p.hp -= dmg; p.hurtT = 0.25; p.iframes = 0.5;
    burst(s, p.x + p.w / 2, p.y + p.h / 2, '#ef5350', 8); s.s.shake = 4;
    if (p.hp <= 0) { p.hp = 0; p.dead = true; s.phase = 'lose'; toast(s, 'GAME OVER'); s.msgT = 999; }
  }
  function killEnemy(s, e) {
    e.hp = -9999; e.dead = true;
    s.s.score += e.score; s.score += e.score; s.s.kills++;
    burst(s, e.x + e.w / 2, e.y + e.h / 2, e.color, 18);
    s.s.shake = 5;
    toast(s, `+${e.score}`);
    if (Math.random() < 0.3) {
      const types = ['hp', 'ammo', 'armor'];
      s.s.pickups.push({ type: types[Math.floor(Math.random() * 3)], x: e.x, y: e.y - 10, taken: false });
    }
  }

  function updatePlayer(s, inp, dt) {
    const st = s.s, p = st.player, P = D.PLAYER;
    if (p.dead) return;
    if (p.iframes > 0) p.iframes -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    const L = D.LEVELS[s.level];
    // horizontal
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    p.vx = mx * P.speed;
    if (mx) p.face = mx;
    // jump
    if (inp.jump && p.onGround) { p.vy = -P.jumpV; p.onGround = false; }
    p.vy = Math.min(p.vy + P.gravity * dt, 700);
    moveBody(st, p, dt);
    // fell out of world
    if (p.y > 420) { p.hp -= 20; p.hurtT = 0.3; p.iframes = 0.8; p.x = L.spawn.x; p.y = L.spawn.y; p.vx = 0; p.vy = 0; burst(s, p.x, p.y, '#ef5350', 10); if (p.hp <= 0) { p.hp = 0; p.dead = true; s.phase = 'lose'; toast(s, 'GAME OVER'); s.msgT = 999; } }
    // aim/fire — aimX/aimY are world coords
    p.aimX = inp.aimX ?? (p.x + p.w / 2 + p.face * 60);
    p.aimY = inp.aimY ?? (p.y + p.h / 2);
    if (inp.weaponKey) {
      const order = ['pistol', 'shotgun', 'chaingun'];
      p.weapon = order[(order.indexOf(p.weapon) + 1) % 3];
      s.weapon = p.weapon;
      toast(s, `WEAPON: ${D.PLAYER.weapons[p.weapon].name}`);
      inp.weaponKey = false;
    }
    if ((inp.fire || inp.mouseFire) && p.fireCd <= 0) {
      const w = D.PLAYER.weapons[p.weapon];
      const ammo = p.ammo[p.weapon];
      if (ammo <= 0) { toast(s, 'OUT OF AMMO'); p.weapon = 'pistol'; s.weapon = 'pistol'; return; }
      if (p.weapon !== 'pistol') p.ammo[p.weapon]--;
      p.fireCd = 1 / w.rate;
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      const a0 = Math.atan2(p.aimY - cy, p.aimX - cx);
      for (let k = 0; k < w.pellets; k++) {
        const a = a0 + (k - (w.pellets - 1) / 2) * w.spread * 0.5 + rand(-w.spread, w.spread);
        st.bullets.push({ x: cx + Math.cos(a) * 14, y: cy + Math.sin(a) * 14,
          vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, life: 1.4, dmg: w.dmg, friendly: true });
      }
    }
    // camera follows
    st.cam = Math.max(0, Math.min(st.levelW - V.w, p.x - V.w / 2));
  }

  function updateEnemies(s, dt) {
    const st = s.s, p = st.player;
    for (const e of st.enemies) {
      if (e.dead) continue;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.type === 'turret') {
        // stationary gun: aims at player, fires bursts
        e.fireCd -= dt;
        if (e.fireCd <= 0 && !p.dead && Math.abs(e.x - p.x) < 420) {
          e.fireCd = 1.6;
          const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
          const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
          const a = Math.atan2(pcy - cy, pcx - cx);
          for (let k = -1; k <= 1; k++) {
            const aa = a + k * 0.12;
            st.bullets.push({ x: cx, y: cy, vx: Math.cos(aa) * 300, vy: Math.sin(aa) * 300, life: 1.6, dmg: e.dmg, friendly: false });
          }
        }
      } else {
        // walker/heavy: patrol platform, chase player when near
        const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
        const adx = Math.abs(dx);
        if (adx < 220 && !p.dead) e.dir = dx > 0 ? 1 : -1;
        e.vx = e.dir * e.speed;
        e.vy = Math.min(e.vy + D.GRAV * dt, 700);
        moveBody(st, e, dt);
        // turn at ledges/walls
        if (e.onGround) {
          const aheadX = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
          const probeY = e.y + e.h + 4;
          if (!solidAt(st, aheadX, probeY, 2, 4)) e.dir *= -1;
        }
        // contact damage
        if (!p.dead && rectsOverlap(e, p)) hurtPlayer(s, e.dmg);
      }
    }
    st.enemies = st.enemies.filter(e => !e.dead && e.hp > 0);
  }

  function updateBullets(s, dt) {
    const st = s.s, p = st.player;
    for (let i = st.bullets.length - 1; i >= 0; i--) {
      const b = st.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < st.cam - 20 || b.x > st.cam + V.w + 20 || b.y < -20 || b.y > 420;
      if (!dead) {
        // bullet vs solids
        for (const r of st.solids) {
          if (b.x > r[0] && b.x < r[0] + r[2] && b.y > r[1] && b.y < r[1] + r[3]) {
            dead = true; burst(s, b.x, b.y, '#ffd54f', 3); break;
          }
        }
      }
      if (!dead && b.friendly) {
        for (const e of st.enemies) {
          if (Math.abs(b.x - (e.x + e.w / 2)) < e.w / 2 + 3 && Math.abs(b.y - (e.y + e.h / 2)) < e.h / 2 + 3) {
            e.hp -= b.dmg; e.hitT = 0.08;
            if (e.hp <= 0) killEnemy(s, e);
            dead = true; break;
          }
        }
      } else if (!dead && !b.friendly && !p.dead) {
        if (b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y < p.y + p.h) { hurtPlayer(s, b.dmg); dead = true; }
      }
      if (dead) st.bullets.splice(i, 1);
    }
  }

  function updatePickups(s, dt) {
    const st = s.s, p = st.player;
    for (const u of st.pickups) {
      if (u.taken) continue;
      if (!p.dead && u.x > p.x - 6 && u.x < p.x + p.w + 6 && u.y > p.y - 6 && u.y < p.y + p.h + 6) {
        u.taken = true;
        if (u.type === 'hp') { p.hp = Math.min(D.PLAYER.maxHp, p.hp + 30); toast(s, 'MEDKIT +30'); }
        if (u.type === 'armor') { p.armor = Math.min(D.PLAYER.maxArmor, p.armor + 25); toast(s, 'ARMOR +25'); }
        if (u.type === 'ammo') { p.ammo.shotgun += 15; p.ammo.chaingun += 60; toast(s, 'AMMO +'); }
        burst(s, u.x, u.y, '#ffd54f', 8);
      }
    }
  }

  function step(s, inp, dt) {
    dt = Math.min(dt, 0.05);
    const st = s.s; if (!st) return;
    if (s.phase === 'title') return;
    if (['win', 'lose'].includes(s.phase)) {
      for (const pt of st.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
      st.parts = st.parts.filter(p => p.t > 0);
      if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
      return;
    }
    st.time += dt;
    updatePlayer(s, inp, dt);
    if (s.phase === 'play') {
      updateEnemies(s, dt); updateBullets(s, dt); updatePickups(s, dt);
      // exit check
      const L = D.LEVELS[s.level];
      const p = st.player;
      if (p.x + p.w > L.exit.x && p.x < L.exit.x + L.exit.w && p.y + p.h > L.exit.y && p.y < L.exit.y + L.exit.h) {
        if (s.level + 1 < D.LEVELS.length) { loadLevel(s, s.level + 1); }
        else { s.phase = 'win'; toast(s, `IT'S DONE — SCORE ${s.score}`); s.msgT = 999; }
      }
    }
    for (const pt of st.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    st.parts = st.parts.filter(p => p.t > 0);
    if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 20);
  }
  return { create, start, step };
})();
if (typeof module !== 'undefined') module.exports = SIM;
