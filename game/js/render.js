'use strict';
const RENDER = (() => {
  const D = DATA, V = D.VIEW;
  let ctx;
  function init(cv) { ctx = cv.getContext('2d'); }

  const THEMES = {
    jungle:   { sky1: '#0d2818', sky2: '#1b4d2e', far: '#123a20', mid: '#1e5c2e', ground: '#3e2723', accent: '#66bb6a' },
    fortress: { sky1: '#1a1a2e', sky2: '#2d2d4a', far: '#23233d', mid: '#3a3a5c', ground: '#37474f', accent: '#90a4ae' },
    hq:       { sky1: '#12081f', sky2: '#2a1040', far: '#1e0f33', mid: '#3d2060', ground: '#4a148c', accent: '#ce93d8' },
  };
  function bg(theme, cam, t) {
    const th = THEMES[theme] || THEMES.jungle;
    const g = ctx.createLinearGradient(0, 0, 0, V.h);
    g.addColorStop(0, th.sky1); g.addColorStop(0.7, th.sky2); g.addColorStop(1, th.ground);
    ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
    // parallax silhouettes
    ctx.fillStyle = th.far;
    for (let i = 0; i < 12; i++) {
      const x = ((i * 260 - cam * 0.3) % (V.w + 200) + V.w + 200) % (V.w + 200) - 100;
      const h = 120 + ((i * 53) % 80);
      ctx.fillRect(x, V.h - 160 - h, 90, h + 160);
    }
    ctx.fillStyle = th.mid;
    for (let i = 0; i < 14; i++) {
      const x = ((i * 180 - cam * 0.6) % (V.w + 160) + V.w + 160) % (V.w + 160) - 80;
      const h = 60 + ((i * 37) % 60);
      ctx.fillRect(x, V.h - 120 - h, 60, h + 120);
    }
  }

  function draw(s, dt) {
    const st = s.s; if (!st) return;
    const L = D.LEVELS[s.level];
    bg(L.theme, st.cam, st.time);
    const shx = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    const shy = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    ctx.save(); ctx.translate(-st.cam + shx, shy);
    // solids
    for (const r of st.solids) {
      ctx.fillStyle = L.theme === 'jungle' ? '#4e342e' : L.theme === 'fortress' ? '#455a64' : '#4a148c';
      ctx.fillRect(r[0], r[1], r[2], r[3]);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(r[0], r[1], r[2], 3);
    }
    // exit door
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(L.exit.x, L.exit.y, L.exit.w, L.exit.h);
    ctx.fillStyle = '#000'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
    ctx.fillText('EXIT', L.exit.x + L.exit.w / 2, L.exit.y - 4);
    // pickups
    for (const u of st.pickups) {
      if (u.taken) continue;
      const bob = Math.sin(st.time * 4 + u.x) * 2;
      ctx.fillStyle = u.type === 'hp' ? '#66bb6a' : u.type === 'armor' ? '#42a5f5' : '#ffd54f';
      ctx.beginPath(); ctx.arc(u.x, u.y + bob, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(u.type === 'hp' ? '+' : u.type === 'armor' ? 'A' : 'A', u.x, u.y + bob + 3);
    }
    // enemies
    for (const e of st.enemies) {
      if (e.dead) continue;
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      ctx.fillStyle = blink ? '#fff' : e.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
      if (e.type === 'turret') {
        ctx.fillRect(e.x, e.y, e.w, e.h);
        ctx.strokeRect(e.x, e.y, e.w, e.h);
        ctx.fillStyle = '#263238'; ctx.fillRect(e.x + 4, e.y - 6, e.w - 8, 6); // barrel
      } else {
        // humanoid blob
        ctx.fillRect(e.x + 2, e.y, e.w - 4, e.h);
        ctx.fillRect(e.x, e.y + 4, e.w, e.h - 8);
        ctx.strokeRect(e.x, e.y, e.w, e.h);
        ctx.fillStyle = '#263238'; ctx.fillRect(e.x + (e.dir > 0 ? e.w - 6 : 2), e.y + 3, 4, 3); // eye
      }
      // hp bar
      ctx.fillStyle = '#000'; ctx.fillRect(e.x - 2, e.y - 6, e.w + 4, 3);
      ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#66bb6a' : '#ef5350';
      ctx.fillRect(e.x - 2, e.y - 6, (e.w + 4) * Math.max(0, e.hp / e.maxHp), 3);
    }
    // player
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      ctx.fillStyle = blink ? '#fff' : '#42a5f5';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#0d47a1'; ctx.lineWidth = 1.5; ctx.strokeRect(p.x, p.y, p.w, p.h);
      // head + shades
      ctx.fillStyle = '#0d47a1'; ctx.fillRect(p.x + (p.face > 0 ? p.w - 8 : 2), p.y + 2, 6, 4);
      // gun toward aim
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      const a = Math.atan2(p.aimY - cy, p.aimX - cx);
      ctx.strokeStyle = '#78909c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); ctx.stroke();
      // aim line
      ctx.strokeStyle = 'rgba(255,213,79,0.3)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      ctx.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); ctx.stroke(); ctx.setLineDash([]);
    }
    // bullets
    for (const b of st.bullets) {
      ctx.strokeStyle = b.friendly ? '#ffd54f' : '#ff5252'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.stroke();
    }
    // particles
    for (const pt of st.parts) {
      ctx.globalAlpha = Math.max(0, pt.t * 2); ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1; ctx.restore();
    hud(s);
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, V.h - 34, V.w, 24);
      ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, V.w / 2, V.h - 17);
    }
  }
  function hud(s) {
    const st = s.s, p = st.player;
    ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(0, 0, V.w, 28);
    const L = D.LEVELS[s.level];
    ctx.fillStyle = '#42a5f5'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`EP ${s.level + 1}/3  ${L.name}`, 8, 12);
    ctx.fillText(`SCORE ${s.score}`, 8, 25);
    ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'center';
    ctx.fillText(`${D.PLAYER.weapons[p.weapon].name} ${p.weapon === 'pistol' ? '∞' : p.ammo[p.weapon]}`, V.w / 2, 18);
    // hp/armor
    ctx.fillStyle = '#263238'; ctx.fillRect(V.w - 170, 4, 80, 7); ctx.fillRect(V.w - 170, 14, 80, 7);
    ctx.fillStyle = '#66bb6a'; ctx.fillRect(V.w - 170, 4, 80 * (p.hp / D.PLAYER.maxHp), 7);
    ctx.fillStyle = '#42a5f5'; ctx.fillRect(V.w - 170, 14, 80 * (p.armor / D.PLAYER.maxArmor), 7);
    ctx.fillStyle = '#78909c'; ctx.font = '8px monospace'; ctx.textAlign = 'right';
    ctx.fillText('HP', V.w - 176, 11); ctx.fillText('AR', V.w - 176, 21);
  }
  return { init, draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
