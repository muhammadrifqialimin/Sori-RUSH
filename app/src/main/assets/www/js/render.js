const FONT = "'Press Start 2P','PS2P',monospace";
const cv = document.getElementById('c');
let ctx = cv.getContext('2d');
let W = 0,
  H = 0,
  DPR = 1;
function resize() {
  const q = (typeof profile !== 'undefined' && profile.quality) || 'high';
  DPR = Math.min(
    window.devicePixelRatio || 1,
    q === 'ultra' ? 2.25 : q === 'high' ? 2 : q === 'mid' ? 1.5 : 1.3
  );
  window.__blurK = q === 'ultra' || q === 'high' ? 1 : q === 'mid' ? 0.6 : 0.3;
  document.body && document.body.classList.toggle('ultra', q === 'ultra');
  const r = cv.getBoundingClientRect();
  W = r.width;
  H = r.height;
  cv.width = W * DPR;
  cv.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);
(function () {
  const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
  if (!d || !d.set) return;
  Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', {
    configurable: true,
    get() {
      return d.get.call(this);
    },
    set(v) {
      d.set.call(this, v * (window.__blurK == null ? 1 : window.__blurK));
    },
  });
})();
resize();
const GLOW_SPR = new Map();
function glowSpr(c, kind) {
  const key = c + '|' + kind;
  let s = GLOW_SPR.get(key);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = s.height = 64;
  const x = s.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (kind === 'flame') {
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(0.5, c);
    g.addColorStop(1, hexA(c, 0));
  } else {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.14, c);
    g.addColorStop(0.3, hexA(c, 0.55));
    g.addColorStop(1, hexA(c, 0));
  }
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  if (GLOW_SPR.size > 80) GLOW_SPR.clear();
  GLOW_SPR.set(key, s);
  return s;
}
let previewThemeId = null,
  gameThemeId = null;
function curTheme() {
  const id = previewThemeId || gameThemeId || profile.theme;
  return THEMES.find((t) => t.id === id) || THEMES[0];
}
function applyThemeCss() {
  const th = curTheme(),
    r = document.documentElement.style;
  document.documentElement.dataset.theme = th.three ? th.id : '';
  r.setProperty('--accent', th.accent);
  r.setProperty('--accent2', th.accent2);
  r.setProperty('--panel', th.panel);
  r.setProperty('--edge', th.edge);
  th.lanes.forEach((c, i) => r.setProperty('--l' + i, c));
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = th.bg[0];
}
const laneColor = (l) => curTheme().lanes[l];
const safeTop = () => window.__insetTop || 0;
let legTop = 0;
function geo() {
  const hitY = H * 0.84,
    topY = Math.max(H * 0.08 + safeTop() * 0.5, Math.min(H * 0.42, legTop));
  const bw = Math.min(W * 0.94, 470),
    tw = bw * 0.3;
  return {
    hitY,
    topY,
    bw,
    tw,
    hor: H * 0.25,
  };
}
function geoMenu() {
  const hitY = H * 0.9,
    topY = H * 0.42;
  const bw = Math.min(W * 1.1, 520),
    tw = bw * 0.22;
  return {
    hitY,
    topY,
    bw,
    tw,
    hor: H * 0.42,
  };
}
let lensK = 0,
  bendNow = 0;
function proj(lane, z, g) {
  const zp = z < 0 ? z : 1 - Math.pow(1 - Math.min(z, 1), 1.35);
  const w = g.bw + (g.tw - g.bw) * Math.max(0, Math.min(1, zp));
  let x = W / 2 + (lane - 1.5) * (w / 4) + (zp > 0 ? bendNow * zp * zp : 0),
    y = g.hitY - (g.hitY - g.topY) * zp;
  if (lensK > 0.01 && zp > 0.35) {
    const k = Math.pow((zp - 0.35) / 0.65, 2) * lensK;
    x += (W / 2 - x) * k * 0.55 + Math.sin(zp * 9 + performance.now() / 300) * k * 6;
    y += k * 14;
  }
  return {
    x,
    y,
    s: w / g.bw,
    w,
  };
}
let AMB = [],
  ambFor = null;
function initAmbient(th) {
  ambFor = th.id;
  AMB = [];
  const n =
    {
      stars: 90,
      snow: 110,
      petals: 45,
      bubbles: 50,
      pixels: 70,
      embers: 80,
      space: 140,
      confetti: 60,
      gold: 70,
      rain: 120,
    }[th.particles] || 60;
  for (let i = 0; i < n; i++)
    AMB.push({
      x: Math.random(),
      y: Math.random(),
      s: Math.random(),
      a: Math.random() * Math.PI * 2,
      v: Math.random(),
    });
}
function drawAmbient(th, dt, speedBoost, pulse) {
  if (ambFor !== th.id) initAmbient(th);
  const P = th.particles;
  for (const p of AMB) {
    if (drawAmbientExtra(P, p, dt, speedBoost)) continue;
    if (P === 'stars') {
      p.y += (0.02 + speedBoost) * (0.4 + p.s) * dt;
      if (p.y > 1) {
        p.y -= 1;
        p.x = Math.random();
      }
      ctx.fillStyle = '#fff';
      ctx.globalAlpha = (0.25 + 0.6 * p.v) * (0.6 + 0.4 * pulse);
      const sz = 0.6 + p.s * 1.6;
      ctx.fillRect(p.x * W, p.y * H * 0.55, sz, sz * (1 + speedBoost * 300));
    } else if (P === 'snow') {
      p.y += (0.025 + 0.035 * p.s + speedBoost * 0.6) * dt;
      p.a += dt * (0.5 + p.v);
      if (p.y > 1) {
        p.y -= 1;
        p.x = Math.random();
      }
      const x = (p.x + Math.sin(p.a) * 0.012) * W,
        r = 1 + p.s * 2.6;
      ctx.globalAlpha = 0.45 + 0.45 * p.v;
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(x, p.y * H, r, 0, 6.283);
      ctx.fill();
    } else if (P === 'petals') {
      p.y += (0.03 + 0.03 * p.s + speedBoost * 0.5) * dt;
      p.a += dt * (1 + p.v * 2);
      if (p.y > 1) {
        p.y -= 1;
        p.x = Math.random();
      }
      const x = (p.x + Math.sin(p.a * 0.7) * 0.04) * W,
        y = p.y * H,
        r = 4 + p.s * 5;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.a);
      ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.a * 1.3)));
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = p.v > 0.5 ? '#ffc2d9' : '#ff9ec2';
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.6, 0, 0, 6.283);
      ctx.fill();
      ctx.restore();
    } else if (P === 'bubbles') {
      p.y -= (0.03 + 0.04 * p.s + speedBoost * 0.5) * dt;
      p.a += dt * 2;
      if (p.y < 0) {
        p.y += 1;
        p.x = Math.random();
      }
      const x = (p.x + Math.sin(p.a + p.v * 6) * 0.01) * W,
        r = 2 + p.s * 6;
      ctx.globalAlpha = 0.35 + 0.3 * p.v;
      ctx.strokeStyle = '#bff8ff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, p.y * H, r, 0, 6.283);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - r * 0.4, p.y * H - r * 0.45, r * 0.3, r * 0.3);
    } else if (P === 'pixels') {
      p.y += (0.04 + speedBoost) * (0.3 + p.s) * dt;
      if (p.y > 1) {
        p.y -= 1;
        p.x = Math.random();
      }
      const sz = p.s > 0.8 ? 4 : 2;
      ctx.globalAlpha = 0.5 + 0.5 * (Math.floor(performance.now() / 300 + p.v * 10) % 2);
      ctx.fillStyle = ['#fff', '#55ffff', '#ff55ff', '#ffff55'][Math.floor(p.v * 4)];
      ctx.fillRect(Math.round((p.x * W) / 4) * 4, Math.round((p.y * H * 0.6) / 4) * 4, sz, sz);
    } else if (P === 'embers') {
      p.y -= (0.04 + 0.06 * p.s + speedBoost * 0.6) * dt;
      p.a += dt * 3;
      if (p.y < 0) {
        p.y += 1;
        p.x = Math.random();
      }
      const x = (p.x + Math.sin(p.a + p.v * 5) * 0.015) * W,
        r = 1 + p.s * 2.2;
      ctx.globalAlpha = Math.min(1, p.y * 1.4) * (0.6 + 0.4 * Math.sin(p.a * 3));
      ctx.fillStyle = p.v > 0.6 ? '#ffd84a' : '#ff6a1f';
      ctx.beginPath();
      ctx.arc(x, p.y * H, r, 0, 6.283);
      ctx.fill();
    } else if (P === 'space') {
      p.a += dt * (0.5 + p.v * 2);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(p.a));
      p.y += (0.004 + speedBoost * 0.4) * (0.3 + p.s) * dt;
      if (p.y > 1) {
        p.y -= 1;
        p.x = Math.random();
      }
      ctx.globalAlpha = tw * (0.3 + 0.7 * p.s);
      ctx.fillStyle = p.v > 0.85 ? '#c9b6ff' : '#ffffff';
      const sz = 0.5 + p.s * 1.8;
      ctx.fillRect(p.x * W, p.y * H, sz, sz);
    }
  }
  ctx.globalAlpha = 1;
}
let SAKURA_BR = null;
function sakuraBranches() {
  const rng = mulberry32(77),
    br = [];
  function grow(x, y, ang, len, w, depth, side) {
    const x2 = x + Math.cos(ang) * len,
      y2 = y + Math.sin(ang) * len;
    br.push({
      x,
      y,
      x2,
      y2,
      w,
      depth,
      side,
    });
    if (depth > 0) {
      grow(x2, y2, ang + (rng() - 0.3) * 0.7, len * 0.72, w * 0.68, depth - 1, side);
      if (rng() < 0.8)
        grow(x2, y2, ang - (rng() + 0.2) * 0.8 * side, len * 0.6, w * 0.6, depth - 1, side);
    }
  }
  grow(-0.05, 0.03, 0.35, 0.22, 10, 5, 1);
  grow(1.05, 0.12, Math.PI - 0.45, 0.2, 9, 5, -1);
  const blossoms = [];
  br.filter((b) => b.depth <= 2).forEach((b) => {
    for (let k = 0; k < 3; k++)
      blossoms.push({
        x: b.x2 + (rng() - 0.5) * 0.05,
        y: b.y2 + (rng() - 0.5) * 0.04,
        r: 0.012 + rng() * 0.016,
        c: rng(),
      });
  });
  return {
    br,
    blossoms,
  };
}
function skyGrad(th) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, th.bg[0]);
  bg.addColorStop(1, th.bg[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
}
function drawBackdrop(th, t, pulse, dt, g, inGame, speedBoost) {
  if (th.three && BG3D.active()) return;
  skyGrad(th);
  const hor = g.hor || H * 0.25,
    now = performance.now() / 1000;
  if (th.backdrop === 'synthwave') {
    drawAmbient(th, dt, speedBoost, pulse);
    const R = Math.min(W * 0.4, H * 0.19),
      cx = W / 2,
      cy = hor;
    ctx.save();
    const sg = ctx.createLinearGradient(0, cy - R, 0, cy + R);
    const SUN = th.sun || ['#fff27a', '#ff9a3d', '#ff2e8a'];
    sg.addColorStop(0, SUN[0]);
    sg.addColorStop(0.45, SUN[1]);
    sg.addColorStop(1, SUN[2]);
    {
      const S = sunGlowSpr(SUN[2], R);
      ctx.globalAlpha = 0.72 + 0.28 * pulse;
      ctx.drawImage(S.c, cx - S.w / 2, cy - S.h + S.pad, S.w, S.h);
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, R, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.fillStyle = th.bg[0];
    for (let i = 0; i < 7; i++) {
      const yy = cy - R * 0.55 + i * R * 0.085 + ((now * 12) % (R * 0.085));
      const hh = 1.5 + i * 1.1;
      if (yy < cy) ctx.fillRect(cx - R, yy, R * 2, hh);
    }
    ctx.restore();
    ctx.fillStyle = th.mount || '#12052e';
    ctx.strokeStyle = th.edge;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.95;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + side * W * 0.08, hor);
      const pts = [
        [0.16, 0.55],
        [0.24, 0.25],
        [0.31, 0.7],
        [0.4, 0.15],
        [0.5, 0.6],
        [0.62, 0.3],
        [0.75, 0.8],
      ];
      for (const [px, py] of pts) ctx.lineTo(W / 2 + side * W * px, hor - H * 0.11 * py);
      ctx.lineTo(W / 2 + side * W * 0.8, hor);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.6;
      ctx.stroke();
      ctx.globalAlpha = 0.95;
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = th.floor || '#0a0322';
    ctx.fillRect(0, hor, W, H - hor);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hor, W, H - hor);
    ctx.clip();
    ctx.strokeStyle = th.edge;
    ctx.lineWidth = 1.2;
    const scroll = (now * (0.6 + speedBoost * 40)) % 1;
    for (let i = 0; i < 14; i++) {
      const z = i + 1 - scroll,
        y = hor + (H - hor) * (1 / (z * 0.55 + 0.45) - 0.45) * 0.9;
      if (y < hor || y > H) continue;
      ctx.globalAlpha = Math.min(0.4, ((y - hor) / (H - hor)) * 0.7) * (0.7 + 0.3 * pulse);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = -12; i <= 12; i++) {
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * W * 0.02, hor);
      ctx.lineTo(W / 2 + i * W * 0.35, H);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    const hg = ctx.createLinearGradient(0, hor - 30, 0, hor + 40);
    hg.addColorStop(0, hexA(th.edge, 0));
    hg.addColorStop(0.5, hexA(th.edge, 0.35 + 0.25 * pulse));
    hg.addColorStop(1, hexA(th.edge, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(0, hor - 30, W, 70);
  } else if (th.backdrop === 'aurora') {
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const y =
          H * (0.12 + b * 0.07) + Math.sin((x / W) * 5 + now * (0.3 + b * 0.15) + b) * H * 0.04;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      for (let x = W; x >= 0; x -= 12) {
        const y =
          H * (0.22 + b * 0.07) + Math.sin((x / W) * 4 + now * (0.25 + b * 0.1) + b * 2) * H * 0.05;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      const ag = ctx.createLinearGradient(0, H * 0.08, 0, H * 0.4);
      const AUR = th.aur || ['111,255,217', '143,211,255', '184,166,255'];
      ag.addColorStop(0, `rgba(${AUR[b]},0)`);
      ag.addColorStop(0.5, `rgba(${AUR[b]},${0.16 + 0.1 * pulse - b * 0.02})`);
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.fill();
    }
    ctx.fillStyle = th.hill || '#cfe6ff';
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.5);
    for (let x = 0; x <= W; x += 20)
      ctx.lineTo(x, H * 0.42 + Math.sin((x / W) * 3.2 + 1) * H * 0.04);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
    ctx.globalAlpha = 1;
    drawAmbient(th, dt, speedBoost, pulse);
  } else if (th.backdrop === 'sakura') {
    const R = Math.min(W, H) * 0.16;
    const sg = ctx.createRadialGradient(W * 0.5, H * 0.17, R * 0.2, W * 0.5, H * 0.17, R * 2.6);
    sg.addColorStop(0, `rgba(255,236,214,${0.95})`);
    sg.addColorStop(0.35, `rgba(255,190,200,${0.25 + 0.15 * pulse})`);
    sg.addColorStop(1, 'rgba(255,160,190,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff3e6';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.17, R, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#5a1f47';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.38);
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H * 0.34 + Math.sin((x / W) * 4) * H * 0.025);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
    if (!SAKURA_BR) SAKURA_BR = sakuraBranches();
    ctx.strokeStyle = '#3a0f2c';
    ctx.lineCap = 'round';
    for (const b of SAKURA_BR.br) {
      ctx.lineWidth = b.w;
      ctx.beginPath();
      ctx.moveTo(b.x * W, b.y * H);
      ctx.lineTo(b.x2 * W, b.y2 * H);
      ctx.stroke();
    }
    {
      const tx = W * 0.8,
        ty = H * 0.345,
        s = Math.min(W, H) * 0.07;
      ctx.fillStyle = '#c4182c';
      ctx.fillRect(tx - s * 1.25, ty - s * 1.55, s * 2.5, s * 0.2);
      ctx.fillRect(tx - s * 1.05, ty - s * 1.2, s * 2.1, s * 0.14);
      ctx.fillRect(tx - s * 0.85, ty - s * 1.45, s * 0.18, s * 1.45);
      ctx.fillRect(tx + s * 0.67, ty - s * 1.45, s * 0.18, s * 1.45);
      ctx.fillStyle = '#7a0a1a';
      ctx.fillRect(tx - s * 1.3, ty - s * 1.7, s * 2.6, s * 0.16);
    }
    {
      const px = W * 0.16,
        py = H * 0.4,
        rx = W * 0.15,
        ry = H * 0.028;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, 6.283);
      ctx.clip();
      const pg = ctx.createLinearGradient(0, py - ry, 0, py + ry);
      pg.addColorStop(0, '#2a1440');
      pg.addColorStop(1, '#5a2a5a');
      ctx.fillStyle = pg;
      ctx.fillRect(px - rx, py - ry, rx * 2, ry * 2);
      ctx.fillStyle = 'rgba(255,240,220,0.35)';
      ctx.beginPath();
      ctx.ellipse(px + rx * 0.3, py, rx * 0.25, ry * 0.35, 0, 0, 6.283);
      ctx.fill();
      for (let k = 0; k < 2; k++) {
        const a = now * (0.6 + k * 0.3) + k * 3,
          kx = px + Math.cos(a) * rx * 0.6,
          ky = py + Math.sin(a) * ry * 0.5;
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = k ? '#ffffff' : '#ff7a2a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 2.6, 0, 0, 6.283);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-10, -3);
        ctx.lineTo(-10, 3);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,200,220,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, 6.283);
      ctx.stroke();
    }
    const sway = Math.sin(now * 1.2) * 1.5;
    for (const bl of SAKURA_BR.blossoms) {
      ctx.fillStyle = bl.c > 0.5 ? '#ffc2d9' : '#ff8fbc';
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(bl.x * W + sway, bl.y * H, bl.r * Math.min(W, H) * (1 + 0.08 * pulse), 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawAmbient(th, dt, speedBoost, pulse);
  } else if (th.backdrop === 'ocean') {
    for (let i = 0; i < 5; i++) {
      const x = W * (0.1 + i * 0.2) + Math.sin(now * 0.4 + i) * W * 0.05;
      ctx.beginPath();
      ctx.moveTo(x - W * 0.03, 0);
      ctx.lineTo(x + W * 0.03, 0);
      ctx.lineTo(x + W * 0.16, H * 0.8);
      ctx.lineTo(x - W * 0.02, H * 0.8);
      ctx.closePath();
      const rg = ctx.createLinearGradient(0, 0, 0, H * 0.8);
      rg.addColorStop(0, `rgba(180,255,255,${0.12 + 0.06 * pulse})`);
      rg.addColorStop(1, 'rgba(180,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fill();
    }
    ctx.fillStyle = '#012a3d';
    for (const side of [0, 1]) {
      for (let k = 0; k < 4; k++) {
        const bx = side ? W - 14 - k * 18 : 14 + k * 18;
        ctx.beginPath();
        ctx.moveTo(bx, H);
        for (let y = H; y > H * 0.55 + k * 20; y -= 10)
          ctx.lineTo(bx + Math.sin(y / 30 + now * 1.5 + k) * 8, y);
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#05664f';
        ctx.stroke();
      }
    }
    drawAmbient(th, dt, speedBoost, pulse);
  } else if (th.backdrop === 'retro') {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    drawAmbient(th, dt, speedBoost, pulse);
    drawInvaders(t, pulse, hor, inGame);
    ctx.fillStyle = '#ff55ff';
    for (let x = 0; x < W; x += 8) {
      const h = Math.round(((Math.sin(x * 0.05) + Math.sin(x * 0.13) + 2) * H * 0.02) / 4) * 4;
      ctx.fillRect(x, hor - h, 8, h);
    }
    ctx.fillStyle = '#18183a';
    ctx.fillRect(0, hor, W, H - hor);
    ctx.fillStyle = '#ff55ff55';
    const sc = (now * (1 + speedBoost * 30)) % 1;
    for (let i = 0; i < 10; i++) {
      const y = hor + (H - hor) * Math.pow((i + sc) / 10, 2);
      ctx.fillRect(0, Math.round(y / 2) * 2, W, 2);
    }
  } else if (th.backdrop === 'inferno') {
    {
      const vx = W * 0.16,
        vb = hor + 2,
        vw = W * 0.24,
        vh = H * 0.06;
      ctx.fillStyle = '#3a0c04';
      ctx.beginPath();
      ctx.moveTo(vx - vw, vb);
      ctx.lineTo(vx - vw * 0.16, vb - vh);
      ctx.lineTo(vx + vw * 0.16, vb - vh);
      ctx.lineTo(vx + vw, vb);
      ctx.closePath();
      ctx.fill();
      const cg = ctx.createRadialGradient(vx, vb - vh, 2, vx, vb - vh, vw * 0.5);
      cg.addColorStop(0, `rgba(255,200,60,${0.7 + 0.3 * pulse})`);
      cg.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(vx - vw * 0.6, vb - vh - vw * 0.5, vw * 1.2, vw * 0.8);
      ctx.strokeStyle = 'rgba(255,90,20,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(vx - vw, vb);
      ctx.lineTo(vx - vw * 0.16, vb - vh);
      ctx.lineTo(vx + vw * 0.16, vb - vh);
      ctx.lineTo(vx + vw, vb);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,120,20,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(vx - vw * 0.08, vb - vh);
      ctx.lineTo(vx - vw * 0.2, vb - vh * 0.5);
      ctx.lineTo(vx - vw * 0.12, vb);
      ctx.stroke();
    }
    const lg = ctx.createRadialGradient(W / 2, H * 1.05, 10, W / 2, H * 1.05, H * 0.8);
    lg.addColorStop(0, `rgba(255,160,40,${0.55 + 0.25 * pulse})`);
    lg.addColorStop(0.4, 'rgba(255,60,10,0.25)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const bx = side < 0 ? 0 : W;
        ctx.moveTo(bx, H);
        for (let y = H; y > H * (0.45 + k * 0.08); y -= 8) {
          const amp = ((H - y) / H) * W * 0.12;
          ctx.lineTo(
            bx - side * (amp * (0.8 + 0.4 * Math.sin(y / 25 + now * (4 + k) + k * 2)) + 10),
            y
          );
        }
        ctx.lineTo(bx, H * (0.45 + k * 0.08));
        ctx.closePath();
        const fg = ctx.createLinearGradient(0, H * 0.4, 0, H);
        fg.addColorStop(0, 'rgba(255,90,20,0)');
        fg.addColorStop(
          1,
          ['rgba(255,60,10,0.5)', 'rgba(255,140,30,0.45)', 'rgba(255,216,74,0.4)'][k]
        );
        ctx.fillStyle = fg;
        ctx.fill();
      }
    }
    drawAmbient(th, dt, speedBoost, pulse);
  } else if (th.backdrop === 'galaxy') {
    const blobs = [
      [0.25, 0.18, '184,107,255'],
      [0.75, 0.28, '107,208,255'],
      [0.5, 0.45, '255,107,214'],
      [0.15, 0.6, '125,255,176'],
    ];
    blobs.forEach(([bx, by, c], i) => {
      const x = (bx + Math.sin(now * 0.05 + i) * 0.05) * W,
        y = (by + Math.cos(now * 0.04 + i) * 0.04) * H,
        r = Math.max(W, H) * 0.35;
      const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
      ng.addColorStop(0, `rgba(${c},${0.16 + 0.08 * pulse})`);
      ng.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, W, H);
    });
    drawAmbient(th, dt, speedBoost, pulse);
    const px = W * 0.84,
      py = H * 0.12,
      pr = Math.min(W, H) * 0.06;
    const pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.2, px, py, pr);
    pg.addColorStop(0, '#ffd6f5');
    pg.addColorStop(1, '#7a3ad1');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = '#e8c9ff88';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.9, pr * 0.45, -0.3, 0, 6.283);
    ctx.stroke();
    const k = Math.floor(now / 3.5),
      ph = (now / 3.5) % 1,
      rr = mulberry32(k * 31 + 7);
    if (ph < 0.25) {
      const sx = rr() * W,
        sy = rr() * H * 0.4,
        l = ph / 0.25;
      ctx.strokeStyle = `rgba(255,255,255,${1 - l})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + l * W * 0.3, sy + l * H * 0.12);
      ctx.lineTo(sx + l * W * 0.3 - 60, sy + l * H * 0.12 - 24);
      ctx.stroke();
    }
  } else if (th.backdrop === 'dragon') drawDragonBackdrop(th, t, pulse, dt, g, speedBoost);
  else if (th.backdrop === 'cyber') drawCyberBackdrop(th, t, pulse, dt, g, speedBoost, inGame);
  const gl = ctx.createRadialGradient(
    W / 2,
    g.topY + H * 0.05,
    0,
    W / 2,
    g.topY + H * 0.05,
    Math.max(W, H) * 0.7
  );
  gl.addColorStop(0, hexA(th.accent2, 0.06 + 0.14 * pulse));
  gl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, W, H);
}
const SUN_GLOW = new Map();
function sunGlowSpr(col, R) {
  const key = col + '|' + Math.round(R) + '|' + DPR + '|' + window.__blurK;
  let e = SUN_GLOW.get(key);
  if (e) return e;
  const blur = 58,
    pad = Math.ceil(blur * 2.2),
    w = Math.ceil(R * 2 + pad * 2),
    h = Math.ceil(R + pad * 2),
    c = document.createElement('canvas');
  c.width = Math.ceil(w * DPR);
  c.height = Math.ceil(h * DPR);
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.shadowColor = col;
  x.shadowBlur = blur;
  x.shadowOffsetX = 10000 * DPR;
  x.fillStyle = col;
  x.beginPath();
  x.arc(w / 2 - 10000, h - pad, R, Math.PI, 0);
  x.closePath();
  x.fill();
  e = {
    c,
    w,
    h,
    pad,
  };
  SUN_GLOW.set(key, e);
  return e;
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function eqOn(th) {
  const m = profile.eqMode || 'auto';
  if (m === 'on') return true;
  if (m === 'off') return false;
  return !th.three;
}
function drawEq(th, g) {
  if (!analyser || !freqData || !eqOn(th)) return;
  analyser.getByteFrequencyData(freqData);
  const nb = 26,
    bw = W / (nb * 2),
    base = H * 0.34;
  for (let i = 0; i < nb; i++) {
    const v = freqData[Math.min(freqData.length - 1, Math.floor(i * 1.6) + 1)] / 255,
      h = v * v * H * 0.22;
    ctx.fillStyle = hexA(th.lanes[i % 4], 0.12 + 0.3 * v);
    ctx.fillRect(W / 2 + i * bw + 1, base - h, bw - 2, h);
    ctx.fillRect(W / 2 - (i + 1) * bw + 1, base - h, bw - 2, h);
  }
}
function drawHighway(th, g, o) {
  if (o.leg) {
    drawLegendHighway(th, g, o);
    return;
  }
  const bl = proj(-0.5, 0, g),
    br = proj(3.5, 0, g),
    tl = proj(-0.5, 1, g),
    tr = proj(3.5, 1, g);
  const see = o.vid || BG3D.active();
  const deckPath = (C) => {
    C.beginPath();
    C.moveTo(tl.x, tl.y);
    C.lineTo(tr.x, tr.y);
    C.lineTo(br.x, H);
    C.lineTo(bl.x, H);
    C.closePath();
  };
  const edgeMode = o.fever ? 'f' : o.od ? 'o' : 'n',
    HC = hwCache(th, g, see, edgeMode, deckPath);
  ctx.drawImage(HC.deck, 0, 0, W, H);
  deckPath(ctx);
  if (o.fever) {
    const fg = ctx.createLinearGradient(0, g.topY, 0, H),
      a = 0.1 + 0.06 * Math.sin(performance.now() / 180);
    fg.addColorStop(0, 'rgba(255,211,79,0)');
    fg.addColorStop(1, `rgba(255,211,79,${a})`);
    ctx.fillStyle = fg;
    ctx.fill();
  }
  if (o.od) {
    const og = ctx.createLinearGradient(0, g.topY, 0, H);
    og.addColorStop(0, 'rgba(80,200,255,0)');
    og.addColorStop(1, `rgba(80,200,255,${0.16 + 0.06 * Math.sin(performance.now() / 90)})`);
    ctx.fillStyle = og;
    ctx.fill();
  }
  for (let l = 0; l < 4; l++) {
    if (o.pressed[l] || o.flash[l] > 0) {
      const a = proj(l - 0.5, 0, g),
        b = proj(l + 0.5, 0, g),
        c = proj(l + 0.5, 0.5, g),
        d = proj(l - 0.5, 0.5, g);
      const lg = ctx.createLinearGradient(0, c.y, 0, g.hitY);
      lg.addColorStop(0, hexA(th.lanes[l], 0));
      lg.addColorStop(1, hexA(th.lanes[l], o.flash[l] > 0 ? 0.4 : 0.2));
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(a.x, a.y);
      ctx.fill();
    }
  }
  ctx.drawImage(HC.lines, 0, 0, W, H);
  if (o.fever) {
    const nowp = performance.now();
    for (const l of [0, 4]) {
      const a = proj(l - 0.5, 0, g),
        b = proj(l - 0.5, 1, g),
        ex = a.x + (a.x - b.x) * ((H - g.hitY) / (g.hitY - g.topY));
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(a.x, a.y);
      ctx.lineTo(ex, H);
      glowStrokeNow(`hsl(${(nowp / 6 + l * 60) % 360},100%,62%)`, 4, 14);
    }
  }
  if (th.backdrop === 'inferno' && !o.vid) drawLavaCracks(g, o.t || 0);
  if (o.od) {
    for (const lane of [-0.5, 3.5]) {
      if (Math.random() < 0.5) continue;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const z = i / 8,
          p = proj(lane, z, g);
        const x = p.x + (Math.random() - 0.5) * 14;
        i ? ctx.lineTo(x, p.y) : ctx.moveTo(x, p.y);
      }
      glowStrokeNow('#4fd8ff', 2, 12, '#bff3ff');
    }
  }
  if (o.spb > 0) {
    const first = Math.ceil((o.t - o.ph) / o.spb);
    for (let i = first; o.ph + i * o.spb < o.t + o.look; i++) {
      const z = (o.ph + i * o.spb - o.t) / o.look;
      if (z < 0) continue;
      const a = proj(-0.5, z, g),
        b = proj(3.5, z, g),
        strong = ((i % 4) + 4) % 4 === 0;
      ctx.strokeStyle = strong ? '#ffffff30' : '#ffffff12';
      ctx.lineWidth = strong ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#ffffff55';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bl.x, g.hitY);
  ctx.lineTo(br.x, g.hitY);
  ctx.stroke();
}
function glowStrokeNow(glow, w, blur, core) {
  ctx.save();
  const a0 = ctx.globalAlpha;
  ctx.shadowBlur = 0;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = glow;
  ctx.globalAlpha = a0 * 0.12;
  ctx.lineWidth = w + blur * 1.3;
  ctx.stroke();
  ctx.globalAlpha = a0 * 0.28;
  ctx.lineWidth = w + blur * 0.6;
  ctx.stroke();
  ctx.globalAlpha = a0;
  ctx.strokeStyle = core || glow;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}
const HWC = new Map();
function hwCache(th, g, see, mode, deckPath) {
  const key = [
    th.id,
    W,
    H,
    Math.round(g.topY),
    Math.round(g.hitY),
    Math.round(g.bw),
    DPR,
    see ? 1 : 0,
    mode,
    window.__blurK,
  ].join('|');
  let hc = HWC.get(key);
  if (hc) return hc;
  if (HWC.size > 5) HWC.delete(HWC.keys().next().value);
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(W * DPR);
    c.height = Math.ceil(H * DPR);
    const x = c.getContext('2d');
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    return [c, x];
  };
  const [dc, dx] = mk(),
    [lc, lx] = mk();
  deckPath(dx);
  const hg = dx.createLinearGradient(0, g.topY, 0, H);
  hg.addColorStop(0, hexA(th.hw[0], 0));
  hg.addColorStop(0.2, hexA(th.hw[0], see ? 0.62 : 0.88));
  hg.addColorStop(1, hexA(th.hw[1], see ? 0.8 : 0.95));
  dx.fillStyle = hg;
  dx.fill();
  for (let l = 0; l <= 4; l++) {
    const a = proj(l - 0.5, 0, g),
      b = proj(l - 0.5, 1, g),
      ex = a.x + (a.x - b.x) * ((H - g.hitY) / (g.hitY - g.topY)),
      edge = l === 0 || l === 4;
    if (edge && mode === 'f') continue;
    lx.save();
    if (edge) {
      lx.strokeStyle = mode === 'o' ? '#7fe3ff' : th.edge;
      lx.lineWidth = mode === 'o' ? 4 : 3;
      lx.shadowColor = lx.strokeStyle;
      lx.shadowBlur = 14;
    } else {
      lx.strokeStyle = '#ffffff20';
      lx.lineWidth = 1.2;
    }
    lx.beginPath();
    lx.moveTo(b.x, b.y);
    lx.lineTo(a.x, a.y);
    lx.lineTo(ex, H);
    lx.stroke();
    lx.restore();
  }
  hc = {
    key,
    deck: dc,
    lines: lc,
  };
  HWC.set(key, hc);
  return hc;
}
function drawReceptors(th, g, pressed, flash, dt) {
  const rr = (g.bw / 4) * 0.34;
  for (let l = 0; l < 4; l++) {
    const p = proj(l, 0, g),
      c = th.lanes[l],
      on = pressed[l] || flash[l] > 0,
      sc = 1 + flash[l] * 0.22;
    const RS = legendSpr(th, 'r');
    if (RS) {
      ctx.save();
      const d = rr * sc * 2.75;
      if (on) {
        ctx.globalCompositeOperation = 'lighter';
        const gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, d * 0.7);
        gg.addColorStop(0, hexA(c, 0.45));
        gg.addColorStop(1, hexA(c, 0));
        ctx.fillStyle = gg;
        ctx.fillRect(p.x - d, p.y - d, d * 2, d * 2);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.drawImage(RS, l * 128, on ? 128 : 0, 128, 128, p.x - d / 2, p.y - d / 2, d, d);
      ctx.font = `${Math.round(rr * 0.7)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (typeof glowText === 'function')
        glowText(
          ['A', 'W', 'S', 'D'][l],
          p.x + 1,
          p.y + 2,
          Math.round(rr * 0.7),
          on ? '#ffffff' : c,
          c,
          8
        );
      else {
        ctx.fillStyle = on ? '#ffffff' : c;
        ctx.shadowColor = c;
        ctx.shadowBlur = 8;
        ctx.fillText(['A', 'W', 'S', 'D'][l], p.x + 1, p.y + 2);
      }
      ctx.restore();
      flash[l] = Math.max(0, flash[l] - dt * 5);
      continue;
    }
    ctx.save();
    {
      const S = recSpr(th, l, c, on, pressed[l], rr),
        d = S.size * sc;
      ctx.drawImage(S.c, p.x - d / 2, p.y - d / 2, d, d);
    }
    if (th.receptor === 'flame') {
      ctx.lineWidth = 4;
      ctx.strokeStyle = c;
      ctx.fillStyle = pressed[l] ? hexA(c, 0.7) : hexA(th.hw[0], 0.85);
      receptorPath('flame', p.x, p.y, rr * sc, l);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    receptorPath(
      th.receptor === 'flame' || th.receptor === 'flower' ? 'ring' : th.receptor,
      p.x,
      p.y,
      rr * 0.72,
      l
    );
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (th.receptor === 'jade') {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffcc33';
      ctx.beginPath();
      ctx.arc(p.x, p.y, rr * sc * 1.18, 0, 6.283);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        ctx.fillStyle = '#ffcc33';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * rr * 1.18, p.y + Math.sin(a) * rr * 1.18, 3, 0, 6.283);
        ctx.fill();
      }
    }
    if (th.receptor === 'bubble') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(p.x - rr * 0.38, p.y - rr * 0.42, rr * 0.22, rr * 0.12, -0.6, 0, 6.283);
      ctx.fill();
    }
    if (th.receptor === 'orbit') {
      const a = performance.now() / 500 + l * 1.6;
      ctx.fillStyle = '#fff';
      ctx.shadowColor = c;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * rr * 1.22, p.y + Math.sin(a) * rr * 0.5, 3.5, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = c;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rr * 1.22, rr * 0.5, 0, 0, 6.283);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = pressed[l] ? th.hw[0] : c;
    ctx.font = `${Math.round(rr * 0.75)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(['A', 'W', 'S', 'D'][l], p.x + 1, p.y + 2);
    ctx.restore();
    flash[l] = Math.max(0, flash[l] - dt * 5);
  }
  return rr;
}
function withCtx(c2, fn) {
  const real = ctx;
  ctx = c2;
  try {
    fn();
  } finally {
    ctx = real;
  }
}
const REC_SPR = new Map();
function recSpr(th, l, c, on, prs, rr) {
  const key =
    th.id +
    '|' +
    l +
    '|' +
    (on ? 1 : 0) +
    (prs ? 1 : 0) +
    '|' +
    Math.round(rr * 4) +
    '|' +
    DPR +
    '|' +
    window.__blurK;
  let e = REC_SPR.get(key);
  if (e) return e;
  const blur = on ? 30 : 12,
    size = rr * 2.6 + blur * 2.4 + 8,
    cv2 = document.createElement('canvas');
  cv2.width = cv2.height = Math.ceil(size * DPR);
  const x = cv2.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const flame = th.receptor === 'flame';
  withCtx(x, () => {
    ctx.shadowColor = c;
    ctx.shadowBlur = blur;
    ctx.lineWidth = 4;
    ctx.strokeStyle = c;
    ctx.fillStyle = prs ? hexA(c, 0.7) : hexA(th.hw[0], 0.85);
    if (flame) {
      ctx.shadowOffsetX = 10000 * DPR;
      ctx.beginPath();
      ctx.arc(size / 2 - 10000, size / 2, rr * 1.08, 0, 6.283);
      ctx.fill();
      ctx.stroke();
    } else {
      receptorPath(th.receptor, size / 2, size / 2, rr, l);
      ctx.fill();
      ctx.stroke();
    }
  });
  e = {
    c: cv2,
    size,
  };
  if (REC_SPR.size > 64) REC_SPR.delete(REC_SPR.keys().next().value);
  REC_SPR.set(key, e);
  return e;
}
function receptorPath(kind, x, y, r, l) {
  ctx.beginPath();
  if (kind === 'square') {
    ctx.rect(x - r, y - r, r * 2, r * 2);
    return;
  }
  if (kind === 'snow') {
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 6,
        rr = r * (i % 2 ? 0.9 : 1.14);
      i
        ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
        : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    return;
  }
  if (kind === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      i
        ? ctx.lineTo(x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08)
        : ctx.moveTo(x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08);
    }
    ctx.closePath();
    return;
  }
  if (kind === 'flower') {
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2,
        rr = r * (1 + 0.09 * Math.cos(a * 8));
      i
        ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
        : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    return;
  }
  if (kind === 'flame') {
    const tt = performance.now() / 90;
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2,
        sp = Math.max(0, Math.sin(a * 6 + tt * 0.3 + l)),
        rr = r * (1 + 0.16 * sp * sp * (0.7 + 0.3 * Math.sin(tt + i)));
      i
        ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
        : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    return;
  }
  ctx.arc(x, y, r, 0, Math.PI * 2);
}
const LEG_SPR = {};
['naga', 'siber', 'galaksi'].forEach((id) =>
  ['n', 'r'].forEach((k) => {
    const im = new Image();
    im.src = `img/fx/${id}_${k}.webp`;
    LEG_SPR[id + k] = im;
  })
);
function legendSpr(th, k) {
  if (!th.three || profile.quality === 'low') return null;
  const im = LEG_SPR[th.id + k];
  return im && im.complete && im.naturalWidth ? im : null;
}
function drawNoteShapeLive(th, x, y, r, c, alpha, part) {
  const NS = legendSpr(th, 'n');
  if (NS) {
    let row = c === OD_COLOR ? 4 : th.lanes.indexOf(c);
    if (row < 0) row = 0;
    const f = Math.floor(performance.now() / 65 + row * 4) % 15,
      d = r * 2.55;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(NS, f * 96, row * 96, 96, 96, x - d / 2, y - d * 0.45, d, d * 0.9);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  const k = th.note;
  if (k === 'gem') {
    ctx.shadowColor = c;
    ctx.shadowBlur = 18;
    const gr = ctx.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, 0, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.35, c);
    gr.addColorStop(1, hexA(c, 0.75));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.62, 0, 0, 6.283);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffffcc';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.98, r * 0.6, 0, 0, 6.283);
    ctx.stroke();
    ctx.fillStyle = '#ffffffaa';
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.22, r * 0.45, r * 0.16, 0, 0, 6.283);
    ctx.fill();
  } else if (k === 'flake') {
    ctx.shadowColor = c;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.lineCap = 'round';
    ctx.scale(1, 0.75);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 0.25, -r * 0.78);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.25, -r * 0.78);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, 6.283);
    ctx.fill();
  } else if (k === 'petal') {
    ctx.shadowColor = c;
    ctx.shadowBlur = part === 'noglow' ? 0 : 14;
    ctx.scale(1, 0.72);
    ctx.fillStyle = c;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5 + performance.now() / 2000);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.55, r * 0.42, r * 0.55, 0, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, 6.283);
    ctx.fill();
  } else if (k === 'drop') {
    ctx.shadowColor = c;
    ctx.shadowBlur = 16;
    ctx.scale(1, 0.8);
    const gr = ctx.createLinearGradient(0, -r * 1.3, 0, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.5, c);
    gr.addColorStop(1, hexA(c, 0.8));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.bezierCurveTo(r * 0.9, -r * 0.2, r, r * 0.9, 0, r * 0.85);
    ctx.bezierCurveTo(-r, r * 0.9, -r * 0.9, -r * 0.2, 0, -r * 1.25);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffffaa';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, r * 0.1, r * 0.15, r * 0.3, 0.3, 0, 6.283);
    ctx.fill();
  } else if (k === 'pixel') {
    const s = Math.round(r * 0.9);
    ctx.fillStyle = '#000';
    ctx.fillRect(-s - 2, -s * 0.6 - 2, s * 2 + 4, s * 1.2 + 4);
    ctx.fillStyle = c;
    ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.2);
    ctx.fillStyle = '#ffffffaa';
    ctx.fillRect(-s + 3, -s * 0.6 + 3, s * 0.6, 4);
  } else if (k === 'fire') {
    if (part !== 'core') {
      const fl = 1 + 0.15 * Math.sin(performance.now() / 60 + x);
      const tg = ctx.createLinearGradient(0, -r * 2.2 * fl, 0, 0);
      tg.addColorStop(0, hexA(c, 0));
      tg.addColorStop(1, hexA(c, 0.8));
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.quadraticCurveTo(-r * 0.3, -r * 1.2, 0, -r * 2.2 * fl);
      ctx.quadraticCurveTo(r * 0.3, -r * 1.2, r * 0.7, 0);
      ctx.fill();
    }
    if (part === 'tail') {
      ctx.restore();
      return;
    }
    ctx.shadowColor = c;
    ctx.shadowBlur = 20;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, '#fffbe0');
    gr.addColorStop(0.45, '#ffd84a');
    gr.addColorStop(1, c);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.7, 0, 0, 6.283);
    ctx.fill();
  } else if (k === 'jade') {
    drawNoteJade(x, y, r, c);
  } else if (k === 'holo') {
    drawNoteHolo(x, y, r, c);
  } else if (k === 'comet') {
    if (part !== 'core') {
      const tg = ctx.createLinearGradient(0, -r * 3, 0, 0);
      tg.addColorStop(0, hexA(c, 0));
      tg.addColorStop(1, hexA(c, 0.6));
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, 0);
      ctx.lineTo(0, -r * 3);
      ctx.lineTo(r * 0.6, 0);
      ctx.fill();
    }
    if (part === 'tail') {
      ctx.restore();
      return;
    }
    ctx.shadowColor = c;
    ctx.shadowBlur = 22;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.4, c);
    gr.addColorStop(1, hexA(c, 0.2));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.75, 0, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}
const NOTE_SPR = new Map(),
  NOTE_SIZES = [];
for (let r = 4; r < 64; r *= 1.12) NOTE_SIZES.push(r);
const NOTE_BAKE = {
  gem: 1,
  flake: 1,
  drop: 1,
  jade: 1,
  holo: 1,
  fire: 1,
  comet: 1,
  petal: 1,
};
function noteSpr(th, kind, c, r) {
  let rb = NOTE_SIZES[NOTE_SIZES.length - 1];
  for (const s of NOTE_SIZES)
    if (s >= r) {
      rb = s;
      break;
    }
  const key = th.id + '|' + kind + '|' + c + '|' + rb.toFixed(2) + '|' + DPR + '|' + window.__blurK;
  let e = NOTE_SPR.get(key);
  if (e) return e;
  const size = rb * 2.4 + 56,
    cv2 = document.createElement('canvas');
  cv2.width = cv2.height = Math.ceil(size * DPR);
  const x = cv2.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  withCtx(x, () => {
    if (kind === 'petal') {
      ctx.shadowColor = c;
      ctx.shadowBlur = 14;
      ctx.shadowOffsetX = 10000 * DPR;
      ctx.fillStyle = c;
      ctx.save();
      ctx.translate(size / 2 - 10000, size / 2);
      ctx.scale(1, 0.72);
      ctx.beginPath();
      ctx.arc(0, 0, rb * 1.02, 0, 6.283);
      ctx.fill();
      ctx.restore();
    } else drawNoteShapeLive(th, size / 2, size / 2, rb, c, 1, 'core');
  });
  e = {
    c: cv2,
    size,
    rb,
  };
  if (NOTE_SPR.size > 420) NOTE_SPR.delete(NOTE_SPR.keys().next().value);
  NOTE_SPR.set(key, e);
  return e;
}
function drawNoteShape(th, x, y, r, c, alpha) {
  const k = th.note;
  if (!NOTE_BAKE[k] || legendSpr(th, 'n')) {
    drawNoteShapeLive(th, x, y, r, c, alpha);
    return;
  }
  if (k === 'fire' || k === 'comet') drawNoteShapeLive(th, x, y, r, c, alpha, 'tail');
  const S = noteSpr(th, k, c, r),
    d = (S.size * r) / S.rb;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(S.c, x - d / 2, y - d / 2, d, d);
  ctx.restore();
  if (k === 'petal') drawNoteShapeLive(th, x, y, r, c, alpha, 'noglow');
}
function prewarmNotes(th) {
  for (const k of [...NOTE_SPR.keys()]) if (!k.startsWith(th.id + '|')) NOTE_SPR.delete(k);
  for (const k of [...REC_SPR.keys()]) if (!k.startsWith(th.id + '|')) REC_SPR.delete(k);
  if (!NOTE_BAKE[th.note] || legendSpr(th, 'n')) return;
  const cols = th.lanes.concat([OD_COLOR]);
  for (const c of cols) for (const r of NOTE_SIZES) if (r < 48) noteSpr(th, th.note, c, r);
}
function drawTrail(th, n, t, look, g, rr, colOverride) {
  if (n.done) return;
  const zHead = (n.t - t) / look,
    zTail = (n.t + n.len - t) / look;
  if (zTail < -0.02 || zHead > 1.02) return;
  const z0 = n.holding ? 0 : Math.max(zHead, -0.2),
    z1 = Math.min(zTail, 1.02);
  if (z1 <= z0) return;
  const c = colOverride || th.lanes[n.lane],
    S = 16,
    pts = [];
  for (let i = 0; i <= S; i++) {
    const z = z0 + ((z1 - z0) * i) / S,
      p = proj(n.lane, z, g);
    pts.push([p.x, p.y, rr * 0.5 * p.s]);
  }
  ctx.save();
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q[0] - q[2], q[1]) : ctx.moveTo(q[0] - q[2], q[1])));
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + pts[i][2], pts[i][1]);
  ctx.closePath();
  if (n.dropped || n.missed) {
    ctx.fillStyle = '#9a94b055';
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = hexA(c, n.holding ? 0.22 : 0.12);
  ctx.lineWidth = n.holding ? 22 : 10;
  ctx.stroke();
  ctx.strokeStyle = hexA(c, n.holding ? 0.35 : 0.2);
  ctx.lineWidth = n.holding ? 10 : 5;
  ctx.stroke();
  ctx.globalAlpha = n.holding ? 0.95 : 0.65;
  if (th.trail === 'comet') {
    const cg = ctx.createLinearGradient(0, pts[0][1], 0, pts[pts.length - 1][1]);
    cg.addColorStop(0, c);
    cg.addColorStop(0.6, hexA(c, 0.5));
    cg.addColorStop(1, hexA(c, 0));
    ctx.fillStyle = cg;
  } else ctx.fillStyle = c;
  ctx.fill();
  if (th.trail === 'comet') {
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 6; k++) {
      const q = pts[Math.floor(Math.random() * pts.length)];
      ctx.globalAlpha = Math.random();
      ctx.fillRect(q[0] + (Math.random() - 0.5) * q[2] * 2, q[1], 2, 2);
    }
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  const tm = performance.now() / 45,
    wob = n.wob || 0;
  ctx.beginPath();
  pts.forEach((q, i) => {
    const w = n.holding ? Math.sin(i * 1.8 + tm) * q[2] * (0.35 + wob * 0.6) : 0;
    i ? ctx.lineTo(q[0] + w, q[1]) : ctx.moveTo(q[0] + w, q[1]);
  });
  ctx.strokeStyle = n.holding ? '#ffffffee' : '#ffffff70';
  ctx.lineWidth = Math.max(2, rr * (n.holding ? 0.2 : 0.12));
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
function drawFlames(th, g, rr, holds) {
  for (const n of holds) {
    const p = proj(n.lane, 0, g),
      c = th.lanes[n.lane],
      fh = rr * (2.2 + Math.random() * 0.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fl = ctx.createRadialGradient(p.x, p.y, rr * 0.2, p.x, p.y - fh * 0.5, fh);
    fl.addColorStop(0, '#ffffffcc');
    fl.addColorStop(0.25, hexA(c, 0.8));
    fl.addColorStop(1, hexA(c, 0));
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - fh * 0.45, rr * 1.05, fh * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
function drawParticles(dt) {
  if (profile.quality === 'low' && particles.length > 160)
    particles.splice(0, particles.length - 160);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (!p.nograv) p.vy += (p.shape === 'flame' ? -200 : p.shape === 'petal' ? 150 : 600) * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.min(1, p.life * 2);
    if (p.shape) drawParticleShape(p);
    else {
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
  }
  ctx.globalAlpha = 1;
}
function drawMenuDemo(th, g, dt) {
  const mt = menuClock(),
    spb = MENU_SPB,
    look = 1.8;
  const pressed = [false, false, false, false];
  const k0 = Math.floor(mt / spb) - 2,
    k1 = Math.ceil((mt + look) / spb);
  const demo = [];
  for (let k = k0; k <= k1; k++) {
    const r = mulberry32(k * 7919 + 13);
    const a = r(),
      b = r(),
      c = r();
    if (a < 0.62) {
      const lane = Math.floor(b * 4);
      demo.push({
        t: k * spb,
        lane,
        len: c < 0.18 ? spb * 2 : 0,
      });
    }
  }
  const rr = (g.bw / 4) * 0.34;
  for (const n of demo) {
    if (n.len && mt >= n.t && mt <= n.t + n.len) {
      pressed[n.lane] = true;
      menuFlash[n.lane] = Math.max(menuFlash[n.lane], 0.5);
    }
    if (!n.len && mt >= n.t && mt - n.t < dt * 1.5 + 0.02 && !menuHit[n.t + ':' + n.lane]) {
      menuHit[n.t + ':' + n.lane] = 1;
      menuFlash[n.lane] = 1;
      burst(n.lane, 8);
    }
  }
  drawHighway(th, g, {
    vid: false,
    fever: false,
    od: false,
    pressed,
    flash: menuFlash,
    spb,
    ph: 0,
    t: mt,
    look,
  });
  for (const n of demo) {
    if (!n.len) continue;
    const hold = {
      t: n.t,
      len: n.len,
      lane: n.lane,
      holding: mt >= n.t && mt <= n.t + n.len,
    };
    drawTrail(th, hold, mt, look, g, rr);
  }
  for (const n of demo) {
    const z = (n.t - mt) / look;
    if (z < 0 || z > 1.02) continue;
    const p = proj(n.lane, z, g);
    drawNoteShape(th, p.x, p.y, rr * 0.95 * p.s, th.lanes[n.lane], Math.min(1, (1.02 - z) * 6));
  }
  drawReceptors(th, g, pressed, menuFlash, dt);
  drawFlames(
    th,
    g,
    rr,
    demo.filter((n) => n.len && mt >= n.t && mt <= n.t + n.len)
  );
  if (Object.keys(menuHit).length > 64) menuHit = {};
}
let menuFlash = [0, 0, 0, 0],
  menuHit = {};
function drawScanlines() {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  ctx.save();
  ctx.fillStyle = '#000';
  const R = Math.min(W, H) * 0.09;
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.moveTo(R, 0);
  ctx.arcTo(W, 0, W, H, R);
  ctx.arcTo(W, H, 0, H, R);
  ctx.arcTo(0, H, 0, 0, R);
  ctx.arcTo(0, 0, W, 0, R);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();
  const vg = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.4,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.75
  );
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}
const UGRADE = {};
function drawUltraGrade(th) {
  if (profile.quality !== 'ultra' || th.three) return;
  const key = th.id + '|' + W + 'x' + H;
  let c = UGRADE[key];
  if (!c) {
    c = document.createElement('canvas');
    const w = (c.width = Math.max(2, Math.round(W / 3))),
      h = (c.height = Math.max(2, Math.round(H / 3))),
      x = c.getContext('2d');
    const n = parseInt(String(th.accent || '#ffd23f').slice(1, 7), 16),
      ar = (n >> 16) & 255,
      ag = (n >> 8) & 255,
      ab = n & 255;
    const tg = x.createLinearGradient(0, 0, 0, h);
    tg.addColorStop(0, `rgba(${ar},${ag},${ab},0.07)`);
    tg.addColorStop(0.45, 'rgba(0,0,0,0)');
    tg.addColorStop(1, 'rgba(10,0,30,0.18)');
    x.fillStyle = tg;
    x.fillRect(0, 0, w, h);
    const vg = x.createRadialGradient(
      w / 2,
      h * 0.48,
      Math.min(w, h) * 0.32,
      w / 2,
      h * 0.48,
      Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.32)');
    x.fillStyle = vg;
    x.fillRect(0, 0, w, h);
    for (const k in UGRADE) delete UGRADE[k];
    UGRADE[key] = c;
  }
  ctx.drawImage(c, 0, 0, W, H);
}
