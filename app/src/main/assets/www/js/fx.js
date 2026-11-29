let DRAGON_CLOUDS = null;
function drawDragonBackdrop(th, t, pulse, dt, g, speedBoost) {
  const now = performance.now() / 1000;
  const mx = W * 0.5,
    my = H * 0.2,
    mr = Math.min(W, H) * 0.17;
  const mg = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 3);
  mg.addColorStop(0, `rgba(255,214,120,${0.55 + 0.2 * pulse})`);
  mg.addColorStop(0.4, 'rgba(255,120,40,0.18)');
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(0, 0, W, H);
  const mm = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
  mm.addColorStop(0, '#fff3c9');
  mm.addColorStop(1, '#ffb347');
  ctx.fillStyle = mm;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, 6.283);
  ctx.fill();
  if (!DRAGON_CLOUDS) {
    const r = mulberry32(5);
    DRAGON_CLOUDS = Array.from(
      {
        length: 7,
      },
      () => ({
        x: r(),
        y: 0.1 + r() * 0.3,
        s: 0.6 + r() * 0.8,
        v: 0.004 + r() * 0.01,
      })
    );
  }
  for (const c of DRAGON_CLOUDS) {
    c.x += c.v * dt;
    if (c.x > 1.3) c.x = -0.3;
    const cx = c.x * W,
      cy = c.y * H,
      s = c.s * Math.min(W, H) * 0.12;
    ctx.fillStyle = 'rgba(110,18,18,0.5)';
    ctx.strokeStyle = 'rgba(255,190,90,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      ctx.moveTo(cx + k * s * 0.55 + s * 0.45, cy);
      ctx.arc(cx + k * s * 0.55, cy, s * (0.45 - Math.abs(k - 1.5) * 0.08), 0, 6.283);
    }
    ctx.fill();
    ctx.stroke();
  }
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#3a0606', '#280404', '#160202'][layer];
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) {
      const y =
        H * (0.42 + layer * 0.06) -
        Math.abs(Math.sin((x / W) * (3 + layer) + layer * 1.7)) * H * (0.12 - layer * 0.025);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const lx = W * (0.1 + i * 0.2),
      ly = H * 0.06 + Math.sin(now * 1.3 + i) * 4,
      lr = 9 + (i % 2) * 3;
    ctx.strokeStyle = '#ffcc3388';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, ly - lr);
    ctx.stroke();
    ctx.save();
    {
      const gd = lr * 2.6 + 30 + 40 * pulse;
      ctx.globalAlpha = 0.75;
      ctx.drawImage(glowSpr('#ff4020', 'dot'), lx - gd / 2, ly - gd / 2, gd, gd);
      ctx.globalAlpha = 1;
    }
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, lr * 1.3);
    lg.addColorStop(0, '#ffe08a');
    lg.addColorStop(0.5, '#ff3b1f');
    lg.addColorStop(1, '#8a0d06');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lr, lr * 1.25, 0, 0, 6.283);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffcc33';
    ctx.fillRect(lx - lr * 0.5, ly - lr * 1.3, lr, 3);
    ctx.fillRect(lx - lr * 0.5, ly + lr * 1.15, lr, 3);
  }
  drawAmbient(th, dt, speedBoost, pulse);
}
let CYBER_CITY = null;
function cyberCity() {
  const r = mulberry32(42),
    layers = [];
  for (let L = 0; L < 3; L++) {
    const bl = [];
    let x = -10;
    while (x < 1.1) {
      const w = 0.05 + r() * 0.08;
      bl.push({
        x,
        w,
        h: 0.12 + r() * (0.28 - L * 0.06),
        win: r(),
        sign: r() < 0.25 ? Math.floor(r() * 4) : -1,
      });
      x += w + 0.004;
    }
    layers.push(bl);
  }
  layers.forEach((bl) => {
    let x = 0;
    bl.forEach((b) => {
      b.x = x;
      x += b.w + 0.004;
    });
  });
  return layers;
}
function drawCyberBackdrop(th, t, pulse, dt, g, speedBoost, inGame) {
  if (!CYBER_CITY) CYBER_CITY = cyberCity();
  const now = performance.now() / 1000,
    base = H * 0.46;
  const fg = ctx.createLinearGradient(0, base - H * 0.3, 0, base + 20);
  fg.addColorStop(0, 'rgba(255,47,214,0)');
  fg.addColorStop(1, `rgba(255,47,214,${0.18 + 0.15 * pulse})`);
  ctx.fillStyle = fg;
  ctx.fillRect(0, base - H * 0.3, W, H * 0.3 + 20);
  let bands = null;
  if (inGame && analyser && freqData) {
    analyser.getByteFrequencyData(freqData);
    bands = freqData;
  }
  CYBER_CITY.forEach((bl, L) => {
    const shade = ['#0d0826', '#0a061d', '#060313'][L];
    for (let i = 0; i < bl.length; i++) {
      const b = bl[i],
        x = b.x * W,
        w = b.w * W,
        h = b.h * H * (1 + L * 0.25),
        y = base + L * H * 0.03 - h;
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h + H);
      const lvl = bands ? bands[(i * 3 + L * 5) % 48] / 255 : 0.4 + 0.3 * Math.sin(now * 0.7 + i);
      const cols = Math.max(2, Math.floor(w / 9)),
        rows = Math.floor(h / 12);
      for (let cx = 0; cx < cols; cx++)
        for (let ry = 0; ry < rows; ry++) {
          const seed = ((i * 131 + cx * 17 + ry * 7 + L * 999) % 97) / 97;
          if (seed > 0.35 + 0.45 * (1 - lvl)) continue;
          ctx.fillStyle = seed < 0.2 ? th.lanes[(i + L) % 4] + '' : '#ffe9a8';
          ctx.globalAlpha = (0.35 + 0.5 * lvl) * (L === 2 ? 1 : 0.6);
          ctx.fillRect(
            x + 3 + (cx * (w - 6)) / cols,
            y + 6 + ry * 12,
            Math.max(2, (w - 6) / cols - 3),
            5
          );
        }
      ctx.globalAlpha = 1;
      if (b.sign >= 0 && L === 2) {
        const sc = th.lanes[b.sign],
          sy = y + 14,
          flick = Math.sin(now * 9 + i * 3) > -0.85;
        ctx.save();
        ctx.shadowColor = sc;
        ctx.shadowBlur = flick ? 16 : 0;
        ctx.strokeStyle = sc;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, sy, w - 8, 18);
        ctx.fillStyle = flick ? sc : '#333';
        ctx.font = `13px 'Do Hyeon', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(['소리', 'RUSH', '24H', '♪♪'][b.sign], x + w / 2, sy + 10);
        ctx.restore();
      }
    }
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, base + H * 0.06, W, H);
  ctx.clip();
  ctx.fillStyle = '#05020f';
  ctx.fillRect(0, base + H * 0.06, W, H);
  ctx.strokeStyle = th.edge;
  ctx.lineWidth = 1;
  const sc = (now * (0.7 + speedBoost * 40)) % 1,
    top = base + H * 0.06;
  for (let i = 0; i < 12; i++) {
    const z = i + 1 - sc,
      y = top + (H - top) * (1 / (z * 0.55 + 0.45) - 0.45) * 0.9;
    if (y < top) continue;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let i = -10; i <= 10; i++) {
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * W * 0.02, top);
    ctx.lineTo(W / 2 + i * W * 0.3, H);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  drawAmbient(th, dt, speedBoost, pulse);
}
function drawNoteJade(x, y, r, c) {
  ctx.shadowColor = '#ffcc33';
  ctx.shadowBlur = 16;
  const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.25, r * 0.1, 0, 0, r);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.4, c);
  gr.addColorStop(1, hexA(c, 0.85));
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.65, 0, 0, 6.283);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = '#ffcc33';
  ctx.stroke();
  ctx.fillStyle = '#2a0505';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.28, r * 0.18, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function drawNoteHolo(x, y, r, c) {
  ctx.scale(1, 0.7);
  ctx.shadowColor = c;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = hexA(c, 0.35);
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = c;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffffcc';
  for (let k = -2; k <= 2; k++) ctx.fillRect(-r * 0.55, k * r * 0.22 - 1, r * 1.1, 1.5);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.18, 0, 6.283);
  ctx.fill();
}
function drawAmbientExtra(P, p, dt, speedBoost) {
  if (P === 'confetti') {
    p.y += (0.03 + 0.04 * p.s + speedBoost * 0.5) * dt;
    p.a += dt * (2 + p.v * 4);
    if (p.y > 1) {
      p.y -= 1;
      p.x = Math.random();
    }
    ctx.save();
    ctx.translate((p.x + Math.sin(p.a * 0.5) * 0.02) * W, p.y * H);
    ctx.rotate(p.a);
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = ['#ff8ad8', '#ffe36e', '#7ef0c8', '#8ac8ff'][Math.floor(p.v * 4)];
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
    return true;
  }
  if (P === 'gold') {
    p.y -= (0.01 + 0.02 * p.s + speedBoost * 0.4) * dt;
    p.a += dt * 2;
    if (p.y < 0) {
      p.y += 1;
      p.x = Math.random();
    }
    ctx.globalAlpha = (0.4 + 0.6 * Math.abs(Math.sin(p.a * 2))) * 0.8;
    ctx.fillStyle = p.v > 0.5 ? '#ffd966' : '#ff9a3d';
    const r = 1 + p.s * 2;
    ctx.beginPath();
    ctx.arc((p.x + Math.sin(p.a) * 0.01) * W, p.y * H, r, 0, 6.283);
    ctx.fill();
    return true;
  }
  if (P === 'rain') {
    p.y += (0.9 + p.s * 0.6 + speedBoost * 3) * dt;
    if (p.y > 1) {
      p.y -= 1;
      p.x = Math.random();
    }
    const x = p.x * W - p.y * H * 0.15,
      y = p.y * H;
    ctx.globalAlpha = 0.25 + 0.35 * p.v;
    ctx.strokeStyle = p.v > 0.85 ? '#ff2fd6' : '#8fd8ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 16 + p.s * 10);
    ctx.stroke();
    return true;
  }
  return false;
}
let legendFx = [];
function triggerFx(kind, data) {
  const th = curTheme();
  if (!th.fx) return;
  const type = th.fx[kind];
  if (!type) return;
  BG3D.trigger(kind, data);
  if (kind === 'od') return;
  if (BG3D.active() && (type === 'dragon' || type === 'warp' || type === 'city')) {
    if (type === 'dragon' && ac) SFX.gong && SFX.gong();
    return;
  }
  legendFx.push({
    type,
    t0: performance.now() / 1000,
    data: data || {},
  });
  if (type === 'dragon' && ac) SFX.gong && SFX.gong();
}
function drawLegendFx(th, g) {
  const now = performance.now() / 1000;
  legendFx = legendFx.filter((f) => now - f.t0 < 3.4);
  for (const f of legendFx) {
    const k = now - f.t0;
    if (f.type === 'dragon') drawDragonFly(th, k / 3.2);
    else if (f.type === 'city') drawSearchlights(th, k / 3);
    else if (f.type === 'warp') drawWarp(th, k / 2.6);
    else if (f.type === 'fireworks') drawFireworks(f, k);
    else if (f.type === 'drones') drawDrones(th, f, k / 2.6);
    else if (f.type === 'comets') drawComets(th, f, k / 2.4);
    else drawEpicFever(f, k);
  }
}
const DRAGON_IMG = new Image();
DRAGON_IMG.src = 'img/dragon_sprite.webp';
function drawDragonFly(th, p) {
  if (p > 1 || !DRAGON_IMG.complete || !DRAGON_IMG.naturalWidth) return;
  const fw = 640,
    fh = 260,
    f = Math.floor(performance.now() / 90) % 6;
  const w = W * 1.25,
    h = (w * fh) / fw,
    x = -w + p * (W + w * 1.1),
    y = H * 0.13 + Math.sin(p * 5) * H * 0.04;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - p) * 5, p * 8);
  const gl = dragonGlow(),
    pad = 28;
  if (gl)
    ctx.drawImage(
      gl,
      f * (fw + pad * 2),
      0,
      fw + pad * 2,
      fh + pad * 2,
      x - (pad * w) / fw,
      y - (pad * w) / fw,
      (w * (fw + pad * 2)) / fw,
      (h * (fh + pad * 2)) / fh
    );
  else ctx.drawImage(DRAGON_IMG, f * fw, 0, fw, fh, x, y, w, h);
  ctx.restore();
}
let DRAGON_GLOW = null;
function dragonGlow() {
  if (DRAGON_GLOW || !DRAGON_IMG.complete || !DRAGON_IMG.naturalWidth) return DRAGON_GLOW;
  const fw = 640,
    fh = 260,
    pad = 28,
    c = document.createElement('canvas');
  c.width = (fw + pad * 2) * 6;
  c.height = fh + pad * 2;
  const x = c.getContext('2d');
  x.shadowColor = '#ffb300';
  x.shadowBlur = 24;
  for (let f = 0; f < 6; f++)
    x.drawImage(DRAGON_IMG, f * fw, 0, fw, fh, f * (fw + pad * 2) + pad, pad, fw, fh);
  return (DRAGON_GLOW = c);
}
function drawSearchlights(th, p) {
  if (p > 1) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, (1 - p) * 3, p * 5);
  for (let i = 0; i < 3; i++) {
    const bx = W * (0.2 + i * 0.3),
      by = H,
      ang = -Math.PI / 2 + Math.sin(p * 6 + i * 2) * 0.6;
    const len = H * 1.1,
      w = 0.09;
    const gr = ctx.createLinearGradient(bx, by, bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
    gr.addColorStop(0, hexA(th.lanes[i], 0.5));
    gr.addColorStop(1, hexA(th.lanes[i], 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang - w) * len, by + Math.sin(ang - w) * len);
    ctx.lineTo(bx + Math.cos(ang + w) * len, by + Math.sin(ang + w) * len);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - p) * 3) * (Math.sin(p * 60) > 0 ? 1 : 0.6);
  ctx.font = `${Math.round(W * 0.16)}px 'Do Hyeon', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = hexA(th.lanes[0], 0.35);
  ctx.fillText('소리', W / 2 + 3, H * 0.36);
  ctx.fillStyle = hexA(th.lanes[2], 0.35);
  ctx.fillText('소리', W / 2 - 3, H * 0.36);
  ctx.restore();
}
function drawWarp(th, p) {
  if (p > 1) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - p) * 3, p * 5);
  ctx.lineCap = 'round';
  const cx = W / 2,
    cy = H * 0.3,
    r = mulberry32(9);
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.283,
      sp = 0.3 + r() * 0.7,
      d0 = (p * 2 * sp + r()) % 1,
      d1 = Math.min(1, d0 + 0.08 + sp * 0.1);
    const R = Math.max(W, H);
    ctx.strokeStyle = r() > 0.7 ? th.lanes[i % 4] : '#ffffff';
    ctx.lineWidth = 1 + d0 * 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * d0 * d0 * R, cy + Math.sin(a) * d0 * d0 * R);
    ctx.lineTo(cx + Math.cos(a) * d1 * d1 * R, cy + Math.sin(a) * d1 * d1 * R);
    ctx.stroke();
  }
  ctx.restore();
}
function drawFireworks(f, k) {
  if (!f.data.done) {
    f.data.done = true;
    const r = mulberry32(Math.floor(f.t0 * 1000));
    for (let b = 0; b < 3; b++) {
      const bx = W * (0.2 + r() * 0.6),
        by = H * (0.12 + r() * 0.2),
        col = ['#ffcc33', '#ff4040', '#ffe9a0'][b];
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * 6.283,
          sp = 140 + r() * 120;
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          life: 1 + r() * 0.5,
          c: col,
          shape: 'gold',
        });
      }
    }
    if (ac) SFX.arp([84, 88, 91], 0.09, 0.06);
  }
}
const DIGITS = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
};
function drawDrones(th, f, p) {
  if (p > 1) return;
  const txt = String(f.data.combo || 100),
    cell = Math.min(W / (txt.length * 4 + 1), 22),
    ox = W / 2 - (txt.length * 4 * cell) / 2,
    oy = H * 0.18;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - p) * 3, p * 4);
  [...txt].forEach((ch, ci) =>
    DIGITS[ch].forEach((row, ry) =>
      [...row].forEach((v, cx) => {
        if (v !== '1') return;
        const tx = ox + (ci * 4 + cx) * cell,
          ty = oy + ry * cell,
          k = Math.min(1, p * 2.5);
        const sx = W / 2 + Math.sin(ci * 5 + cx * 3 + ry) * W * 0.5,
          sy = H * 0.9;
        const x = sx + (tx - sx) * k,
          y = sy + (ty - sy) * k;
        const dc = th.lanes[(ci + ry) % 4],
          gd = cell * 0.28 * 2 + 22;
        ctx.drawImage(glowSpr(dc, 'dot'), x - gd / 2, y - gd / 2, gd, gd);
        ctx.fillStyle = dc;
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.28, 0, 6.283);
        ctx.fill();
      })
    )
  );
  ctx.shadowBlur = 0;
  ctx.font = `9px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText('COMBO', W / 2, oy + 6 * cell);
  ctx.restore();
}
function drawComets(th, f, p) {
  if (p > 1) return;
  const r = mulberry32(Math.floor(f.t0 * 100));
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const d = r() * 0.4,
      q = (p - d) / 0.6;
    if (q < 0 || q > 1) continue;
    const sx = W * (0.1 + r() * 0.9),
      sy = -20,
      ex = sx - W * 0.6,
      ey = H * 0.6;
    const x = sx + (ex - sx) * q,
      y = sy + (ey - sy) * q,
      c = th.lanes[i % 4];
    const gr = ctx.createLinearGradient(x, y, x + W * 0.18, y - H * 0.18);
    gr.addColorStop(0, c);
    gr.addColorStop(1, hexA(c, 0));
    ctx.strokeStyle = gr;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + W * 0.18, y - H * 0.18);
    ctx.stroke();
    ctx.drawImage(glowSpr(c, 'dot'), x - 20, y - 20, 40, 40);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}
function drawOdFx(th, g) {
  const type = th.fx && th.fx.od;
  if (!type) return;
  const now = performance.now() / 1000;
  if (type === 'firestorm') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const side of [0, 1]) {
      const bx = side ? W : 0;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(bx, H);
        for (let y = H; y > H * 0.25; y -= 10) {
          const amp = ((H - y) / H) * W * 0.2;
          ctx.lineTo(
            bx + (side ? -1 : 1) * (amp * (0.7 + 0.5 * Math.sin(y / 22 + now * (6 + k) + k)) + 10),
            y
          );
        }
        ctx.lineTo(bx, H * 0.25);
        ctx.closePath();
        const fg = ctx.createLinearGradient(0, H * 0.25, 0, H);
        fg.addColorStop(0, 'rgba(255,120,20,0)');
        fg.addColorStop(
          1,
          ['rgba(255,80,20,0.35)', 'rgba(255,170,40,0.3)', 'rgba(255,230,120,0.25)'][k]
        );
        ctx.fillStyle = fg;
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (type === 'glitch') {
    if (Math.random() < 0.35) {
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const y = Math.random() * H,
          h = 4 + Math.random() * 22,
          dx = (Math.random() - 0.5) * 30;
        try {
          ctx.drawImage(cv, 0, y * DPR, cv.width, h * DPR, dx, y, W, h);
        } catch (e) {}
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,47,214,0.06)';
    ctx.fillRect(3, 0, W, H);
    ctx.fillStyle = 'rgba(0,255,213,0.06)';
    ctx.fillRect(-3, 0, W, H);
    ctx.restore();
    drawHangulRain(1 / 60);
  } else if (type === 'blackhole' && !BG3D.active()) {
    const cx = W / 2,
      cy = H * 0.22,
      R = Math.min(W, H) * 0.1;
    ctx.save();
    const halo = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 3.2);
    halo.addColorStop(0, 'rgba(255,170,90,0.45)');
    halo.addColorStop(0.4, 'rgba(184,107,255,0.25)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.8);
    ctx.lineWidth = R * 0.35;
    const ring = ctx.createLinearGradient(-R * 2, 0, R * 2, 0);
    ring.addColorStop(0, '#ffb35a');
    ring.addColorStop(0.5, '#fff1c9');
    ring.addColorStop(1, '#b86bff');
    ctx.strokeStyle = ring;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 1.9, R * 0.55, 0, 0, 6.283);
    ctx.stroke();
    ctx.rotate(-now * 0.8);
    ctx.fillStyle = '#000';
    ctx.shadowColor = '#ffb35a';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, 6.283);
    ctx.fill();
    ctx.restore();
    if (particles.length < 380) {
      const a = Math.random() * 6.283,
        d = Math.max(W, H) * 0.6;
      particles.push({
        x: cx + Math.cos(a) * d,
        y: cy + Math.sin(a) * d * 0.5,
        vx: -Math.cos(a) * 260,
        vy: -Math.sin(a) * 130 - 0,
        life: 1.2,
        c: Math.random() < 0.5 ? '#ffd9a0' : '#c9a6ff',
        shape: 'star',
        nograv: true,
      });
    }
  }
}
function drawParticleShape(p) {
  const s = p.shape;
  if (s && s[0] === 's' && s[1] === 'k') {
    drawSkinParticle(p, s);
    return;
  }
  if (s === 'petal') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.life * 8);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3.2, 0, 0, 6.283);
    ctx.fill();
    ctx.restore();
  } else if (s === 'pixel') {
    ctx.fillStyle = p.c;
    ctx.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, 6, 6);
  } else if (s === 'flame') {
    const r = 3 + p.life * 6;
    ctx.drawImage(glowSpr(p.c, 'flame'), p.x - r, p.y - r, r * 2, r * 2);
  } else if (s === '__flameOld') {
    const r = 3 + p.life * 6;
    const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    gr.addColorStop(0, '#fff3b0');
    gr.addColorStop(0.5, p.c);
    gr.addColorStop(1, hexA(p.c, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 6.283);
    ctx.fill();
  } else if (s === 'gold') {
    ctx.drawImage(glowSpr(p.c, 'dot'), p.x - 10, p.y - 10, 20, 20);
  } else if (s === 'glitch') {
    ctx.fillStyle = p.c;
    ctx.fillRect(p.x - 6, p.y - 1.5, 12 + Math.random() * 10, 3);
  } else if (s === 'star') {
    ctx.fillStyle = p.c;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.life * 5);
    ctx.fillRect(-4, -1, 8, 2);
    ctx.fillRect(-1, -4, 2, 8);
    ctx.restore();
  } else {
    ctx.fillStyle = p.c;
    ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
  }
}
const ALIEN = [
  ['..#..#..', '...##...', '.######.', '##.##.##', '########', '.#....#.', '#.#..#.#'],
  ['..#..#..', '#..##..#', '#.####.#', '###..###', '########', '..#..#..', '.#....#.'],
];
function drawInvaders(t, pulse, hor, inGame) {
  const spb = (inGame && song && song.spb) || MENU_SPB,
    step = Math.max(0, Math.floor(t / spb));
  const frame = step % 2,
    dir = Math.floor(step / 6) % 2 ? -1 : 1,
    off = ((step % 6) - 3) * dir * 4;
  const px = Math.max(2, Math.round(W / 150)),
    cols = 6,
    rows = 2,
    gw = 11 * px;
  const ox = W / 2 - (cols * gw) / 2 + off,
    oy = hor - rows * 9 * px - H * (inGame ? 0.035 : 0.06);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = ['#55ffff', '#ff55ff'][r];
      ctx.globalAlpha = 0.75 + 0.25 * pulse;
      const A = ALIEN[frame];
      for (let y = 0; y < A.length; y++)
        for (let x = 0; x < 8; x++)
          if (A[y][x] === '#')
            ctx.fillRect(
              Math.round(ox + c * gw + x * px),
              Math.round(oy + r * 9 * px + y * px),
              px,
              px
            );
    }
  ctx.globalAlpha = 1;
}
const CRACKS = Array.from(
  {
    length: 7,
  },
  (_, i) => {
    const r = mulberry32(i * 91 + 5);
    return {
      z: i / 7,
      pts: Array.from(
        {
          length: 7,
        },
        (_, k) => [-0.5 + k * (4 / 6) + (r() - 0.5) * 0.3, (r() - 0.5) * 0.035]
      ),
    };
  }
);
function drawLavaCracks(g, t) {
  const sc = (t * 0.25) % 1;
  ctx.save();
  ctx.lineCap = 'round';
  for (const c of CRACKS) {
    let z = (c.z - sc + 1) % 1;
    if (z < 0.03) continue;
    ctx.beginPath();
    c.pts.forEach(([ln, dz], k) => {
      const p = proj(ln, z + dz, g);
      k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    });
    const a = (1 - z) * (0.5 + 0.5 * Math.sin(performance.now() / 200 + c.z * 10));
    ctx.strokeStyle = `rgba(255,120,20,${0.25 * a})`;
    ctx.lineWidth = 7 * (1.2 - z);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,220,120,${0.7 * a})`;
    ctx.lineWidth = 2 * (1.2 - z);
    ctx.stroke();
  }
  ctx.restore();
}
const HANGUL_RAIN = Array.from(
  {
    length: 22,
  },
  (_, i) => ({
    x: (i + 0.5) / 22,
    y: Math.random(),
    v: 0.4 + Math.random() * 0.8,
  })
);
const HANGUL_CH = '소리러시노래네온빛밤꿈별하늘바람음악리듬'.split('');
function drawHangulRain(dt) {
  ctx.save();
  ctx.font = `15px 'Do Hyeon', sans-serif`;
  ctx.textAlign = 'center';
  for (const col of HANGUL_RAIN) {
    col.y += col.v * dt * 0.5;
    if (col.y > 1.2) {
      col.y = -0.2;
      col.v = 0.4 + Math.random() * 0.8;
    }
    for (let k = 0; k < 8; k++) {
      const y = (col.y - k * 0.035) * H;
      if (y < 0 || y > H) continue;
      ctx.globalAlpha = k === 0 ? 0.95 : 0.55 - k * 0.06;
      ctx.fillStyle = k === 0 ? '#e6fffb' : '#00ffd5';
      ctx.fillText(
        HANGUL_CH[(Math.floor(col.y * 40) + k * 3 + Math.floor(col.x * 50)) % HANGUL_CH.length],
        col.x * W,
        y
      );
    }
  }
  ctx.restore();
}
function drawEpicFever(f, k) {
  if (vidOn && f.type === 'eruption') return;
  if (f.type === 'petalstorm') {
    if (!f.data.done) {
      f.data.done = true;
      for (let i = 0; i < 90; i++)
        particles.push({
          x: -20 - Math.random() * W * 0.5,
          y: Math.random() * H * 0.8,
          vx: 260 + Math.random() * 260,
          vy: -40 + Math.random() * 80,
          life: 2 + Math.random(),
          c: ['#ffc2d9', '#ff8fbc', '#fff0f6'][i % 3],
          shape: 'petal',
          nograv: true,
        });
    }
  } else if (f.type === 'eruption') {
    if (k < 2.6 && Math.random() < 0.9) {
      const vx = W * 0.16,
        vy = ((g0) => g0.hor - H * 0.06)(geo());
      for (let i = 0; i < 4; i++)
        particles.push({
          x: vx + (Math.random() - 0.5) * 10,
          y: vy,
          vx: (Math.random() - 0.5) * 200,
          vy: -200 - Math.random() * 130,
          life: 1.1,
          c: ['#ffd84a', '#ff6a1f', '#ff3b1f'][i % 3],
          shape: 'gold',
        });
    }
  } else if (f.type === 'invaders') {
    if (!f.data.done) {
      f.data.done = true;
      for (let i = 0; i < 40; i++)
        particles.push({
          x: Math.random() * W,
          y: H * 0.12 + Math.random() * H * 0.1,
          vx: (Math.random() - 0.5) * 300,
          vy: -100 - Math.random() * 200,
          life: 1.4,
          c: ['#55ffff', '#ff55ff', '#ffff55'][i % 3],
          shape: 'pixel',
        });
    }
  }
}
function drawSkinParticle(p, s) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = p.c;
  ctx.strokeStyle = p.c;
  if (s === 'skStar') {
    ctx.rotate(p.life * 4);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 2.4 : 6,
        a = (i * Math.PI) / 5 - Math.PI / 2;
      i
        ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (s === 'skHeart') {
    ctx.scale(0.55, 0.55);
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-10, -4, -5, -11, 0, -5);
    ctx.bezierCurveTo(5, -11, 10, -4, 0, 4);
    ctx.fill();
  } else if (s === 'skBolt') {
    ctx.drawImage(glowSpr(p.c, 'dot'), -12, -12, 24, 24);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-2, -3);
    ctx.lineTo(1, 2);
    ctx.lineTo(8, -1);
    ctx.stroke();
  } else if (s === 'skFirework') {
    const sp = Math.hypot(p.vx, p.vy) || 1;
    ctx.globalAlpha *= Math.min(1, p.life * 2.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo((-p.vx / sp) * 12, (-p.vy / sp) * 12);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-1.5, -1.5, 3, 3);
  } else {
    ctx.drawImage(glowSpr(p.c, 'dot'), -13, -13, 26, 26);
  }
  ctx.restore();
}
