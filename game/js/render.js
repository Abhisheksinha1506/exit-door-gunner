'use strict';
// Exit Door Gunner — canvas renderer. Side-scrolling run-and-gun:
// themed parallax backdrops (jungle / fortress / HQ), textured
// ground and beveled platforms, hero soldier, walker/heavy/turret
// enemies, glowing exit door, tracers, particles, instrument HUD.
const RENDER = (() => {
  const D = DATA, V = D.VIEW;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let ctx;
  function init(cv) { ctx = cv.getContext('2d'); }

  const THEMES = {
    jungle:   { sky1: '#0b2a16', sky2: '#1c5c30', far: '#0f3a1e', mid: '#1e6b34', ground: '#2d4a22', groundTop: '#4a7c3a', accent: '#66bb6a', farKind: 'jungle' },
    fortress: { sky1: '#141428', sky2: '#2c2c52', far: '#20203c', mid: '#3c3c66', ground: '#2f3a44', groundTop: '#546e7a', accent: '#90a4ae', farKind: 'fortress' },
    hq:       { sky1: '#170b26', sky2: '#33155c', far: '#241040', mid: '#462070', ground: '#33224a', groundTop: '#6a4a8c', accent: '#ce93d8', farKind: 'hq' },
  };

  function bg(theme, cam, t) {
    const th = THEMES[theme] || THEMES.jungle;
    const g = ctx.createLinearGradient(0, 0, 0, V.h);
    g.addColorStop(0, th.sky1); g.addColorStop(0.6, th.sky2); g.addColorStop(1, th.ground);
    ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
    // stars for night themes
    if (theme !== 'jungle') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 40; i++) {
        const sx = (i * 137) % V.w, sy = (i * 71) % 180;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
        ctx.globalAlpha = tw * 0.7;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;
    }
    // far layer
    ctx.fillStyle = th.far;
    for (let i = 0; i < 12; i++) {
      const x = ((i * 260 - cam * 0.3) % (V.w + 200) + V.w + 200) % (V.w + 200) - 100;
      const h = 120 + ((i * 53) % 80);
      if (th.farKind === 'jungle') {
        // tree canopies
        ctx.beginPath(); ctx.arc(x + 45, V.h - 170 - h * 0.4, 55, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 90, V.h - 150 - h * 0.2, 40, 0, 7); ctx.fill();
        ctx.fillRect(x + 38, V.h - 170, 14, h + 170);
      } else if (th.farKind === 'fortress') {
        // towers with battlements
        ctx.fillRect(x, V.h - 170 - h, 90, h + 170);
        for (let b = 0; b < 4; b++) ctx.fillRect(x + b * 24, V.h - 186 - h, 14, 16);
      } else {
        // neon spires
        ctx.fillRect(x, V.h - 170 - h, 90, h + 170);
        ctx.fillStyle = th.accent; ctx.globalAlpha = 0.35;
        ctx.fillRect(x + 30, V.h - 160 - h, 8, h);
        ctx.globalAlpha = 1; ctx.fillStyle = th.far;
      }
    }
    // mid layer
    ctx.fillStyle = th.mid;
    for (let i = 0; i < 14; i++) {
      const x = ((i * 180 - cam * 0.6) % (V.w + 160) + V.w + 160) % (V.w + 160) - 80;
      const h = 60 + ((i * 37) % 60);
      if (th.farKind === 'jungle') {
        ctx.beginPath(); ctx.arc(x + 30, V.h - 120 - h * 0.5, 34, 0, 7); ctx.fill();
        ctx.fillRect(x + 26, V.h - 120, 8, h + 120);
      } else {
        ctx.fillRect(x, V.h - 120 - h, 60, h + 120);
        if (th.farKind === 'hq') { ctx.fillStyle = th.accent; ctx.globalAlpha = 0.3; ctx.fillRect(x + 20, V.h - 110 - h, 4, h); ctx.globalAlpha = 1; ctx.fillStyle = th.mid; }
      }
    }
    // ground strip texture
    ctx.fillStyle = th.groundTop; ctx.fillRect(0, 352, V.w, 8);
    ctx.fillStyle = th.ground; ctx.fillRect(0, 360, V.w, V.h - 360);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < 20; i++) {
      const gx = ((i * 97 - cam * 0.9) % (V.w + 40) + V.w + 40) % (V.w + 40) - 20;
      ctx.fillRect(gx, 380 + (i % 3) * 6, 18 + (i % 4) * 6, 3);
    }
  }

  function draw(s, dt) {
    const st = s.s; if (!st) return;
    st_time = st.time;
    const L = D.LEVELS[s.level];
    const th = THEMES[L.theme] || THEMES.jungle;
    bg(L.theme, st.cam, st.time);
    const shx = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    const shy = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    ctx.save(); ctx.translate(-st.cam + shx, shy);

    // solids — platforms with themed material
    for (const r of st.solids) {
      const isGround = r[3] >= 30;
      ctx.fillStyle = isGround ? th.ground : (L.theme === 'jungle' ? '#6d4c41' : L.theme === 'fortress' ? '#546e7a' : '#4a2a6c');
      rr(ctx, r[0], r[1], r[2], r[3], 4); ctx.fill();
      const gg = ctx.createLinearGradient(0, r[1], 0, r[1] + Math.min(r[3], 20));
      gg.addColorStop(0, 'rgba(255,255,255,0.22)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg; rr(ctx, r[0], r[1], r[2], Math.min(r[3], 20), 4); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(r[0], r[1] + r[3] - 3, r[2], 3);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
      rr(ctx, r[0], r[1], r[2], r[3], 4); ctx.stroke();
      // rivets on platforms
      if (!isGround && r[2] > 40) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.arc(r[0] + 6, r[1] + 6, 1.6, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(r[0] + r[2] - 6, r[1] + 6, 1.6, 0, 7); ctx.fill();
      }
    }

    // exit door — glowing doorway
    const ex = L.exit;
    FX.glow(ctx, ex.x + ex.w / 2, ex.y + ex.h / 2, 60, '#ffd54f', 0.4 + Math.sin(st.time * 4) * 0.1);
    ctx.fillStyle = '#3e2723';
    rr(ctx, ex.x - 6, ex.y - 8, ex.w + 12, ex.h + 12, 6); ctx.fill();
    const dg = ctx.createLinearGradient(0, ex.y, 0, ex.y + ex.h);
    dg.addColorStop(0, '#fff9c4'); dg.addColorStop(0.5, '#ffd54f'); dg.addColorStop(1, '#ff8f00');
    ctx.fillStyle = dg; rr(ctx, ex.x, ex.y, ex.w, ex.h, 4); ctx.fill();
    // door shimmer
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(ex.x + 4, ex.y + ex.h);
    ctx.quadraticCurveTo(ex.x + ex.w / 2 + Math.sin(st.time * 3) * 6, ex.y + ex.h / 2, ex.x + 4, ex.y);
    ctx.lineTo(ex.x + ex.w * 0.4, ex.y); ctx.lineTo(ex.x + ex.w * 0.4, ex.y + ex.h); ctx.closePath(); ctx.fill();
    txt(ctx, 'EXIT', ex.x + ex.w / 2, ex.y - 16, 11, '#ffd54f', 'center', true);

    // pickups
    for (const u of st.pickups) {
      if (u.taken) continue;
      const bob = Math.sin(st.time * 4 + u.x) * 2;
      const uy = u.y + bob;
      ctx.save(); ctx.translate(u.x, uy);
      if (u.type === 'hp') {
        FX.glow(ctx, 0, 0, 14, '#66bb6a', 0.5);
        ctx.fillStyle = '#66bb6a'; rr(ctx, -8, -8, 16, 16, 4); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-2, -5, 4, 10); ctx.fillRect(-5, -2, 10, 4);
      } else if (u.type === 'armor') {
        FX.glow(ctx, 0, 0, 14, '#42a5f5', 0.5);
        ctx.fillStyle = '#42a5f5';
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, -5); ctx.lineTo(7, 2); ctx.quadraticCurveTo(7, 7, 0, 9); ctx.quadraticCurveTo(-7, 7, -7, 2); ctx.lineTo(-7, -5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillText('A', 0, 3);
      } else {
        FX.glow(ctx, 0, 0, 14, '#ffd54f', 0.5);
        ctx.fillStyle = '#ffd54f'; rr(ctx, -8, -6, 16, 12, 3); ctx.fill();
        ctx.fillStyle = '#333'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText('AMMO', 0, 1);
      }
      ctx.restore();
    }

    // enemies
    for (const e of st.enemies) {
      if (e.dead) continue;
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      if (e.type === 'turret') drawTurret(e, st, blink);
      else drawSoldier(ctx, e, blink, e.type === 'heavy');
      // hp bar
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - 2, e.y - 8, e.w + 4, 3);
        ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#66bb6a' : '#ef5350';
        ctx.fillRect(e.x - 2, e.y - 8, (e.w + 4) * Math.max(0, e.hp / e.maxHp), 3);
      }
    }

    // player — hero soldier
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      const a = Math.atan2(p.aimY - cy, p.aimX - cx);
      ctx.save(); ctx.translate(cx, p.y + p.h);
      // legs
      ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const step = p.onGround ? Math.sin(st.time * 14) * 2 : 0;
      ctx.beginPath(); ctx.moveTo(-3, -10); ctx.lineTo(-4 + step, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -10); ctx.lineTo(4 - step, 0); ctx.stroke();
      // torso (armor)
      const tg = ctx.createLinearGradient(0, -22, 0, -8);
      tg.addColorStop(0, blink ? '#fff' : '#5c9ce6'); tg.addColorStop(1, blink ? '#ccc' : '#1e5aa8');
      ctx.fillStyle = tg; rr(ctx, -6, -22, 12, 14, 4); ctx.fill();
      ctx.strokeStyle = '#0d3a70'; ctx.lineWidth = 1.2; rr(ctx, -6, -22, 12, 14, 4); ctx.stroke();
      // belt
      ctx.fillStyle = '#263238'; ctx.fillRect(-6, -11, 12, 3);
      // head + visor
      ctx.fillStyle = blink ? '#fff' : '#ffcc9e'; ctx.beginPath(); ctx.arc(0, -26, 5.5, 0, 7); ctx.fill();
      ctx.fillStyle = blink ? '#fff' : '#1565c0'; ctx.beginPath(); ctx.arc(0, -27.5, 5.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#0d3a70'; ctx.fillRect(p.face > 0 ? 0 : -6, -29, 6, 3);
      // gun arm toward aim
      ctx.save(); ctx.rotate(a + Math.PI / 2);
      ctx.strokeStyle = '#78909c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -34); ctx.stroke();
      ctx.fillStyle = '#37474f'; ctx.fillRect(-2, -38, 4, 10);
      ctx.restore();
      ctx.restore();
      // aim reticle line
      ctx.strokeStyle = 'rgba(255,213,79,0.28)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
      ctx.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); ctx.stroke(); ctx.setLineDash([]);
      if (p.hurtT > 0) { ctx.fillStyle = `rgba(255,60,40,${p.hurtT})`; ctx.fillRect(p.x - 2, p.y - 2, p.w + 4, p.h + 4); }
    }

    // bullets — tracers
    for (const b of st.bullets) {
      ctx.strokeStyle = b.friendly ? '#ffd54f' : '#ff5252';
      ctx.lineWidth = b.friendly ? 2.5 : 2;
      ctx.shadowColor = b.friendly ? '#ffd54f' : '#ff5252'; ctx.shadowBlur = 4;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.stroke();
      ctx.shadowBlur = 0;
      if (b.friendly) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 1.5, 0, 7); ctx.fill(); }
    }
    // particles
    for (const pt of st.parts) {
      ctx.globalAlpha = Math.max(0, pt.t * 2); ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 2, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.restore();
    hud(s);
    if (s.msg && s.msgT > 0) {
      FX.panel(ctx, V.w / 2 - 220, V.h - 36, 440, 26, { radius: 8, fill: 'rgba(8,10,16,0.85)', border: '#ffd54f' });
      txt(ctx, s.msg, V.w / 2, V.h - 23, 12, '#ffd54f', 'center', true);
    }
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function txt(ctx, str, x, y, size, color, align, bold) {
    ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px monospace`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawSoldier(ctx, e, blink, heavy) {
    const sc = heavy ? 1.3 : 1;
    ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h); ctx.scale(e.dir, 1);
    const col = blink ? '#fff' : e.color;
    // legs
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 3 * sc; ctx.lineCap = 'round';
    const step = Math.sin(st_time * 10) * 2;
    ctx.beginPath(); ctx.moveTo(-2 * sc, -8 * sc); ctx.lineTo(-3 * sc + step, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2 * sc, -8 * sc); ctx.lineTo(3 * sc - step, 0); ctx.stroke();
    // torso
    ctx.fillStyle = col;
    rr(ctx, -5 * sc, -18 * sc, 10 * sc, 11 * sc, 3 * sc); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; rr(ctx, -5 * sc, -18 * sc, 10 * sc, 11 * sc, 3 * sc); ctx.stroke();
    // shoulder pads for heavy
    if (heavy) { ctx.fillStyle = '#3e2723'; ctx.fillRect(-8 * sc, -19 * sc, 4 * sc, 4 * sc); ctx.fillRect(4 * sc, -19 * sc, 4 * sc, 4 * sc); }
    // head
    ctx.fillStyle = blink ? '#fff' : '#d7a877'; ctx.beginPath(); ctx.arc(0, -21 * sc, 4.5 * sc, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -22 * sc, 4.5 * sc, Math.PI, 0); ctx.fill();
    // eye
    ctx.fillStyle = '#ff1744'; ctx.beginPath(); ctx.arc(2 * sc, -21 * sc, 1.4 * sc, 0, 7); ctx.fill();
    ctx.restore();
  }
  let st_time = 0;
  function drawTurret(e, st, blink) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    // base
    ctx.fillStyle = blink ? '#fff' : '#546e7a';
    ctx.beginPath(); ctx.arc(cx, cy, e.w * 0.7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#37474f'; ctx.beginPath(); ctx.arc(cx, cy, e.w * 0.4, 0, 7); ctx.fill();
    // barrel aims at player
    const p = st.player;
    const a = Math.atan2(p.y + p.h / 2 - cy, p.x + p.w / 2 - cx);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillStyle = blink ? '#fff' : '#78909c';
    ctx.fillRect(0, -2.5, e.w * 0.9, 5);
    ctx.fillStyle = '#455a64'; ctx.fillRect(e.w * 0.5, -3.5, 5, 7);
    ctx.restore();
    // eye light
    const blinkOn = Math.floor(st.time * 3) % 2 === 0;
    ctx.fillStyle = blinkOn ? '#ff5252' : '#7f1d1d';
    ctx.beginPath(); ctx.arc(cx, cy - e.h * 0.45, 2.5, 0, 7); ctx.fill();
  }

  function hud(s) {
    const st = s.s, p = st.player;
    ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(0, 0, V.w, 28);
    const L = D.LEVELS[s.level];
    txt(ctx, `EP ${s.level + 1}/3  ${L.name}`, 8, 13, 11, THEMES[L.theme].accent, 'left', true);
    txt(ctx, `SCORE ${s.score}`, 8, 25, 11, '#fff', 'left', true);
    txt(ctx, `${D.PLAYER.weapons[p.weapon].name} ${p.weapon === 'pistol' ? '∞' : p.ammo[p.weapon]}`, V.w / 2, 17, 11, '#ffd54f', 'center', true);
    // hp/armor bars
    const bw = 76;
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(ctx, V.w - 168, 3, bw, 7, 3); ctx.fill();
    ctx.fillStyle = '#66bb6a'; rr(ctx, V.w - 168, 3, Math.max(7, bw * (p.hp / D.PLAYER.maxHp)), 7, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(ctx, V.w - 168, 13, bw, 7, 3); ctx.fill();
    ctx.fillStyle = '#42a5f5'; rr(ctx, V.w - 168, 13, Math.max(7, bw * (p.armor / D.PLAYER.maxArmor)), 7, 3); ctx.fill();
    txt(ctx, 'HP', V.w - 174, 7, 8, '#78909c', 'right'); txt(ctx, 'AR', V.w - 174, 17, 8, '#78909c', 'right');
  }
  return { init, draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
