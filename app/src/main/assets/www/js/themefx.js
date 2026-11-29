const LEG_FONT_PICK = {
  naga: 'A',
  siber: 'A',
  galaksi: 'A',
};
const LEG_FONTS = {
  naga: {
    A: "'FxCinzel'",
    B: "'FxMarcellus'",
  },
  siber: {
    A: "'FxAudiowide'",
    B: "'FxRusso'",
  },
  galaksi: {
    A: "'FxExo'",
    B: "'FxOxanium'",
  },
};
const legFont = (id) => LEG_FONTS[id][LEG_FONT_PICK[id]];
const FXF = {
  term: "'FxTerm'",
  sakura: "'FxSakura'",
  metal: "'FxMetal'",
  ice: "'FxIce'",
  ocean: "'FxOcean'",
  body: "'Do Hyeon', sans-serif",
};
(function loadFxFonts() {
  const files = {
    FxCinzel: 'cinzel',
    FxMarcellus: 'marcellus',
    FxAudiowide: 'audiowide',
    FxRusso: 'russo',
    FxExo: 'exo',
    FxOxanium: 'oxanium',
    FxTerm: 'term',
    FxSakura: 'sakura',
    FxMetal: 'metal',
    FxIce: 'ice',
    FxOcean: 'ocean',
  };
  if (!window.FontFace) return;
  for (const [fam, f] of Object.entries(files)) {
    const ff = new FontFace(fam, `url(fonts/fx/${f}.woff2)`);
    ff.load()
      .then((x) => document.fonts.add(x))
      .catch(() => {});
  }
})();
const fxRand = (a, b) => a + Math.random() * (b - a);
const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const VID_FILTER = {
  neon: 'saturate(1.2) contrast(1.05)',
  mint: 'hue-rotate(12deg) saturate(1.1)',
  senja: 'sepia(.25) saturate(1.25) hue-rotate(-8deg)',
  monokrom: 'grayscale(1) contrast(1.15)',
  permen: 'saturate(1.3) brightness(1.05)',
  salju: 'saturate(.85) brightness(1.08) hue-rotate(12deg)',
  samudra: 'hue-rotate(-10deg) saturate(1.2)',
  sakura: 'saturate(1.05) sepia(.18) hue-rotate(-12deg) brightness(1.04) contrast(.95)',
  retro: 'contrast(1.15) saturate(1.3)',
  inferno: 'sepia(.35) saturate(1.5) hue-rotate(-18deg) contrast(1.08)',
  naga: 'sepia(.2) saturate(1.2) hue-rotate(-10deg)',
  siber: 'saturate(1.3) contrast(1.1) hue-rotate(8deg)',
  galaksi: 'saturate(1.15) hue-rotate(10deg) brightness(.95)',
};
let vidFilterKey = '';
const vfx = {
  petals: [],
  embers: [],
  vhs: -1,
  cracks: null,
  rings: [],
  tear: 0,
  lastPulse: 0,
  small: null,
};
function vidRect() {
  const vw = bgv.videoWidth || 16,
    vh = bgv.videoHeight || 9,
    s = Math.max(W / vw, H / vh);
  return {
    x: (W - vw * s) / 2,
    y: (H - vh * s) / 2,
    w: vw * s,
    h: vh * s,
    vw,
    vh,
  };
}
function drawVideoFx(th, t, pulse, dt, g) {
  const id = th.id,
    fv = fever(),
    od = odActive(),
    lowQ = profile.quality === 'low';
  if (vidFilterKey !== id) {
    vidFilterKey = id;
    bgv.style.filter = VID_FILTER[id] || '';
  }
  bgv.style.transform = `scale(${(1 + 0.012 * pulse).toFixed(4)})`;
  if (id === 'retro' && fv && !lowQ && bgv.readyState >= 2) {
    const r = vidRect(),
      sw = 72,
      sh = Math.max(8, Math.round((sw * r.vh) / r.vw));
    if (!vfx.small) {
      vfx.small = document.createElement('canvas');
    }
    const sc = vfx.small;
    if (sc.width !== sw || sc.height !== sh) {
      sc.width = sw;
      sc.height = sh;
    }
    const sx = sc.getContext('2d');
    sx.drawImage(bgv, 0, 0, sw, sh);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.filter = 'contrast(1.5) saturate(1.7)';
    ctx.drawImage(sc, r.x, r.y, r.w, r.h);
    ctx.restore();
  }
  if (
    id === 'inferno' &&
    fv &&
    (profile.quality === 'high' || profile.quality === 'ultra') &&
    bgv.readyState >= 2
  ) {
    const r = vidRect(),
      step = 14,
      now = performance.now() / 1000;
    for (let y = 0; y < H; y += step) {
      const off = Math.sin(y * 0.045 + now * 7) * 4.5,
        sy = ((y - r.y) / r.h) * r.vh,
        sh = (step / r.h) * r.vh;
      if (sy < 0 || sy > r.vh) continue;
      ctx.drawImage(bgv, 0, sy, r.vw, sh, r.x + off, y, r.w, step);
    }
  }
  const vk = th.id + '|' + Math.round(W) + '|' + Math.round(H);
  if (vfx.vigKey !== vk) {
    vfx.vigKey = vk;
    const c = vfx.vig || (vfx.vig = document.createElement('canvas'));
    c.width = Math.max(2, Math.round(W / 3));
    c.height = Math.max(2, Math.round(H / 3));
    const x = c.getContext('2d');
    x.scale(c.width / W, c.height / H);
    x.fillStyle = `rgba(5,3,15,${th.tier === 'epic' || th.tier === 'legendary' ? 0.3 : 0.36})`;
    x.fillRect(0, 0, W, H);
    const vg = x.createRadialGradient(
      W / 2,
      H * 0.5,
      Math.min(W, H) * 0.35,
      W / 2,
      H * 0.5,
      Math.max(W, H) * 0.75
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, hexA(th.bg[0], 0.75));
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);
  }
  ctx.drawImage(vfx.vig, 0, 0, W, H);
  if (id === 'sakura') vidSakura(th, t, pulse, dt, fv, od);
  else if (id === 'retro') vidRetro(th, t, pulse, dt, fv, od);
  else if (id === 'inferno') vidInferno(th, t, pulse, dt, fv, od, g);
  else drawTierDetail(th, t, pulse, dt, g, true);
  drawEq(th, g);
}
function vidSakura(th, t, pulse, dt, fv, od) {
  const now = performance.now() / 1000;
  const gl = ctx.createLinearGradient(0, 0, 0, H * 0.5);
  gl.addColorStop(0, `rgba(255,190,215,${0.16 + (fv ? 0.14 : 0) + 0.06 * pulse})`);
  gl.addColorStop(1, 'rgba(255,190,215,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, W, H * 0.5);
  if (!SAKURA_BR) SAKURA_BR = sakuraBranches();
  ctx.save();
  ctx.strokeStyle = 'rgba(42,10,32,0.9)';
  ctx.lineCap = 'round';
  for (const b of SAKURA_BR.br) {
    ctx.lineWidth = b.w * 0.75;
    ctx.beginPath();
    ctx.moveTo(b.x * W, b.y * H * 0.75);
    ctx.lineTo(b.x2 * W, b.y2 * H * 0.75);
    ctx.stroke();
  }
  const sway = Math.sin(now * 1.2) * 1.5;
  for (const bl of SAKURA_BR.blossoms) {
    ctx.fillStyle = od ? (bl.c > 0.5 ? '#e8f6ff' : '#9fd8ff') : bl.c > 0.5 ? '#ffc2d9' : '#ff8fbc';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(
      bl.x * W + sway,
      bl.y * H * 0.75,
      bl.r * Math.min(W, H) * (0.85 + 0.1 * pulse),
      0,
      6.283
    );
    ctx.fill();
  }
  ctx.restore();
  const want = fv ? 90 : 26;
  while (vfx.petals.length < want)
    vfx.petals.push({
      x: fv ? -20 - Math.random() * W * 0.4 : Math.random() * W,
      y: Math.random() * H * (fv ? 1 : 0.3) - (fv ? 0 : 20),
      vx: fv ? fxRand(240, 420) : fxRand(-15, 25),
      vy: fv ? fxRand(-30, 60) : fxRand(30, 60),
      r: Math.random() * 6,
      s: fxRand(0.7, 1.3),
    });
  if (vfx.petals.length > want + 20) vfx.petals.length = want;
  ctx.save();
  if (od) ctx.globalCompositeOperation = 'lighter';
  vfx.petals.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.r += dt * 3;
    p.vx += Math.sin(now + p.r) * 8 * dt;
    if (p.y > H + 10 || p.x > W + 20) {
      p.x = fv ? -20 : Math.random() * W;
      p.y = fv ? Math.random() * H : -10;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.scale(p.s, p.s);
    if (od) ctx.drawImage(glowSpr('#9fd8ff', 'dot'), -11, -11, 22, 22);
    ctx.fillStyle = od ? 'rgba(200,235,255,0.9)' : 'rgba(255,190,215,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3.2, 0, 0, 6.283);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
  if (fv) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bg = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, H * 0.7);
    bg.addColorStop(0, `rgba(255,150,200,${0.12 + 0.08 * pulse})`);
    bg.addColorStop(1, 'rgba(255,150,200,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
function vidRetro(th, t, pulse, dt, fv, od) {
  if (pulse > 0.93 && vfx.lastPulse <= 0.93 && Math.random() < 0.35) vfx.vhs = 0;
  vfx.lastPulse = pulse;
  if (vfx.vhs >= 0) {
    vfx.vhs += dt;
    const k = vfx.vhs / 0.35,
      y = H * (0.15 + k * 0.8);
    if (k > 1) vfx.vhs = -1;
    else {
      ctx.save();
      ctx.globalAlpha = 0.55 * (1 - k);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = Math.random() < 0.5 ? '#ffffff' : '#9a9aff';
        ctx.fillRect(Math.random() * W, y + Math.random() * 14, 6 + Math.random() * 40, 1.5);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y, W, 14);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,0,80,0.05)';
  ctx.fillRect(0, 0, 3, H);
  ctx.fillStyle = 'rgba(0,200,255,0.05)';
  ctx.fillRect(W - 3, 0, 3, H);
  ctx.restore();
  if (fv) drawInvaders(t, pulse, H * 0.25, true);
  if (od) {
    if (Math.random() < 0.06) vfx.tear = 0.18;
    if (vfx.tear > 0) {
      vfx.tear -= dt;
      ctx.save();
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(0, Math.random() * H, W, 10 + Math.random() * 50);
      ctx.restore();
    }
  }
}
function vidInferno(th, t, pulse, dt, fv, od, g) {
  const now = performance.now() / 1000;
  const lg = ctx.createLinearGradient(0, H, 0, H * 0.55);
  lg.addColorStop(0, `rgba(255,80,10,${0.35 + 0.15 * pulse + (fv ? 0.15 : 0)})`);
  lg.addColorStop(1, 'rgba(255,80,10,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
  const want = fv ? 70 : 30;
  while (vfx.embers.length < want)
    vfx.embers.push({
      x: Math.random() * W,
      y: H + Math.random() * 40,
      v: fxRand(40, 110),
      w: Math.random() * 6,
      s: fxRand(1, 2.6),
    });
  if (vfx.embers.length > want + 10) vfx.embers.length = want;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  vfx.embers.forEach((e) => {
    e.y -= e.v * dt;
    e.x += Math.sin(now * 2 + e.w) * 20 * dt;
    if (e.y < -10) {
      e.y = H + 10;
      e.x = Math.random() * W;
    }
    const a = clamp01(e.y / H);
    ctx.fillStyle = `rgba(255,${120 + Math.floor(a * 100)},40,${0.5 + 0.5 * a})`;
    ctx.fillRect(e.x, e.y, e.s, e.s);
  });
  ctx.restore();
  if (fv) {
    if (!vfx.cracks)
      vfx.cracks = Array.from(
        {
          length: 8,
        },
        (_, i) => {
          const side = i % 4,
            pts = [];
          let x = side === 0 ? 0 : side === 1 ? W : Math.random() * W,
            y = side < 2 ? Math.random() * H : side === 2 ? 0 : H;
          const ang =
            side === 0 ? 0 : side === 1 ? Math.PI : side === 2 ? Math.PI / 2 : -Math.PI / 2;
          for (let k = 0; k < 9; k++) {
            pts.push([x, y]);
            const a = ang + (Math.random() - 0.5) * 1.2;
            x += Math.cos(a) * W * 0.05;
            y += Math.sin(a) * W * 0.05;
          }
          return pts;
        }
      );
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    vfx.cracks.forEach((pts) => {
      ctx.beginPath();
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = `rgba(255,90,10,${0.35 + 0.25 * pulse})`;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,220,120,${0.6 + 0.3 * pulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.restore();
    if (Math.random() < 0.8)
      for (const sx of [0, W])
        particles.push({
          x: sx + (sx ? -10 : 10),
          y: H - 10,
          vx: (sx ? -1 : 1) * fxRand(60, 200),
          vy: -fxRand(200, 420),
          life: 0.9,
          c: ['#ffd84a', '#ff6a1f', '#ff3b1f'][Math.floor(Math.random() * 3)],
          shape: 'flame',
        });
  } else vfx.cracks = null;
  if (od) {
    ctx.fillStyle = `rgba(255,30,0,${0.08 + 0.12 * pulse})`;
    ctx.fillRect(0, 0, W, H);
  }
  drawShockRings(dt);
}
function drawShockRings(dt) {
  if (!vfx.rings.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  vfx.rings = vfx.rings.filter((r) => (r.k += dt * 2.2) < 1);
  vfx.rings.forEach((r) => {
    ctx.strokeStyle = `rgba(255,${150 + Math.floor(r.k * 80)},60,${1 - r.k})`;
    ctx.lineWidth = 6 * (1 - r.k) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10 + r.k * W * 0.45, 0, 6.283);
    ctx.stroke();
  });
  ctx.restore();
}
function themePerfectHook(lane) {
  const th = curTheme();
  if (th.id === 'inferno' && odActive() && vfx.rings.length < 6) {
    const p = proj(lane, 0, geo());
    vfx.rings.push({
      x: p.x,
      y: p.y,
      k: 0,
    });
  }
}
const tierFx = {
  bubbles: [],
  candies: [],
  snow: [],
  flash: 0,
  wave: -1,
  scratch: 0,
};
function drawTierDetail(th, t, pulse, dt, g, onVideo) {
  const id = th.id,
    fv = state === 'play' && fever(),
    now = performance.now() / 1000,
    hor = g.hor || H * 0.25;
  if (id === 'neon') {
    if (!onVideo) {
      const R = Math.min(W, H) * 0.17 * (1 + 0.05 * pulse);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,61,240,${0.25 + 0.35 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, hor - R * 0.35, R * 1.15, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
    }
    if (fv) {
      const k = (now * 2) % 1,
        y = hor + (H - hor) * k * k;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,61,240,${0.5 * (1 - k)})`;
      ctx.fillRect(0, y, W, 3);
      ctx.restore();
    }
  } else if (id === 'mint') {
    const want = fv ? 40 : 14;
    while (tierFx.bubbles.length < want)
      tierFx.bubbles.push({
        x: Math.random() * W,
        y: H + Math.random() * H * 0.3,
        r: fxRand(3, 9),
        v: fxRand(25, 60),
        pop: 0,
      });
    if (tierFx.bubbles.length > want) tierFx.bubbles.length = want;
    ctx.save();
    tierFx.bubbles.forEach((b) => {
      b.y -= b.v * dt;
      b.x += Math.sin(now * 2 + b.r) * 10 * dt;
      if (b.pop > 0) {
        b.pop -= dt * 3;
        ctx.strokeStyle = `rgba(200,255,240,${b.pop})`;
        for (let k = 0; k < 6; k++) {
          const a = k * 1.047;
          ctx.beginPath();
          ctx.moveTo(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r);
          ctx.lineTo(b.x + Math.cos(a) * b.r * 2, b.y + Math.sin(a) * b.r * 2);
          ctx.stroke();
        }
        if (b.pop <= 0) {
          b.y = H + 10;
          b.x = Math.random() * W;
        }
        return;
      }
      if (b.y < H * (fv ? 0.2 + Math.random() * 0.5 : 0.05)) {
        if (fv) b.pop = 1;
        else {
          b.y = H + 10;
          b.x = Math.random() * W;
        }
      }
      ctx.strokeStyle = 'rgba(160,255,225,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, 6.283);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.25, 0, 6.283);
      ctx.fill();
    });
    ctx.restore();
  } else if (id === 'senja') {
    ctx.save();
    for (let k = 0; k < 4; k++) {
      const x = ((now * (8 + k * 3) + k * W * 0.4) % (W * 1.6)) - W * 0.3,
        y = hor - H * (0.03 + k * 0.025);
      ctx.fillStyle = `rgba(255,${150 + k * 20},${90 + k * 15},0.22)`;
      ctx.beginPath();
      ctx.ellipse(x, y, W * 0.22, H * 0.012, 0, 0, 6.283);
      ctx.fill();
    }
    if (fv) {
      const gg = ctx.createLinearGradient(0, 0, 0, hor);
      gg.addColorStop(0, `rgba(140,60,200,${0.25 + 0.1 * pulse})`);
      gg.addColorStop(1, `rgba(255,190,80,${0.2 + 0.1 * pulse})`);
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, W, hor);
    }
    ctx.restore();
  } else if (id === 'monokrom') {
    ctx.save();
    ctx.globalAlpha = 0.07;
    for (let k = 0; k < 60; k++) {
      ctx.fillStyle = Math.random() < 0.5 ? '#fff' : '#000';
      ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (Math.random() < 0.04) tierFx.scratch = 0.12;
    if (tierFx.scratch > 0) {
      tierFx.scratch -= dt;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(W * (0.1 + Math.random() * 0.8), 0, 1, H);
    }
    if (fv) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,60,90,${0.1 + 0.08 * pulse})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  } else if (id === 'permen') {
    const want = fv ? 24 : 6;
    while (tierFx.candies.length < want)
      tierFx.candies.push({
        x: Math.random() * W,
        y: fv ? -20 - Math.random() * H * 0.5 : Math.random() * H * 0.3,
        r: fxRand(6, 12),
        a: Math.random() * 6,
        c: Math.floor(Math.random() * 4),
        v: fv ? fxRand(120, 240) : 0,
      });
    if (tierFx.candies.length > want) tierFx.candies.length = want;
    ctx.save();
    tierFx.candies.forEach((cd) => {
      cd.a += dt * 2;
      if (cd.v) {
        cd.y += cd.v * dt;
        if (cd.y > H + 20) {
          cd.y = -20;
          cd.x = Math.random() * W;
        }
      } else cd.y += Math.sin(now + cd.r) * 0.2;
      ctx.save();
      ctx.translate(cd.x, cd.y);
      ctx.rotate(cd.a);
      ctx.fillStyle = th.lanes[cd.c];
      ctx.beginPath();
      ctx.arc(0, 0, cd.r, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let a = 0; a < 12; a += 0.3) {
        const rr = (cd.r * a) / 12;
        a ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(0, 0);
      }
      ctx.stroke();
      ctx.fillStyle = th.lanes[cd.c];
      ctx.beginPath();
      ctx.moveTo(-cd.r, 0);
      ctx.lineTo(-cd.r * 1.6, -cd.r * 0.6);
      ctx.lineTo(-cd.r * 1.6, cd.r * 0.6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cd.r, 0);
      ctx.lineTo(cd.r * 1.6, -cd.r * 0.6);
      ctx.lineTo(cd.r * 1.6, cd.r * 0.6);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  } else if (id === 'salju') {
    if (fv) {
      while (tierFx.snow.length < 120)
        tierFx.snow.push({
          x: Math.random() * W * 1.4,
          y: Math.random() * H,
          v: fxRand(300, 520),
          s: fxRand(1, 3),
        });
      ctx.save();
      ctx.strokeStyle = 'rgba(235,248,255,0.7)';
      tierFx.snow.forEach((f) => {
        f.x -= f.v * 0.6 * dt;
        f.y += f.v * dt;
        if (f.y > H) {
          f.y = -10;
          f.x = Math.random() * W * 1.4;
        }
        ctx.lineWidth = f.s;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + 6, f.y - 10);
        ctx.stroke();
      });
      ctx.restore();
    } else tierFx.snow.length = 0;
    if (onVideo) {
      ctx.save();
      ctx.fillStyle = 'rgba(190,230,255,0.12)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  } else if (id === 'samudra') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) {
      const x = W * (0.1 + k * 0.2) + Math.sin(now * 0.5 + k) * W * 0.05,
        w = W * 0.06;
      const gg = ctx.createLinearGradient(0, 0, 0, H * 0.6);
      gg.addColorStop(0, `rgba(140,230,255,${0.12 + 0.06 * pulse})`);
      gg.addColorStop(1, 'rgba(140,230,255,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.3, 0);
      ctx.lineTo(x + w * 0.3, 0);
      ctx.lineTo(x + w * 1.6, H * 0.6);
      ctx.lineTo(x - w * 0.2, H * 0.6);
      ctx.fill();
    }
    ctx.restore();
    if (fv && tierFx.wave < 0 && tierFx.waveArmed !== false) {
      tierFx.wave = 0;
      tierFx.waveArmed = false;
    }
    if (!fv) tierFx.waveArmed = true;
    if (tierFx.wave >= 0) {
      tierFx.wave += dt / 1.4;
      const k = tierFx.wave;
      if (k > 1) tierFx.wave = -1;
      else {
        const x0 = -W * 0.4 + k * W * 1.8;
        ctx.save();
        ctx.fillStyle = 'rgba(120,220,255,0.28)';
        ctx.beginPath();
        ctx.moveTo(x0 - W * 0.6, H);
        for (let y = H; y >= 0; y -= 20) ctx.lineTo(x0 + Math.sin(y * 0.02 + k * 8) * 30, y);
        ctx.lineTo(x0 - W * 0.6, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let y = H; y >= 0; y -= 20) ctx.lineTo(x0 + Math.sin(y * 0.02 + k * 8) * 30, y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}
const ptsCache = {};
function textPts(text, font, step) {
  const key = text + '|' + font + '|' + step;
  if (ptsCache[key]) return ptsCache[key];
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  x.font = font;
  const w = Math.ceil(x.measureText(text).width) + 20,
    h = Math.ceil(parseInt(font) * 1.6) + 10;
  c.width = w;
  c.height = h;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#fff';
  x.fillText(text, w / 2, h / 2);
  const d = x.getImageData(0, 0, w, h).data,
    out = [];
  for (let y = 0; y < h; y += step)
    for (let xx = 0; xx < w; xx += step)
      if (d[(y * w + xx) * 4 + 3] > 120) out.push([xx - w / 2, y - h / 2]);
  return (ptsCache[key] = out);
}
function fitFont(text, family, size, maxW) {
  ctx.font = `${size}px ${family}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) size = Math.floor((size * maxW) / w);
  return size;
}
const BN_STYLE = {
  naga: {
    font: legFont('naga'),
    size: 58,
    sub: FXF.body,
    subSize: 17,
    subCol: '#ffe7a0',
    fill: ['#fff6c8', '#ffc23a', '#b8650a'],
    stroke: '#3a0804',
    glow: '#ffb300',
    anim: 'brush',
    fx: 'gold',
  },
  siber: {
    font: legFont('siber'),
    size: 50,
    sub: FXF.body,
    subSize: 17,
    subCol: '#bffff4',
    fill: ['#ff9ff0', '#ff2fd6'],
    stroke: '#00ffd5',
    glow: '#ff2fd6',
    anim: 'neon',
    fx: 'neon',
  },
  galaksi: {
    font: legFont('galaksi'),
    size: 54,
    sub: FXF.body,
    subSize: 17,
    subCol: '#dff2ff',
    fill: ['#ffffff', '#9fe6ff', '#b98cff'],
    stroke: '#1a0b40',
    glow: '#6bd0ff',
    anim: 'stars',
    fx: 'chrome',
  },
  sakura: {
    font: FXF.sakura,
    size: 58,
    sub: FXF.sakura,
    subSize: 17,
    fill: ['#ffffff', '#ffc2d9', '#ff6fa8'],
    stroke: '#7a1846',
    glow: '#ff8fbc',
    anim: 'petals',
  },
  retro: {
    font: FONT,
    size: 30,
    sub: FONT,
    subSize: 8,
    fill: ['#ffff55', '#ff55ff'],
    stroke: '#000000',
    glow: '#ff55ff',
    anim: 'blocks',
  },
  inferno: {
    font: FXF.metal,
    size: 62,
    sub: FXF.metal,
    subSize: 18,
    fill: ['#fff3b0', '#ff6a1f', '#7a1200'],
    stroke: '#2a0400',
    glow: '#ff4a10',
    anim: 'forge',
  },
  salju: {
    font: FXF.ice,
    size: 50,
    sub: FXF.ice,
    subSize: 14,
    fill: ['#ffffff', '#bfe8ff', '#6fb8ff'],
    stroke: '#0b2448',
    glow: '#9fd8ff',
    anim: 'ice',
  },
  samudra: {
    font: FXF.ocean,
    size: 52,
    sub: FXF.ocean,
    subSize: 14,
    fill: ['#e9fdff', '#6fe0ff', '#1f8fd0'],
    stroke: '#03284a',
    glow: '#4fd0ff',
    anim: 'wave',
  },
  neon: {
    font: FONT,
    size: 26,
    sub: FONT,
    subSize: 8,
    fill: ['#fff3b0', '#ffd23f'],
    stroke: '#3a0050',
    glow: '#ff3df0',
    anim: 'shine',
  },
  mint: {
    font: FONT,
    size: 26,
    sub: FONT,
    subSize: 8,
    fill: ['#eafff7', '#5fffd0'],
    stroke: '#032a26',
    glow: '#5fffd0',
    anim: 'pop',
  },
  senja: {
    font: FONT,
    size: 26,
    sub: FONT,
    subSize: 8,
    fill: ['#fff0b3', '#ff8c5a', '#c77dff'],
    stroke: '#2a0718',
    glow: '#ff8c5a',
    anim: 'slide',
  },
  monokrom: {
    font: FONT,
    size: 26,
    sub: FONT,
    subSize: 8,
    fill: ['#ffffff', '#9a9a9a'],
    stroke: '#000000',
    glow: '#ffffff',
    anim: 'flicker',
  },
  permen: {
    font: FONT,
    size: 26,
    sub: FONT,
    subSize: 8,
    fill: ['#ff8ad8', '#ffe36e', '#7ef0c8'],
    stroke: '#3a1446',
    glow: '#ff8ad8',
    anim: 'bounce',
  },
};
function bannerSound(th, kind) {
  if (!ac) return;
  const id = th.id;
  if (kind === 'fever') {
    if (SFX.themeFever) SFX.themeFever(id);
  } else if (kind === 'od') {
    if (SFX.themeOd) SFX.themeOd(id);
  }
}
function gradFill(colors, y, h) {
  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  g._cols = colors;
  g._y = y;
  return g;
}
const FX_CACHE = new Map();
function fxCached(kind, text, x, y, size, font, a, b) {
  size = Math.round(size);
  const key = kind + '|' + text + '|' + size + '|' + font + '|' + a + '|' + b + '|' + DPR;
  let e = FX_CACHE.get(key);
  if (!e) {
    const m = document.createElement('canvas').getContext('2d');
    m.font = `${size}px ${font}`;
    const w = Math.ceil(m.measureText(text).width),
      pad = Math.ceil(size * 0.9),
      cw = w + pad * 2,
      ch = Math.ceil(size * 1.7) + pad * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(cw * DPR);
    c.height = Math.ceil(ch * DPR);
    const x2 = c.getContext('2d');
    x2.setTransform(DPR, 0, 0, DPR, 0, 0);
    let c2 = null;
    if (kind === 'gold') fxGold(x2, text, cw / 2, ch / 2, size, font, a);
    else if (kind === 'neon') {
      fxNeon(x2, text, cw / 2, ch / 2, size, font, a, b, 'base');
      c2 = document.createElement('canvas');
      c2.width = c.width;
      c2.height = c.height;
      const x3 = c2.getContext('2d');
      x3.setTransform(DPR, 0, 0, DPR, 0, 0);
      fxNeon(x3, text, cw / 2, ch / 2, size, font, a, b, 'glow');
    } else fxChrome(x2, text, cw / 2, ch / 2, size, font, true);
    e = {
      c,
      c2,
      cw,
      ch,
      w,
    };
    if (FX_CACHE.size > 40) FX_CACHE.delete(FX_CACHE.keys().next().value);
    FX_CACHE.set(key, e);
  }
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.drawImage(e.c, x - e.cw / 2, y - e.ch / 2, e.cw, e.ch);
  if (e.c2) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(e.c2, x - e.cw / 2, y - e.ch / 2, e.cw, e.ch);
  }
  ctx.restore();
  if (kind === 'chrome') fxChromeSparkle(ctx, x, y, size, e.w);
}
const LBL_CACHE = new Map();
function labelCached(S, text, size) {
  const key = text + '|' + size + '|' + S.font + '|' + DPR;
  let e = LBL_CACHE.get(key);
  if (e) return e;
  const m = document.createElement('canvas').getContext('2d');
  m.font = `${size}px ${S.font}`;
  const w = Math.ceil(m.measureText(text).width),
    pad = Math.ceil(size * 0.6) + 18,
    cw = w + pad * 2,
    ch = Math.ceil(size * 1.6) + pad * 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(cw * DPR);
  c.height = Math.ceil(ch * DPR);
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `${size}px ${S.font}`;
  x.lineJoin = 'round';
  x.shadowColor = S.glow;
  x.shadowBlur = 16;
  x.lineWidth = Math.max(3, size / 9);
  x.strokeStyle = S.stroke;
  x.strokeText(text, cw / 2, ch / 2);
  const g = x.createLinearGradient(0, ch / 2 - size / 2, 0, ch / 2 + size / 2);
  S.fill.forEach((col, i) => g.addColorStop(i / (S.fill.length - 1), col));
  x.fillStyle = g;
  x.fillText(text, cw / 2, ch / 2);
  e = {
    c,
    cw,
    ch,
  };
  if (LBL_CACHE.size > 160) LBL_CACHE.delete(LBL_CACHE.keys().next().value);
  LBL_CACHE.set(key, e);
  return e;
}
function plainBannerCached(text, color, size) {
  const key = 'p|' + text + '|' + color + '|' + size + '|' + DPR;
  let e = LBL_CACHE.get(key);
  if (e) return e;
  const m = document.createElement('canvas').getContext('2d');
  m.font = `${size}px ${FONT}`;
  const w = Math.ceil(m.measureText(text).width),
    pad = 36,
    cw = w + pad * 2,
    ch = size + pad * 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(cw * DPR);
  c.height = Math.ceil(ch * DPR);
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `${size}px ${FONT}`;
  x.fillStyle = color;
  x.shadowColor = color;
  x.shadowBlur = 24;
  x.fillText(text, cw / 2, ch / 2);
  e = {
    c,
    cw,
    ch,
  };
  LBL_CACHE.set(key, e);
  return e;
}
function drawStyledLabel(S, text, x, y, size, fillOverride) {
  if (S.fx === 'gold') {
    fxCached('gold', text, x, y, size, S.font, !!S.hot);
    return;
  }
  if (S.fx === 'neon') {
    fxCached('neon', text, x, y, size, S.font, S.c1, S.c2);
    return;
  }
  if (S.fx === 'chrome') {
    fxCached('chrome', text, x, y, size, S.font);
    return;
  }
  const cols = fillOverride ? fillOverride._cols : S.fill;
  if (fillOverride && (!cols || fillOverride._y !== y)) {
    ctx.font = `${size}px ${S.font}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size / 9);
    ctx.strokeStyle = S.stroke;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fillOverride;
    ctx.fillText(text, x, y);
    return;
  }
  const bk = window.__blurK || 1,
    sb = Math.round(ctx.shadowBlur / bk / 2) * 2,
    sc = sb > 0 ? ctx.shadowColor : '';
  const key =
    'SL|' +
    text +
    '|' +
    size +
    '|' +
    S.font +
    '|' +
    S.stroke +
    '|' +
    cols.join() +
    '|' +
    sc +
    '|' +
    sb +
    '|' +
    DPR +
    '|' +
    bk +
    '|' +
    ctx.textAlign +
    ctx.textBaseline;
  let e = LBL_CACHE.get(key);
  if (!e) {
    const m = document.createElement('canvas').getContext('2d');
    m.font = `${size}px ${S.font}`;
    const w = Math.ceil(m.measureText(text).width),
      pad = Math.ceil(size * 0.6 + sb * 1.6) + 12,
      cw = w + pad * 2,
      ch = Math.ceil(size * 1.6) + pad * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(cw * DPR);
    c.height = Math.ceil(ch * DPR);
    const x2 = c.getContext('2d');
    x2.setTransform(DPR, 0, 0, DPR, 0, 0);
    const al = ctx.textAlign,
      ax =
        al === 'left' || al === 'start' ? pad : al === 'right' || al === 'end' ? cw - pad : cw / 2,
      ay = ch / 2;
    x2.textAlign = al;
    x2.textBaseline = ctx.textBaseline;
    x2.font = `${size}px ${S.font}`;
    x2.lineJoin = 'round';
    if (sb > 0) {
      x2.shadowColor = sc;
      x2.shadowBlur = sb;
    }
    x2.lineWidth = Math.max(3, size / 9);
    x2.strokeStyle = S.stroke;
    x2.strokeText(text, ax, ay);
    const g = x2.createLinearGradient(0, ay - size / 2, 0, ay + size / 2);
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    x2.fillStyle = g;
    x2.fillText(text, ax, ay);
    e = {
      c,
      cw,
      ch,
      ax,
      ay,
    };
    if (LBL_CACHE.size > 160) LBL_CACHE.delete(LBL_CACHE.keys().next().value);
    LBL_CACHE.set(key, e);
  }
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.drawImage(e.c, x - e.ax, y - e.ay, e.cw, e.ch);
  ctx.restore();
}
function drawThemeBanner(th, b, dt) {
  const S = BN_STYLE[th.id];
  if (!S || !b.kind) return false;
  if (!b.init) {
    b.init = true;
    b.parts = [];
    b.seed = Math.random() * 1000;
  }
  const T = b.max - b.life,
    life = b.life,
    x0 = W / 2;
  const y0 =
    th.three && typeof legTop !== 'undefined' && legTop > H * 0.12
      ? Math.min(H * 0.4, Math.max(H * 0.24, legTop + S.size * 0.8))
      : H * 0.24;
  const text = b.text,
    size = fitFont(text, S.font, S.size, W * (S.fx ? 0.84 : 0.88));
  const alpha = Math.min(1, life * 2.2);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = alpha;
  const big = b.kind === 'fever' || b.kind === 'od';
  const A = S.anim;
  if (th.three) {
    ctx.font = `${size}px ${S.font}`;
    legendStage(
      th.id,
      b,
      T,
      x0,
      y0,
      big ? size : size * 0.8,
      ctx.measureText(text).width * (big ? 1 : 0.8),
      alpha
    );
  }
  if (!big) {
    const s = 1 + Math.max(0, 0.25 - T) * 1.6;
    ctx.translate(x0, y0);
    ctx.scale(s, s);
    if (S.fx) drawStyledLabel(S, text, 0, 0, Math.round(size * 0.8));
    else {
      const e = labelCached(S, text, Math.round(size * 0.8));
      ctx.drawImage(e.c, -e.cw / 2, -e.ch / 2, e.cw, e.ch);
    }
    ctx.restore();
    return true;
  }
  if (A === 'brush') bnBrush(S, b, T, text, size, x0, y0);
  else if (A === 'neon') bnNeon(S, b, T, text, size, x0, y0);
  else if (A === 'stars') bnStars(S, b, T, text, size, x0, y0, dt);
  else if (A === 'petals') bnPetals(S, b, T, text, size, x0, y0, dt);
  else if (A === 'blocks') bnBlocks(S, b, T, text, size, x0, y0);
  else if (A === 'forge') bnForge(S, b, T, text, size, x0, y0, dt);
  else if (A === 'ice') bnIce(S, b, T, text, size, x0, y0, dt);
  else if (A === 'wave') bnWave(S, b, T, text, size, x0, y0, dt);
  else bnSimple(S, b, T, text, size, x0, y0);
  if (b.sub) {
    const sk = clamp01((T - 0.45) / 0.3);
    ctx.globalAlpha = alpha * sk;
    ctx.shadowBlur = 0;
    const ss = fitFont(b.sub, S.sub, S.subSize, W * 0.9);
    ctx.font = `${ss}px ${S.sub}`;
    ctx.fillStyle = S.subCol || '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    if (S.fx && typeof drawTxtCached === 'function') {
      const fc = ctx.fillStyle;
      drawTxtCached(
        'SUB' + S.glow + fc,
        (c, ax, ay) => {
          c.fillStyle = fc;
          c.strokeStyle = 'rgba(0,0,0,0.75)';
          c.lineWidth = 3.5;
          c.lineJoin = 'round';
          c.shadowColor = S.glow;
          c.shadowBlur = 8;
          c.strokeText(b.sub, ax, ay);
          c.fillText(b.sub, ax, ay);
        },
        b.sub,
        x0,
        y0 + size * 0.62 + 10,
        ss
      );
    } else {
      if (S.fx) {
        ctx.shadowColor = S.glow;
        ctx.shadowBlur = 8;
      }
      ctx.strokeText(b.sub, x0, y0 + size * 0.62 + 10);
      ctx.fillText(b.sub, x0, y0 + size * 0.62 + 10);
    }
  }
  ctx.restore();
  return true;
}
function bnBrush(S, b, T, text, size, x0, y0) {
  ctx.font = `${size}px ${S.font}`;
  const w = ctx.measureText(text).width;
  const k = ease(T / 0.65),
    revealX = x0 - w / 2 - 20 + (w + 40) * k;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0 - size, revealX, size * 2);
  ctx.clip();
  ctx.shadowColor = S.glow;
  ctx.shadowBlur = 22 + 10 * Math.sin(T * 8);
  const od = b.kind === 'od';
  drawStyledLabel(
    od
      ? Object.assign({}, S, {
          hot: true,
        })
      : S,
    text,
    x0,
    y0,
    size,
    od ? gradFill(['#fff3b0', '#ff7a1a', '#c81e05'], y0, size) : null
  );
  ctx.restore();
  if (k < 1) {
    ctx.fillStyle = '#ffd24a';
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = Math.random();
      ctx.beginPath();
      ctx.arc(
        revealX + fxRand(-6, 10),
        y0 + fxRand(-size * 0.4, size * 0.4),
        fxRand(1, 4),
        0,
        6.283
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (T > 0.7 && T < 1.4) {
    const sx = x0 - w / 2 + (w + 60) * ((T - 0.7) / 0.7) - 30;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,250,210,0.7)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.font = `${size}px ${S.font}`;
    ctx.fillText(text, x0, y0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.restore();
  }
  if (od) {
    const pts = textPts(text, `${size}px ${S.font}`, 6);
    if ((b.fl = (b.fl || 0) + 1) % 2 === 0)
      for (let i = 0; i < 3; i++) {
        const p = pts[Math.floor(Math.random() * pts.length)];
        if (p)
          particles.push({
            x: x0 + p[0],
            y: y0 + p[1],
            vx: fxRand(-20, 20),
            vy: -fxRand(40, 120),
            life: 0.75,
            c: ['#ffd84a', '#ff6a1f', '#ff3b1f'][i],
            shape: 'flame',
          });
      }
  }
}
function bnNeon(S, b, T, text, size, x0, y0) {
  if (b.kind === 'od' && T < 0.75) {
    const msg = '> SYSTEM OVERRIDE',
      n = Math.floor((T / 0.75) * msg.length * 1.2);
    const fs = fitFont(msg + '_', FXF.term, 22, W * 0.9);
    ctx.font = `${fs}px ${FXF.term}`;
    const tt = msg.slice(0, n) + (Math.floor(T * 8) % 2 ? '_' : ' ');
    if (typeof glowText === 'function') glowText(tt, x0, y0, fs, '#00ffd5', '#00ffd5', 10);
    else {
      ctx.fillStyle = '#00ffd5';
      ctx.shadowColor = '#00ffd5';
      ctx.shadowBlur = 10;
      ctx.fillText(tt, x0, y0);
    }
    return;
  }
  const od = b.kind === 'od',
    t2 = od ? T - 0.75 : T;
  const flick = t2 < 0.6 ? [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0][Math.floor(t2 * 20) % 12] : 1;
  const c1 = od ? '#00ffd5' : '#ff2fd6',
    c2 = od ? '#ff2fd6' : '#00ffd5';
  if (od && t2 < 0.3) {
    for (let i = 0; i < 6; i++) {
      const sy = y0 - size / 2 + (i * size) / 6;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, sy, W, size / 6 + 1);
      ctx.clip();
      fxCached('neon', text, x0 + fxRand(-16, 16), y0, size, S.font, i % 2 ? c1 : c2, c2);
      ctx.restore();
    }
    return;
  }
  if (!flick) ctx.globalAlpha *= 0.18;
  fxCached('neon', text, x0, y0, size, S.font, c1, c2);
}
function bnStars(S, b, T, text, size, x0, y0, dt) {
  const font = `${size}px ${S.font}`,
    pts = textPts(text, font, 5);
  if (!b.parts.length)
    b.parts = pts.map((p) => ({
      tx: p[0],
      ty: p[1],
      sx: fxRand(-W * 0.6, W * 0.6),
      sy: fxRand(-H * 0.3, H * 0.4),
      a: Math.random() * 6.283,
    }));
  const od = b.kind === 'od';
  ctx.save();
  ctx.translate(x0, y0);
  if (!od) {
    const k = ease(T / 0.7),
      stretch = T > 0.85 ? 1 + Math.min(0.25, (T - 0.85) * 0.6) : 1;
    ctx.scale(stretch, 1);
    ctx.fillStyle = '#ffffff';
    {
      const a0 = ctx.globalAlpha,
        buck = [[], [], [], [], [], [], [], []];
      b.parts.forEach((p, i) => {
        const x = p.sx + (p.tx - p.sx) * k,
          y = p.sy + (p.ty - p.sy) * k,
          a = 0.5 + 0.5 * Math.sin(T * 10 + i);
        buck[Math.min(7, Math.floor(a * 8))].push(x, y);
      });
      buck.forEach((L, j) => {
        if (!L.length) return;
        ctx.globalAlpha = (j + 0.5) / 8;
        ctx.beginPath();
        for (let q = 0; q < L.length; q += 2) ctx.rect(L[q] - 1, L[q + 1] - 1, 2.2, 2.2);
        ctx.fill();
      });
      ctx.globalAlpha = a0;
    }
    if (k > 0.6) {
      ctx.globalAlpha = 0.25 * k;
      ctx.strokeStyle = '#9fe6ff';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let i = 0; i < b.parts.length - 1; i += 3) {
        const p = b.parts[i],
          q = b.parts[i + 3] || p;
        if (Math.hypot(p.tx - q.tx, p.ty - q.ty) < 14) {
          ctx.moveTo(p.tx, p.ty);
          ctx.lineTo(q.tx, q.ty);
        }
      }
      ctx.stroke();
    }
    const f = clamp01((T - 0.6) / 0.3);
    if (f > 0) {
      ctx.globalAlpha = f;
      ctx.shadowColor = S.glow;
      ctx.shadowBlur = 24;
      drawStyledLabel(S, text, 0, 0, size);
    }
  } else {
    if (T < 0.55) {
      const k = T / 0.55;
      ctx.globalAlpha = 1;
      ctx.fillStyle = k > 0.7 ? '#ffd9a0' : '#ffffff';
      ctx.beginPath();
      b.parts.forEach((p) => {
        const r = Math.hypot(p.tx, p.ty) * (1 - k),
          a = Math.atan2(p.ty, p.tx) + k * k * 6;
        ctx.rect(Math.cos(a) * r, Math.sin(a) * r * 0.8, 2, 2);
      });
      ctx.fill();
    } else if (T < 0.75) {
      const k = (T - 0.55) / 0.2;
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, 40 + k * W * 0.5);
      gg.addColorStop(0, `rgba(255,255,255,${1 - k * 0.5})`);
      gg.addColorStop(1, 'rgba(160,200,255,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, 40 + k * W * 0.5, 0, 6.283);
      ctx.fill();
    } else {
      const k = ease((T - 0.75) / 0.3);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 1 - k * 0.6;
      ctx.beginPath();
      b.parts.forEach((p) =>
        ctx.rect(p.tx * k * 1.0 + p.tx * (1 - k) * 3, p.ty * k + p.ty * (1 - k) * 3, 2, 2)
      );
      ctx.fill();
      ctx.globalAlpha = k;
      ctx.shadowColor = '#ffd9a0';
      ctx.shadowBlur = 26;
      drawStyledLabel(S, text, 0, 0, size, gradFill(['#ffffff', '#ffd9a0', '#ff9a6b'], 0, size));
    }
  }
  ctx.restore();
}
function bnPetals(S, b, T, text, size, x0, y0, dt) {
  const font = `${size}px ${S.font}`,
    pts = textPts(text, font, 7),
    od = b.kind === 'od';
  if (!b.parts.length)
    b.parts = pts.map((p) => ({
      tx: p[0],
      ty: p[1],
      sx: od ? 0 : -W * 0.7 - Math.random() * W * 0.3,
      sy: od ? 0 : fxRand(-H * 0.2, H * 0.2),
      a: Math.random() * 6.283,
      r: fxRand(30, W * 0.5),
    }));
  ctx.save();
  ctx.translate(x0, y0);
  const k = ease(T / 0.75);
  b.parts.forEach((p, i) => {
    let x, y;
    if (od) {
      const a = p.a + (1 - k) * 8,
        r = p.r * (1 - k);
      x = Math.cos(a) * r + p.tx * k;
      y = Math.sin(a) * r * 0.6 + p.ty * k;
    } else {
      x = p.sx + (p.tx - p.sx) * k;
      y = p.sy + (p.ty - p.sy) * k + Math.sin(T * 6 + i) * 6 * (1 - k);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.a + T * 3 * (1 - k));
    ctx.globalAlpha = 1 - clamp01((T - 0.8) / 0.3) * 0.85;
    if (od && typeof glowSpr === 'function')
      ctx.drawImage(glowSpr('#9fd8ff', 'dot'), -9, -9, 18, 18);
    ctx.fillStyle = od ? '#dff4ff' : i % 3 ? '#ffc2d9' : '#ff8fbc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 2.4, 0, 0, 6.283);
    ctx.fill();
    ctx.restore();
  });
  const f = clamp01((T - 0.6) / 0.3);
  if (f > 0) {
    ctx.globalAlpha = f;
    ctx.shadowColor = od ? '#9fd8ff' : S.glow;
    ctx.shadowBlur = 20;
    drawStyledLabel(
      S,
      text,
      0,
      0,
      size,
      od ? gradFill(['#ffffff', '#cdeeff', '#7fc8ff'], 0, size) : null
    );
  }
  if (!od && T > 0.85) {
    const sk = T - 0.85,
      s = sk < 0.12 ? 2.2 - (sk / 0.12) * 1.2 : 1;
    ctx.font = `${size}px ${S.font}`;
    const w = ctx.measureText(text).width;
    ctx.save();
    ctx.translate(w / 2 + 4, size * 0.28);
    ctx.rotate(-0.12);
    ctx.scale(s, s);
    ctx.globalAlpha = Math.min(1, sk * 8);
    ctx.fillStyle = '#d0201a';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-15, -15, 30, 30, 5) : ctx.rect(-15, -15, 30, 30);
    ctx.fill();
    ctx.fillStyle = '#fff4e8';
    ctx.font = 'bold 20px serif';
    ctx.fillText('祭', 0, 1);
    ctx.restore();
  }
  ctx.restore();
}
function bnBlocks(S, b, T, text, size, x0, y0) {
  const od = b.kind === 'od',
    label = od ? 'POWER UP!' : text,
    sz = fitFont(label, S.font, size, W * 0.88);
  if (!b.cv) {
    const c = document.createElement('canvas'),
      x = c.getContext('2d');
    x.font = `${sz}px ${S.font}`;
    const w = Math.ceil(x.measureText(label).width) + 8,
      h = sz + 12;
    c.width = w;
    c.height = h;
    x.font = `${sz}px ${S.font}`;
    x.textBaseline = 'middle';
    x.fillStyle = '#000';
    x.fillText(label, 6, h / 2 + 3);
    x.fillStyle = '#fff';
    x.fillText(label, 4, h / 2);
    b.cv = c;
    const cells = [];
    for (let yy = 0; yy < h; yy += 4) for (let xx = 0; xx < w; xx += 4) cells.push([xx, yy]);
    cells.sort(() => Math.random() - 0.5);
    b.cells = cells;
  }
  const c = b.cv,
    n = Math.floor(b.cells.length * clamp01(T / 0.55));
  if (T > 0.55 && T < 1.0 && Math.floor(T * 12) % 2) return;
  const pal = od
    ? ['#ff5555', '#ffff55', '#55ff55', '#55ffff', '#5555ff', '#ff55ff']
    : ['#ffff55', '#55ffff', '#ff55ff'];
  const col = pal[Math.floor(T / 0.12) % pal.length];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const sx = x0 - c.width / 2,
    sy = y0 - c.height / 2;
  const tmp = b.tmp || (b.tmp = document.createElement('canvas'));
  tmp.width = c.width;
  tmp.height = c.height;
  const tx = tmp.getContext('2d');
  for (let i = 0; i < n; i++) {
    const [xx, yy] = b.cells[i];
    tx.drawImage(c, xx, yy, 4, 4, xx, yy, 4, 4);
  }
  tx.globalCompositeOperation = 'source-in';
  tx.fillStyle = col;
  tx.fillRect(0, 0, tmp.width, tmp.height);
  ctx.shadowColor = col;
  ctx.shadowBlur = 12;
  ctx.drawImage(tmp, sx, sy);
  if (od && T < 0.6) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = hexA(pal[(i + Math.floor(T * 20)) % pal.length], 0.18);
      ctx.fillRect(0, ((T * 3 + i * 0.25) % 1) * H, W, 18);
    }
  }
  ctx.restore();
}
function bnForge(S, b, T, text, size, x0, y0, dt) {
  const od = b.kind === 'od';
  let sx = 0,
    sy = 0;
  if (od && T < 0.6) {
    const a = (0.6 - T) * 14;
    sx = fxRand(-a, a);
    sy = fxRand(-a, a);
  }
  ctx.save();
  ctx.translate(x0 + sx, y0 + sy);
  if (od && T < 0.5) {
    const k = T / 0.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,170,60,${1 - k})`;
    ctx.lineWidth = 10 * (1 - k) + 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + k * W * 0.6, 0, 6.283);
    ctx.stroke();
    ctx.restore();
    if (!b.boom) {
      b.boom = true;
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * 6.283,
          v = fxRand(150, 420);
        particles.push({
          x: x0,
          y: y0,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.9,
          c: ['#ffd84a', '#ff6a1f', '#ff3b1f'][i % 3],
          shape: 'flame',
        });
      }
    }
  }
  const heat = clamp01(1 - T / 1.1);
  const c1 = heat > 0.6 ? '#ffffff' : heat > 0.3 ? '#ffd27a' : '#ffb36b',
    c2 = heat > 0.5 ? '#ffd84a' : heat > 0.2 ? '#ff6a1f' : '#9a3a20',
    c3 = heat > 0.4 ? '#ff6a1f' : '#3a1a14';
  ctx.shadowColor = heat > 0.2 ? '#ff7a1a' : '#ff3b1f';
  ctx.shadowBlur = 10 + heat * 30;
  drawStyledLabel(S, text, 0, 0, size, gradFill([c1, c2, c3], 0, size));
  if (heat < 0.45) {
    ctx.font = `${size}px ${S.font}`;
    const w = ctx.measureText(text).width;
    const r = mulberry32(Math.floor(b.seed));
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.strokeStyle = `rgba(255,140,40,${0.9 - heat})`;
    ctx.lineWidth = 1.6;
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ff6a1f';
    for (let i = 0; i < 7; i++) {
      let x = -w / 2 + r() * w,
        y = -size * 0.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (r() - 0.5) * 14;
        y += size * 0.18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  if (Math.random() < 0.6) {
    const pts = textPts(text, `${size}px ${S.font}`, 8),
      p = pts[Math.floor(Math.random() * pts.length)];
    if (p)
      particles.push({
        x: x0 + p[0],
        y: y0 + p[1],
        vx: fxRand(-15, 15),
        vy: -fxRand(30, 90),
        life: 0.7,
        c: '#ffb84a',
        shape: 'gold',
      });
  }
}
function bnIce(S, b, T, text, size, x0, y0, dt) {
  const od = b.kind === 'od';
  ctx.save();
  ctx.translate(x0, y0);
  if (od && T > 0.45) {
    if (!b.shards) {
      ctx.font = `${size}px ${S.font}`;
      const w = ctx.measureText(text).width;
      b.shards = Array.from(
        {
          length: 26,
        },
        () => ({
          x: fxRand(-w / 2, w / 2),
          y: fxRand(-size / 2, size / 2),
          vx: fxRand(-260, 260),
          vy: fxRand(-260, 120),
          r: Math.random() * 6,
          s: fxRand(5, 14),
        })
      );
    }
    const k = T - 0.45;
    b.shards.forEach((s) => {
      ctx.save();
      ctx.translate(s.x + s.vx * k, s.y + s.vy * k + 300 * k * k);
      ctx.rotate(s.r + k * 6);
      ctx.globalAlpha = clamp01(1 - k * 1.6);
      ctx.fillStyle = 'rgba(220,245,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(0, -s.s);
      ctx.lineTo(s.s * 0.7, s.s * 0.5);
      ctx.lineTo(-s.s * 0.6, s.s * 0.4);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = clamp01(k * 3);
    ctx.shadowColor = '#6fffd9';
    ctx.shadowBlur = 26;
    drawStyledLabel(S, text, 0, 0, size, gradFill(['#ffffff', '#9ffcff', '#3fd0ff'], 0, size));
  } else {
    const s = 1 + (1 - ease(T / 0.4)) * 0.5;
    ctx.scale(s, s);
    ctx.shadowColor = S.glow;
    ctx.shadowBlur = 18;
    drawStyledLabel(S, text, 0, 0, size);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = Math.random();
      const sx = fxRand(-W * 0.35, W * 0.35),
        sy = fxRand(-size * 0.5, size * 0.5);
      ctx.fillRect(sx - 4, sy, 8, 1);
      ctx.fillRect(sx, sy - 4, 1, 8);
    }
  }
  ctx.restore();
}
function bnWave(S, b, T, text, size, x0, y0, dt) {
  const k = ease(T / 0.7),
    lvl = y0 + size * 0.6,
    ty = y0 + (1 - k) * size * 1.3,
    now = performance.now() / 1000;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, lvl);
  for (let x = 0; x <= W; x += 10) ctx.lineTo(x, lvl + Math.sin(x * 0.05 + now * 6) * 4);
  ctx.lineTo(W, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.clip();
  ctx.shadowColor = S.glow;
  ctx.shadowBlur = 18 + (b.kind === 'od' ? 12 : 0);
  drawStyledLabel(S, text, x0, ty, size);
  ctx.restore();
  if (T < 1.2) {
    ctx.save();
    ctx.globalAlpha *= clamp01((1.2 - T) * 3);
    ctx.strokeStyle = 'rgba(200,250,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = W * 0.08; x <= W * 0.92; x += 10)
      ctx.lineTo(x, lvl + Math.sin(x * 0.05 + now * 6) * 4);
    ctx.stroke();
    ctx.restore();
  }
  if (Math.random() < 0.5)
    particles.push({
      x: x0 + fxRand(-W * 0.35, W * 0.35),
      y: y0 + size * 0.5,
      vx: 0,
      vy: -fxRand(40, 90),
      life: 0.8,
      c: '#bff4ff',
      shape: 'gold',
    });
}
function bnSimple(S, b, T, text, size, x0, y0) {
  ctx.save();
  let x = x0,
    s = 1,
    a = 1;
  const k = ease(T / 0.35);
  if (S.anim === 'slide') {
    x = x0 - (1 - k) * W * 0.8;
  } else if (S.anim === 'bounce') {
    s =
      1 +
      Math.sin(Math.min(1, T / 0.5) * Math.PI * 3) * 0.25 * (1 - Math.min(1, T / 0.5)) +
      (1 - k) * 0.6;
  } else if (S.anim === 'pop') {
    s = T < 0.18 ? (T / 0.18) * 1.25 : 1.25 - Math.min(0.25, (T - 0.18) * 1.5);
  } else if (S.anim === 'flicker') {
    a = T < 0.5 ? (Math.random() < 0.6 ? 1 : 0.2) : 1;
  } else {
    s = 1 + (1 - k) * 0.8;
  }
  ctx.translate(x, y0);
  ctx.scale(Math.max(0.01, s), Math.max(0.01, s));
  ctx.globalAlpha *= a;
  ctx.shadowColor = S.glow;
  ctx.shadowBlur = 18;
  drawStyledLabel(S, text, 0, 0, size);
  ctx.font = `${size}px ${S.font}`;
  const w = ctx.measureText(text).width;
  if (T > 0.3 && T < 0.9) {
    const sx = -w / 2 - 30 + (w + 60) * ((T - 0.3) / 0.6);
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createLinearGradient(sx - 20, 0, sx + 20, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillText(text, 0, 0);
  }
  ctx.restore();
}
function laneEdge(g, lane, n) {
  const zmin = -(H - g.hitY) / (g.hitY - g.topY),
    out = [];
  for (let i = 0; i <= n; i++) {
    const z = zmin + ((1 - zmin) * i) / n;
    out.push(proj(lane, z, g));
  }
  return out;
}
const SHW = new Map();
function siberHwCache(key, drawDeck, drawFence) {
  let e = SHW.get(key);
  if (e) return e;
  if (SHW.size > 5) SHW.delete(SHW.keys().next().value);
  const mk = () => {
    const c2 = document.createElement('canvas');
    c2.width = Math.ceil(W * DPR);
    c2.height = Math.ceil(H * DPR);
    const x = c2.getContext('2d');
    x.scale(DPR, DPR);
    return [c2, x];
  };
  const [dc, dx] = mk(),
    [fc, fx] = mk();
  drawDeck(dx);
  drawFence(fx);
  e = {
    key,
    deck: dc,
    fence: fc,
  };
  SHW.set(key, e);
  return e;
}
function glowPath(E, core, glow, w, blur, dx, C) {
  C = C || ctx;
  C.save();
  C.shadowBlur = 0;
  C.lineJoin = 'round';
  C.lineCap = 'round';
  C.beginPath();
  E.forEach((p, i) => {
    const x = p.x + (dx || 0) * p.s;
    i ? C.lineTo(x, p.y) : C.moveTo(x, p.y);
  });
  C.strokeStyle = hexA(glow, 0.09);
  C.lineWidth = w + blur * 1.2;
  C.stroke();
  C.strokeStyle = hexA(glow, 0.2);
  C.lineWidth = w + blur * 0.55;
  C.stroke();
  C.strokeStyle = core;
  C.lineWidth = w;
  C.stroke();
  C.restore();
}
function drawLegendHighway(th, g, o) {
  const id = th.id,
    N = 18,
    L = laneEdge(g, -0.5, N),
    R = laneEdge(g, 3.5, N),
    now = performance.now() / 1000;
  const deck = () => {
    ctx.beginPath();
    L.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y);
    ctx.closePath();
  };
  const rowAt = (z) => [proj(-0.5, z, g), proj(3.5, z, g)];
  const scroll = (o.t || 0) / (o.look || 1.5);
  ctx.save();
  if (id === 'naga') {
    const still = !bendNow,
      sk = [
        'naga',
        W,
        H,
        Math.round(g.topY),
        Math.round(g.hitY),
        Math.round(g.bw),
        DPR,
        o.fever ? 1 : 0,
      ].join('|');
    const drawDeck = (C) => {
      const dg = C.createLinearGradient(0, g.topY, 0, H);
      dg.addColorStop(0, 'rgba(40,120,90,0)');
      dg.addColorStop(0.25, 'rgba(30,110,80,0.24)');
      dg.addColorStop(1, 'rgba(20,80,60,0.45)');
      C.beginPath();
      L.forEach((p, i) => (i ? C.lineTo(p.x, p.y) : C.moveTo(p.x, p.y)));
      for (let i = R.length - 1; i >= 0; i--) C.lineTo(R[i].x, R[i].y);
      C.closePath();
      C.fillStyle = dg;
      C.fill();
    };
    const drawFence = (C) => {
      C = C || ctx;
      for (const E of [L, R]) glowPath(E, '#ffcc44', '#ffb300', 5, o.fever ? 22 : 12, 0, C);
      C.shadowBlur = 0;
      for (let l = 1; l <= 3; l++) {
        const E = laneEdge(g, l - 0.5, N);
        C.strokeStyle = 'rgba(255,215,120,0.22)';
        C.lineWidth = 1.2;
        C.beginPath();
        E.forEach((p, i) => (i ? C.lineTo(p.x, p.y) : C.moveTo(p.x, p.y)));
        C.stroke();
      }
    };
    if (still) ctx.drawImage(siberHwCache(sk, drawDeck, drawFence).deck, 0, 0, W, H);
    else drawDeck(ctx);
    ctx.save();
    const NB = 10,
      bk = (z) => Math.min(NB - 1, Math.floor(z * NB)),
      zc = (i) => (i + 0.5) / NB,
      rowL = [],
      rowQ = [],
      scl = [];
    for (let i = 0; i < NB; i++) {
      rowL.push([]);
      rowQ.push([]);
      scl.push([]);
    }
    for (let k = 0; k < 14; k++) {
      const z = (((k / 14 - scroll * 1) % 1) + 1) % 1;
      const [a, b] = rowAt(z),
        bi = bk(z);
      rowL[bi].push(a, b);
      if (k % 2 === 0) {
        const z2 = Math.min(1, z + 0.035);
        const [c, d] = rowAt(z2);
        rowQ[bi].push(a, b, d, c);
      }
    }
    for (let i = 0; i < NB; i++) {
      const z = zc(i);
      if (rowL[i].length) {
        ctx.strokeStyle = `rgba(200,255,225,${0.25 * (1 - z)})`;
        ctx.lineWidth = 1.5 * (1.2 - z);
        ctx.beginPath();
        for (let q = 0; q < rowL[i].length; q += 2) {
          ctx.moveTo(rowL[i][q].x, rowL[i][q].y);
          ctx.lineTo(rowL[i][q + 1].x, rowL[i][q + 1].y);
        }
        ctx.stroke();
      }
      if (rowQ[i].length) {
        ctx.fillStyle = `rgba(255,210,100,${0.08 * (1 - z)})`;
        ctx.beginPath();
        for (let q = 0; q < rowQ[i].length; q += 4) {
          const Q = rowQ[i];
          ctx.moveTo(Q[q].x, Q[q].y);
          ctx.lineTo(Q[q + 1].x, Q[q + 1].y);
          ctx.lineTo(Q[q + 2].x, Q[q + 2].y);
          ctx.lineTo(Q[q + 3].x, Q[q + 3].y);
          ctx.closePath();
        }
        ctx.fill();
      }
    }
    for (let k = 0; k < 22; k++) {
      const z = (((k / 22 - scroll) % 1) + 1) % 1;
      for (const ln of [-0.32, 3.32]) scl[bk(z)].push(proj(ln, z, g));
    }
    for (let i = 0; i < NB; i++) {
      if (!scl[i].length) continue;
      let sw = 0;
      ctx.beginPath();
      scl[i].forEach((p) => {
        const r = 7 * p.s,
          a0 = Math.PI * 1.05;
        ctx.moveTo(p.x + Math.cos(a0) * r, p.y + Math.sin(a0) * r);
        ctx.arc(p.x, p.y, r, a0, Math.PI * 1.95);
        sw += p.s;
      });
      ctx.strokeStyle = `rgba(255,205,90,${0.45 * (1 - zc(i))})`;
      ctx.lineWidth = (1.2 * sw) / scl[i].length;
      ctx.stroke();
    }
    for (let k = 0; k < 5; k++) {
      const z = (((k / 5 + 0.1 - scroll) % 1) + 1) % 1,
        p = proj(1.5, z, g),
        r = 16 * p.s;
      ctx.strokeStyle = `rgba(160,255,210,${0.16 * (1 - z)})`;
      ctx.lineWidth = 1.5 * p.s;
      ctx.beginPath();
      ctx.arc(p.x - r * 0.6, p.y, r * 0.45, Math.PI * 0.4, Math.PI * 2.1);
      ctx.arc(p.x + r * 0.4, p.y - r * 0.15, r * 0.35, Math.PI, Math.PI * 2.4);
      ctx.stroke();
    }
    if (o.fever) {
      deck();
      ctx.clip();
      for (let k = 0; k < 4; k++) {
        const z = (((k / 4 - scroll * 1.6) % 1) + 1) % 1;
        for (const ln of [-0.5, 3.5]) {
          const p = proj(ln, z, g);
          const r = 9 * p.s;
          const gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2);
          gg.addColorStop(0, 'rgba(255,250,220,0.9)');
          gg.addColorStop(1, 'rgba(255,180,60,0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2, 0, 6.283);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    if (still) ctx.drawImage(siberHwCache(sk, drawDeck, drawFence).fence, 0, 0, W, H);
    else drawFence();
    {
      const P = [];
      for (let k = 0; k < 8; k++) {
        const z = (((k / 8 - scroll) % 1) + 1) % 1;
        for (const ln of [-0.5, 3.5]) P.push([proj(ln, z, g), ln]);
      }
      ctx.fillStyle = '#b3160c';
      ctx.beginPath();
      P.forEach(([p]) => {
        const s = p.s;
        ctx.rect(p.x - 3 * s, p.y - 16 * s, 6 * s, 16 * s);
      });
      ctx.fill();
      ctx.fillStyle = '#ffcc44';
      ctx.beginPath();
      P.forEach(([p]) => {
        const s = p.s;
        ctx.rect(p.x - 4 * s, p.y - 18 * s, 8 * s, 3 * s);
      });
      ctx.fill();
      for (const side of [-0.5, 3.5]) {
        ctx.fillStyle = `rgba(255,70,30,${0.6 + 0.4 * (o.flash[side < 0 ? 0 : 3] || 0)})`;
        ctx.beginPath();
        P.forEach(([p, ln]) => {
          if (ln !== side) return;
          const s = p.s;
          ctx.moveTo(p.x + 4 * s, p.y - 22 * s);
          ctx.ellipse(p.x, p.y - 22 * s, 4 * s, 5 * s, 0, 0, 6.283);
        });
        ctx.fill();
      }
    }
  } else if (id === 'siber') {
    const still = !bendNow,
      sk = still
        ? ['siber', W, H, Math.round(g.topY), Math.round(g.hitY), Math.round(g.bw), DPR].join('|')
        : null;
    const drawDeck = (c2) => {
      const dg = c2.createLinearGradient(0, g.topY, 0, H);
      dg.addColorStop(0, 'rgba(10,6,30,0)');
      dg.addColorStop(0.25, 'rgba(10,6,30,0.5)');
      dg.addColorStop(1, 'rgba(6,4,20,0.72)');
      c2.beginPath();
      L.forEach((p, i) => (i ? c2.lineTo(p.x, p.y) : c2.moveTo(p.x, p.y)));
      for (let i = R.length - 1; i >= 0; i--) c2.lineTo(R[i].x, R[i].y);
      c2.closePath();
      c2.fillStyle = dg;
      c2.fill();
    };
    const drawFence = (C) => {
      C = C || ctx;
      [
        [L, '#ff2fd6', -4],
        [R, '#00ffd5', 4],
      ].forEach(([E, c, off]) => {
        for (const dx of [0, off]) glowPath(E, c, c, dx ? 1.5 : 4, 16, dx, C);
      });
      C.shadowBlur = 0;
    };
    if (still) {
      const HC = siberHwCache(sk, drawDeck, drawFence);
      ctx.drawImage(HC.deck, 0, 0, W, H);
    } else drawDeck(ctx);
    for (let l = 1; l <= 3; l++)
      for (let k = 0; k < 12; k++) {
        const z = (((k / 12 - scroll * 1.4) % 1) + 1) % 1,
          a = proj(l - 0.5, z, g),
          b = proj(l - 0.5, Math.min(1, z + 0.035), g);
        ctx.strokeStyle = hexA(th.lanes[l], 0.5 * (1 - z));
        ctx.lineWidth = 2.5 * (1.2 - z);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    ctx.lineWidth = 1;
    const edgeHex = [];
    const hexAt = (p, r) => {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        const px = p.x + Math.cos(a) * r,
          py = p.y + Math.sin(a) * r * 0.45;
        j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    for (let k = 0; k < 10; k++) {
      const z = (((k / 10 - scroll * 1.4) % 1) + 1) % 1;
      ctx.strokeStyle = `rgba(0,255,213,${0.12 * (1 - z)})`;
      ctx.beginPath();
      for (let c = 0; c < 5; c++) {
        const ln = -0.2 + c * 0.85 + (k % 2) * 0.42,
          p = proj(ln, z, g),
          r = 10 * p.s;
        if (ln > 3.3) {
          edgeHex.push([p, r, z]);
          continue;
        }
        hexAt(p, r);
      }
      ctx.stroke();
    }
    const packet = (l, k) => {
      const z = (((k / 3 + l * 0.21 - scroll * 2.6) % 1) + 1) % 1,
        p = proj(l - 0.5, z, g),
        q2 = proj(l - 0.5, Math.min(1, z + 0.06), g);
      const c = th.lanes[Math.min(3, l)];
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.strokeStyle = hexA(c, 0.25 * (1 - z));
      ctx.lineWidth = 9 * p.s;
      ctx.stroke();
      ctx.strokeStyle = hexA(c, 0.85 * (1 - z));
      ctx.lineWidth = 3 * p.s;
      ctx.stroke();
    };
    for (let l = 1; l <= 3; l++) for (let k = 0; k < 3; k++) packet(l, k);
    ctx.save();
    ctx.beginPath();
    L.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y);
    ctx.closePath();
    ctx.clip();
    for (const l of [0, 4]) for (let k = 0; k < 3; k++) packet(l, k);
    ctx.lineWidth = 1;
    edgeHex.forEach(([p, r, z]) => {
      ctx.strokeStyle = `rgba(0,255,213,${0.12 * (1 - z)})`;
      ctx.beginPath();
      hexAt(p, r);
      ctx.stroke();
    });
    ctx.restore();
    ctx.shadowBlur = 0;
    if (o.fever) {
      for (let k = 0; k < 6; k++) {
        const z = (((k / 6 - scroll * 2) % 1) + 1) % 1,
          a = proj(0.2, z, g),
          m = proj(1.5, z + 0.05, g),
          b = proj(2.8, z, g);
        ctx.strokeStyle = `rgba(255,230,0,${0.35 * (1 - z)})`;
        ctx.lineWidth = 4 * (1.2 - z);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(m.x, m.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    if (still) ctx.drawImage(siberHwCache(sk, drawDeck, drawFence).fence, 0, 0, W, H);
    else drawFence();
  } else {
    const still = !bendNow,
      sk = ['galaksi', W, H, Math.round(g.topY), Math.round(g.hitY), Math.round(g.bw), DPR].join(
        '|'
      );
    const drawDeck = (C) => {
      const dg = C.createLinearGradient(0, g.topY, 0, H);
      dg.addColorStop(0, 'rgba(60,40,140,0)');
      dg.addColorStop(0.3, 'rgba(60,40,140,0.16)');
      dg.addColorStop(1, 'rgba(40,30,110,0.32)');
      C.beginPath();
      L.forEach((p, i) => (i ? C.lineTo(p.x, p.y) : C.moveTo(p.x, p.y)));
      for (let i = R.length - 1; i >= 0; i--) C.lineTo(R[i].x, R[i].y);
      C.closePath();
      C.fillStyle = dg;
      C.fill();
    };
    const drawFence = (C) => {
      C = C || ctx;
      [
        [L, th.lanes[0]],
        [R, th.lanes[3]],
      ].forEach(([E, c]) => glowPath(E, c, c, 3, 20, 0, C));
      C.shadowBlur = 0;
      for (let l = 1; l <= 3; l++) {
        const E = laneEdge(g, l - 0.5, N);
        C.strokeStyle = 'rgba(200,220,255,0.12)';
        C.lineWidth = 1;
        C.beginPath();
        E.forEach((p, i) => (i ? C.lineTo(p.x, p.y) : C.moveTo(p.x, p.y)));
        C.stroke();
      }
    };
    if (still) ctx.drawImage(siberHwCache(sk, drawDeck, drawFence).deck, 0, 0, W, H);
    else drawDeck(ctx);
    for (let k = 0; k < 6; k++) {
      const z = (((k / 6 - scroll * 0.8) % 1) + 1) % 1,
        a = proj(-0.7, z, g),
        b = proj(3.7, z, g),
        cx = (a.x + b.x) / 2,
        rx = (b.x - a.x) / 2;
      ctx.strokeStyle = hexA(th.lanes[k % 4], 0.45 * (1 - z) * (z > 0.03 ? 1 : z / 0.03));
      ctx.lineWidth = 2 * (1.3 - z);
      ctx.beginPath();
      ctx.ellipse(cx, a.y, rx, rx * 0.9, 0, Math.PI, 0);
      ctx.stroke();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) {
      const z = (((k / 4 - scroll * 0.5) % 1) + 1) % 1,
        [a, b] = rowAt(z),
        [c2, d2] = rowAt(Math.min(1, z + 0.12));
      const col = [
        'rgba(184,107,255,',
        'rgba(107,208,255,',
        'rgba(255,107,214,',
        'rgba(125,255,176,',
      ][k];
      ctx.fillStyle = col + 0.1 * (1 - z) + ')';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(d2.x, d2.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.fill();
    }
    ctx.restore();
    for (const [ln, c] of [
      [-0.5, th.lanes[0]],
      [3.5, th.lanes[3]],
    ])
      for (let k = 0; k < 2; k++) {
        const z = (((k / 2 + (ln < 0 ? 0 : 0.25) - scroll * 1.8) % 1) + 1) % 1,
          p = proj(ln, z, g),
          q2 = proj(ln, Math.min(1, z + 0.12), g);
        const lg = ctx.createLinearGradient(p.x, p.y, q2.x, q2.y);
        lg.addColorStop(0, 'rgba(255,255,255,0.95)');
        lg.addColorStop(1, hexA(c, 0));
        ctx.strokeStyle = lg;
        ctx.lineWidth = 4 * p.s;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q2.x, q2.y);
        ctx.stroke();
      }
    ctx.fillStyle = '#ffffff';
    {
      const buck = [[], [], [], [], [], []];
      for (let k = 0; k < 40; k++) {
        const z = (((k * 0.137 - scroll * 1.2) % 1) + 1) % 1,
          ln = -0.4 + ((k * 0.61) % 1) * 3.8,
          p = proj(ln, z, g);
        buck[Math.min(5, Math.floor((1 - z) * 6))].push(p.x, p.y, 1.6 * p.s);
      }
      buck.forEach((B, j) => {
        if (!B.length) return;
        ctx.globalAlpha = (0.6 * (j + 0.5)) / 6;
        ctx.beginPath();
        for (let q = 0; q < B.length; q += 3) ctx.rect(B[q], B[q + 1], B[q + 2], B[q + 2]);
        ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
    if (still) ctx.drawImage(siberHwCache(sk, drawDeck, drawFence).fence, 0, 0, W, H);
    else drawFence();
  }
  for (let l = 0; l < 4; l++) {
    if (!(o.pressed[l] || o.flash[l] > 0)) continue;
    const a = proj(l - 0.5, 0, g),
      b = proj(l + 0.5, 0, g),
      c = proj(l + 0.5, 0.5, g),
      d = proj(l - 0.5, 0.5, g);
    const lg = ctx.createLinearGradient(0, c.y, 0, g.hitY);
    lg.addColorStop(0, hexA(th.lanes[l], 0));
    lg.addColorStop(1, hexA(th.lanes[l], o.flash[l] > 0 ? 0.45 : 0.22));
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(a.x, a.y);
    ctx.fill();
  }
  if (o.spb > 0) {
    const first = Math.ceil((o.t - o.ph) / o.spb);
    for (let i = first; o.ph + i * o.spb < o.t + o.look; i++) {
      const z = (o.ph + i * o.spb - o.t) / o.look;
      if (z < 0) continue;
      const [a, b] = rowAt(z),
        strong = ((i % 4) + 4) % 4 === 0;
      ctx.strokeStyle = strong ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = strong ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  if (o.od) {
    const og = ctx.createLinearGradient(0, g.topY, 0, H);
    og.addColorStop(0, 'rgba(80,200,255,0)');
    og.addColorStop(1, `rgba(80,200,255,${0.14 + 0.06 * Math.sin(now * 11)})`);
    deck();
    ctx.fillStyle = og;
    ctx.fill();
  }
  ctx.restore();
}
const HUD_CACHE = new Map();
function hudStatic(c, id, x, y, w, h, i) {
  if (id === 'naga') {
    const gg = c.createLinearGradient(0, y, 0, y + h);
    gg.addColorStop(0, 'rgba(110,10,6,0.82)');
    gg.addColorStop(1, 'rgba(40,4,2,0.82)');
    c.fillStyle = gg;
    c.strokeStyle = '#ffcc44';
    c.lineWidth = 1.8;
    c.beginPath();
    c.roundRect ? c.roundRect(x, y, w, h, 5) : c.rect(x, y, w, h);
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(255,204,68,0.4)';
    c.lineWidth = 1;
    c.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
    c.fillStyle = '#2a120c';
    c.strokeStyle = '#ffcc44';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - 4, y + 1);
    c.quadraticCurveTo(x + w * 0.15, y - 5, x + w * 0.5, y - 6);
    c.quadraticCurveTo(x + w * 0.85, y - 5, x + w + 4, y + 1);
    c.quadraticCurveTo(x + w * 0.5, y - 1, x - 4, y + 1);
    c.fill();
    c.stroke();
    for (const [cx, cy, sx2] of [
      [x + 2, y + h - 2, 1],
      [x + w - 2, y + h - 2, -1],
    ]) {
      c.save();
      c.translate(cx, cy);
      c.scale(sx2 * 0.9, 0.9);
      c.strokeStyle = '#ffcc44';
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(5, -5, 4, Math.PI * 0.5, Math.PI * 2);
      c.arc(11, -7, 3, Math.PI, Math.PI * 2.4);
      c.stroke();
      c.restore();
    }
  } else if (id === 'siber') {
    c.fillStyle = 'rgba(6,4,24,0.62)';
    c.fillRect(x, y, w, h);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.strokeStyle = 'rgba(0,255,213,0.07)';
    c.lineWidth = 1;
    for (let yy = y; yy < y + h + 8; yy += 7)
      for (let xx = x + (((yy - y) / 7) % 2) * 6; xx < x + w + 8; xx += 12) {
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = xx + Math.cos(a) * 4,
            py = yy + Math.sin(a) * 4;
          k ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.closePath();
        c.stroke();
      }
    c.restore();
    c.strokeStyle = 'rgba(255,47,214,0.6)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 14, y + h + 3);
    c.lineTo(x + w * 0.55, y + h + 3);
    c.stroke();
  } else {
    const s2 = 10;
    c.beginPath();
    if (i === 0) {
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.lineTo(x + w - s2, y + h);
      c.lineTo(x, y + h);
    } else {
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.lineTo(x + w, y + h);
      c.lineTo(x + s2, y + h);
    }
    c.closePath();
    const gg = c.createLinearGradient(0, y, 0, y + h);
    gg.addColorStop(0, 'rgba(70,90,190,0.55)');
    gg.addColorStop(1, 'rgba(16,14,52,0.62)');
    c.fillStyle = gg;
    c.fill();
    const eg = c.createLinearGradient(x, 0, x + w, 0);
    eg.addColorStop(0, 'rgba(159,230,255,0.9)');
    eg.addColorStop(0.5, 'rgba(185,140,255,0.9)');
    eg.addColorStop(1, 'rgba(159,230,255,0.9)');
    c.strokeStyle = eg;
    c.lineWidth = 1.4;
    c.shadowColor = '#6bd0ff';
    c.shadowBlur = 8;
    c.stroke();
    c.shadowBlur = 0;
  }
}
function drawLegendHudFrame(th) {
  const bw = Math.min(W * 0.38, 170),
    tn = performance.now() / 1000,
    gt = now();
  const panels = [
    [4, 8, bw + 44, state === 'play' && (odActive() || autoUntil > gt || shieldLeft > 0) ? 76 : 62],
    [W - 112, 8, 108, 56],
  ];
  placePause({
    l: 4 + bw + 44,
    r: W - 112,
    y: 8,
    h: 56,
  });
  ctx.save();
  panels.forEach(([x, y, w, h], i) => {
    const M = 14,
      key = th.id + '|' + i + '|' + Math.round(w) + '|' + h + '|' + DPR;
    let e = HUD_CACHE.get(key);
    if (!e) {
      const c = document.createElement('canvas');
      c.width = Math.ceil((w + M * 2) * DPR);
      c.height = Math.ceil((h + M * 2) * DPR);
      const x2 = c.getContext('2d');
      x2.setTransform(DPR, 0, 0, DPR, M * DPR, M * DPR);
      hudStatic(x2, th.id, 0, 0, w, h, i);
      e = c;
      HUD_CACHE.set(key, e);
    }
    ctx.drawImage(e, x - M, y - M, w + M * 2, h + M * 2);
    if (th.id === 'naga') {
      const sh = (tn * 0.35 + i * 0.5) % 1.6;
      if (sh < 1) {
        const sx = x + w * sh;
        const lg = ctx.createLinearGradient(sx - 18, 0, sx + 18, 0);
        lg.addColorStop(0, 'rgba(255,230,160,0)');
        lg.addColorStop(0.5, 'rgba(255,230,160,0.12)');
        lg.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      }
    } else if (th.id === 'siber') {
      const sy = y + ((tn * 40 + i * 20) % (h + 10)) - 5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      const sg = ctx.createLinearGradient(0, sy - 6, 0, sy + 6);
      sg.addColorStop(0, 'rgba(0,255,213,0)');
      sg.addColorStop(0.5, 'rgba(0,255,213,0.18)');
      sg.addColorStop(1, 'rgba(0,255,213,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x, sy - 6, w, 12);
      ctx.restore();
      const c = Math.random() < 0.03 ? '#ff2fd6' : '#00ffd5',
        k = 10;
      const corners = () => {
        ctx.beginPath();
        ctx.moveTo(x, y + k);
        ctx.lineTo(x, y);
        ctx.lineTo(x + k, y);
        ctx.moveTo(x + w - k, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + k);
        ctx.moveTo(x + w, y + h - k);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x + w - k, y + h);
        ctx.moveTo(x + k, y + h);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x, y + h - k);
      };
      corners();
      ctx.strokeStyle = hexA(c, 0.18);
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = hexA(c, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,255,213,0.85)';
      for (let d = 0; d < 3; d++) {
        ctx.globalAlpha = (Math.floor(tn * 4) + d) % 3 === 0 ? 1 : 0.25;
        ctx.fillRect(x + w - 10 - d * 5, y + h + 1, 3, 3);
      }
      ctx.globalAlpha = 1;
    } else {
      const s2 = 10;
      ctx.save();
      ctx.beginPath();
      if (i === 0) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w - s2, y + h);
        ctx.lineTo(x, y + h);
      } else {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x + s2, y + h);
      }
      ctx.closePath();
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      const gx = x + ((tn * 30 + i * 60) % (w + 80)) - 40;
      const lg = ctx.createLinearGradient(gx - 25, y, gx + 25, y + h);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(200,230,255,0.13)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let k = 0; k < 5; k++) {
        const px = x + ((k * 53.7 + i * 31) % w),
          py = y + ((k * 23.1) % h);
        ctx.globalAlpha = 0.3 + 0.3 * Math.sin(tn * 3 + k);
        ctx.fillRect(px, py, 1.2, 1.2);
      }
      ctx.restore();
      ctx.fillStyle = `rgba(120,240,255,${0.5 + 0.5 * Math.sin(tn * 3 + i)})`;
      ctx.fillRect(i === 0 ? x + w - 22 : x + 14, y + h - 5, 8, 2);
    }
  });
  ctx.restore();
}
function fxGold(c, text, x, y, size, font, hot) {
  c.save();
  c.font = `${size}px ${font}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const a = c.globalAlpha;
  c.shadowColor = 'rgba(0,0,0,0.75)';
  c.shadowBlur = size * 0.18;
  c.shadowOffsetY = size * 0.06;
  c.lineWidth = size * 0.17;
  c.strokeStyle = '#3a0804';
  c.strokeText(text, x, y);
  c.shadowColor = 'rgba(0,0,0,0)';
  c.shadowOffsetY = 0;
  c.lineWidth = size * 0.07;
  c.strokeStyle = hot ? '#ffb050' : '#ffcf5a';
  c.strokeText(text, x, y);
  c.fillStyle = '#6a3a04';
  c.fillText(text, x, y + size * 0.045);
  const g = c.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  if (hot) {
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.25, '#ffd060');
    g.addColorStop(0.5, '#e0500a');
    g.addColorStop(0.6, '#ffb040');
    g.addColorStop(1, '#a01e04');
  } else {
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.22, '#ffe27a');
    g.addColorStop(0.48, '#c4800f');
    g.addColorStop(0.52, '#a86808');
    g.addColorStop(0.62, '#ffdb70');
    g.addColorStop(0.85, '#d6981c');
    g.addColorStop(1, '#8a5206');
  }
  c.fillStyle = g;
  c.shadowColor = hot ? 'rgba(255,110,30,0.9)' : 'rgba(255,190,60,0.85)';
  c.shadowBlur = size * 0.35;
  c.fillText(text, x, y);
  c.globalAlpha = a;
  c.restore();
}
function fxNeon(c, text, x, y, size, font, c1, c2, part) {
  c1 = c1 || '#ff2fd6';
  c2 = c2 || '#00ffd5';
  c.save();
  c.font = `${size}px ${font}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  if (part !== 'glow') {
    c.fillStyle = 'rgba(20,0,30,0.55)';
    c.fillText(text, x, y + size * 0.05);
  }
  if (part === 'base') {
    c.restore();
    return;
  }
  c.globalCompositeOperation = 'lighter';
  const a = c.globalAlpha;
  c.strokeStyle = c2;
  c.lineWidth = size * 0.06;
  c.shadowColor = c2;
  c.shadowBlur = size * 0.5;
  c.globalAlpha = a * 0.45;
  c.strokeText(text, x + size * 0.035, y + size * 0.02);
  c.globalAlpha = a;
  c.strokeStyle = c1;
  c.lineWidth = size * 0.09;
  c.shadowColor = c1;
  c.shadowBlur = size * 0.45;
  c.strokeText(text, x, y);
  c.strokeText(text, x, y);
  c.strokeStyle = '#fff2fc';
  c.lineWidth = size * 0.03;
  c.shadowBlur = size * 0.12;
  c.strokeText(text, x, y);
  c.restore();
}
function fxChromeSparkle(c, x, y, size, w) {
  const t = performance.now() / 1000;
  c.save();
  c.shadowBlur = 0;
  c.shadowColor = 'rgba(0,0,0,0)';
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#ffffff';
  const halo = typeof glowSpr === 'function' ? glowSpr('#9fe6ff', 'dot') : null,
    a0 = c.globalAlpha;
  for (const [k] of [[0.18], [0.62], [0.88]]) {
    const tw = 0.6 + 0.4 * Math.sin(t * 6 + k * 9),
      sx = x - w / 2 + w * k,
      sy = y - size * 0.32,
      r = size * 0.22 * tw;
    if (halo) {
      c.globalAlpha = a0 * 0.55;
      c.drawImage(halo, sx - r * 1.3, sy - r * 1.3, r * 2.6, r * 2.6);
      c.globalAlpha = a0;
    }
    c.beginPath();
    c.moveTo(sx, sy - r);
    c.lineTo(sx + r * 0.18, sy - r * 0.18);
    c.lineTo(sx + r, sy);
    c.lineTo(sx + r * 0.18, sy + r * 0.18);
    c.lineTo(sx, sy + r);
    c.lineTo(sx - r * 0.18, sy + r * 0.18);
    c.lineTo(sx - r, sy);
    c.lineTo(sx - r * 0.18, sy - r * 0.18);
    c.fill();
  }
  c.restore();
}
function fxChrome(c, text, x, y, size, font, noSpark) {
  c.save();
  c.font = `${size}px ${font}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.shadowColor = 'rgba(80,160,255,0.9)';
  c.shadowBlur = size * 0.4;
  c.lineWidth = size * 0.14;
  c.strokeStyle = '#120a3a';
  c.strokeText(text, x, y);
  c.shadowBlur = 0;
  c.lineWidth = size * 0.05;
  c.strokeStyle = '#9fe6ff';
  c.strokeText(text, x, y);
  const g = c.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, '#cfe6ff');
  g.addColorStop(0.49, '#6a8cff');
  g.addColorStop(0.51, '#3a1a7a');
  g.addColorStop(0.62, '#c9a0ff');
  g.addColorStop(0.85, '#ffd0f4');
  g.addColorStop(1, '#ffffff');
  c.fillStyle = g;
  c.fillText(text, x, y);
  if (noSpark) {
    c.restore();
    return;
  }
  const w = c.measureText(text).width,
    t = performance.now() / 1000;
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#ffffff';
  for (const [k] of [
    [0.18, 1],
    [0.62, 0.8],
    [0.88, 0.6],
  ]) {
    const tw = 0.6 + 0.4 * Math.sin(t * 6 + k * 9),
      sx = x - w / 2 + w * k,
      sy = y - size * 0.32,
      r = size * 0.22 * tw;
    c.globalAlpha *= 1;
    c.beginPath();
    c.moveTo(sx, sy - r);
    c.lineTo(sx + r * 0.18, sy - r * 0.18);
    c.lineTo(sx + r, sy);
    c.lineTo(sx + r * 0.18, sy + r * 0.18);
    c.lineTo(sx, sy + r);
    c.lineTo(sx - r * 0.18, sy + r * 0.18);
    c.lineTo(sx - r, sy);
    c.lineTo(sx - r * 0.18, sy - r * 0.18);
    c.fill();
  }
  c.restore();
}
function legendStage(id, b, T, x0, y0, size, w, alpha) {
  const od = b.kind === 'od',
    big = b.kind === 'fever' || b.kind === 'od',
    tn = performance.now() / 1000;
  const open = ease(T / 0.35),
    fade = alpha;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.shadowBlur = 0;
  if (id === 'naga') {
    if (big) {
      ctx.save();
      ctx.translate(x0, y0);
      ctx.rotate(tn * 0.25);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283,
          r1 = size * 0.6,
          r2 = size * (1.9 + 0.3 * Math.sin(tn * 3 + i)) * open;
        const g = ctx.createLinearGradient(
          Math.cos(a) * r1,
          Math.sin(a) * r1,
          Math.cos(a) * r2,
          Math.sin(a) * r2
        );
        g.addColorStop(0, od ? 'rgba(255,90,30,0.35)' : 'rgba(255,210,90,0.35)');
        g.addColorStop(1, 'rgba(255,160,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.07) * r1, Math.sin(a - 0.07) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.lineTo(Math.cos(a + 0.07) * r1, Math.sin(a + 0.07) * r1);
        ctx.fill();
      }
      ctx.restore();
    }
    const rw = (w * 0.5 + size * 0.9) * open,
      rh = size * (big ? 0.62 : 0.55);
    const rg = ctx.createLinearGradient(0, y0 - rh, 0, y0 + rh);
    rg.addColorStop(0, od ? '#5a0602' : '#6a0a04');
    rg.addColorStop(0.5, od ? '#c01a08' : '#a8140a');
    rg.addColorStop(1, '#4a0402');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x0 - rw, y0 - rh);
    ctx.lineTo(x0 + rw, y0 - rh);
    ctx.lineTo(x0 + rw - rh * 0.6, y0);
    ctx.lineTo(x0 + rw, y0 + rh);
    ctx.lineTo(x0 - rw, y0 + rh);
    ctx.lineTo(x0 - rw + rh * 0.6, y0);
    ctx.closePath();
    ctx.globalAlpha = fade * 0.88;
    ctx.fill();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#ffcc44';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,204,68,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 - rw + 6, y0 - rh + 5);
    ctx.lineTo(x0 + rw - 6, y0 - rh + 5);
    ctx.moveTo(x0 - rw + 6, y0 + rh - 5);
    ctx.lineTo(x0 + rw - 6, y0 + rh - 5);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.18;
    ctx.strokeStyle = '#ffd36a';
    for (let x = x0 - rw + rh; x < x0 + rw - rh; x += rh * 0.9) {
      ctx.beginPath();
      ctx.arc(x, y0, rh * 0.32, 0, 6.283);
      ctx.stroke();
      ctx.strokeRect(x - rh * 0.1, y0 - rh * 0.1, rh * 0.2, rh * 0.2);
    }
    ctx.globalAlpha = fade;
    if (big)
      for (const sd of [-1, 1]) {
        const cx = x0 + sd * (rw + size * 0.1),
          cy = y0;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sd, 1);
        naCloud(size * 0.5, tn);
        ctx.restore();
      }
  } else if (id === 'siber') {
    const pw = (w * 0.5 + size * 0.55) * open,
      ph = size * (big ? 0.7 : 0.6),
      c1 = od ? '#00ffd5' : '#ff2fd6',
      c2 = od ? '#ff2fd6' : '#00ffd5';
    ctx.fillStyle = 'rgba(6,2,20,0.55)';
    ctx.fillRect(x0 - pw, y0 - ph, pw * 2, ph * 2);
    ctx.fillStyle = hexA(c2, 0.07);
    for (let y = y0 - ph; y < y0 + ph; y += 3) ctx.fillRect(x0 - pw, y, pw * 2, 1);
    const sy = y0 - ph + ((tn * 80) % (ph * 2));
    ctx.fillStyle = hexA(c2, 0.25);
    ctx.fillRect(x0 - pw, sy, pw * 2, 2);
    const k = size * 0.35;
    ctx.beginPath();
    ctx.moveTo(x0 - pw, y0 - ph + k);
    ctx.lineTo(x0 - pw, y0 - ph);
    ctx.lineTo(x0 - pw + k, y0 - ph);
    ctx.moveTo(x0 + pw - k, y0 - ph);
    ctx.lineTo(x0 + pw, y0 - ph);
    ctx.lineTo(x0 + pw, y0 - ph + k);
    ctx.moveTo(x0 + pw, y0 + ph - k);
    ctx.lineTo(x0 + pw, y0 + ph);
    ctx.lineTo(x0 + pw - k, y0 + ph);
    ctx.moveTo(x0 - pw + k, y0 + ph);
    ctx.lineTo(x0 - pw, y0 + ph);
    ctx.lineTo(x0 - pw, y0 + ph - k);
    glowStrokeNow(c1, 2.5, 10);
    if (big) {
      ctx.font = `10px ${FXF.term}`;
      ctx.fillStyle = hexA(c2, 0.8);
      ctx.textAlign = 'left';
      ctx.fillText(
        'SYS.' +
          (od ? 'OVR' : 'FVR') +
          ' // ' +
          (Math.floor(tn * 97) % 9999).toString().padStart(4, '0'),
        x0 - pw + 6,
        y0 - ph - 7
      );
      ctx.textAlign = 'right';
      ctx.fillText(
        (od ? 'x1.5' : 'x2.0') + ' ▮▮▮▮' + '▯▯▯▯'.slice(0, 4 - (Math.floor(tn * 6) % 5)),
        x0 + pw - 6,
        y0 + ph + 12
      );
      ctx.textAlign = 'center';
      for (const sd of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const xx = x0 + sd * (pw + 8 + i * 7);
          ctx.fillStyle = hexA(i % 2 ? c1 : c2, 0.6 * (1 - i / 5));
          ctx.fillRect(xx - 1.5, y0 - ph * 0.6 + ((i * 13 + tn * 40) % (ph * 1.2)), 3, 6);
        }
    }
  } else {
    ctx.globalCompositeOperation = 'lighter';
    const lw = (w * 0.6 + size * 1.6) * open,
      fl = ctx.createLinearGradient(x0 - lw, 0, x0 + lw, 0);
    fl.addColorStop(0, 'rgba(120,180,255,0)');
    fl.addColorStop(0.5, od ? 'rgba(255,210,160,0.55)' : 'rgba(170,220,255,0.55)');
    fl.addColorStop(1, 'rgba(120,180,255,0)');
    ctx.fillStyle = fl;
    ctx.fillRect(x0 - lw, y0 - 1.5, lw * 2, 3);
    ctx.globalAlpha = fade * 0.35;
    ctx.fillRect(x0 - lw * 0.7, y0 - 6, lw * 1.4, 12);
    ctx.globalAlpha = fade;
    if (big) {
      const rx = (w * 0.5 + size * 0.5) * open,
        ry = size * 0.75;
      ctx.strokeStyle = od ? 'rgba(255,200,150,0.5)' : 'rgba(150,210,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x0, y0, rx, ry, -0.08, 0, 6.283);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200,150,255,0.3)';
      ctx.beginPath();
      ctx.ellipse(x0, y0, rx * 1.08, ry * 1.25, 0.1, 0, 6.283);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = tn * (1.2 + i * 0.4) + i * 2.1,
          px = x0 + Math.cos(a) * rx,
          py = y0 + Math.sin(a) * ry * 0.98;
        const sg = ctx.createRadialGradient(px, py, 0, px, py, 9);
        sg.addColorStop(0, 'rgba(255,255,255,1)');
        sg.addColorStop(1, 'rgba(150,200,255,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, 6.283);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
function naCloud(s, tn) {
  ctx.save();
  ctx.fillStyle = 'rgba(160,20,10,0.85)';
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(s * 0.35, 0, s * 0.35, Math.PI * 0.5, Math.PI * 2.2);
  ctx.arc(s * 0.9, -s * 0.12, s * 0.28, Math.PI, Math.PI * 2.3);
  ctx.arc(s * 1.25, s * 0.15, s * 0.2, Math.PI * 1.3, Math.PI * 2.6);
  ctx.lineTo(s * 0.35, s * 0.35);
  ctx.closePath();
  ctx.fill();
  glowStrokeNow('#ffb300', 2, 8, '#ffcc44');
  ctx.beginPath();
  ctx.arc(s * 0.35, 0, s * 0.16, 0, Math.PI * 1.5);
  ctx.moveTo(s * 0.9 + Math.cos(Math.PI) * s * 0.12, -s * 0.12);
  ctx.arc(s * 0.9, -s * 0.12, s * 0.12, Math.PI, Math.PI * 2.5);
  glowStrokeNow('#ffb300', 2, 8, '#ffcc44');
  ctx.restore();
}
function drawLegendReceptorDeco(th, g, pressed, flash) {
  const tn = performance.now() / 1000,
    rr = (g.bw / 4) * 0.34;
  ctx.save();
  for (let l = 0; l < 4; l++) {
    const p = proj(l, 0, g),
      hot = pressed[l] || flash[l] > 0,
      c = th.lanes[l];
    if (th.id === 'naga') {
      if (l === 0) {
        const ring = new Path2D(),
          gold = new Path2D(),
          red = new Path2D();
        for (let m = 0; m < 4; m++) {
          const q = proj(m, 0, g),
            a0 = tn * 0.6 * (m % 2 ? -1 : 1);
          ring.moveTo(q.x + rr * 1.42, q.y);
          ring.arc(q.x, q.y, rr * 1.42, 0, 6.283);
          for (let k = 0; k < 8; k++) {
            const a = a0 + ((k + 1) * Math.PI) / 4,
              ca = Math.cos(a),
              sa = Math.sin(a),
              P2 = k % 2 ? gold : red,
              pt = (x, y) => [q.x + x * ca - y * sa, q.y + x * sa + y * ca];
            const v = [pt(rr * 1.32, 0), pt(rr * 1.55, -4), pt(rr * 1.62, 0), pt(rr * 1.55, 4)];
            P2.moveTo(v[0][0], v[0][1]);
            for (let j = 1; j < 4; j++) P2.lineTo(v[j][0], v[j][1]);
            P2.closePath();
          }
        }
        ctx.strokeStyle = 'rgba(255,204,68,0.85)';
        ctx.lineWidth = 1.4;
        ctx.stroke(ring);
        ctx.fillStyle = '#ffcc44';
        ctx.fill(gold);
        ctx.fillStyle = '#c4140a';
        ctx.fill(red);
      }
      if (hot) {
        ctx.globalCompositeOperation = 'lighter';
        const gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 1.8);
        gg.addColorStop(0, 'rgba(255,230,150,0.45)');
        gg.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr * 1.8, 0, 6.283);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    } else if (th.id === 'siber') {
      const bl = hot ? 14 : 6,
        arcs = (r, list) => {
          ctx.beginPath();
          list.forEach(([a0, a1]) => {
            ctx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
            ctx.arc(0, 0, r, a0, a1);
          });
        };
      const glowStroke = (w, al) => {
        ctx.strokeStyle = hexA(c, al * (hot ? 1 : 0.7) * 0.16);
        ctx.lineWidth = w + bl * 0.9;
        ctx.stroke();
        ctx.strokeStyle = hexA(c, al * (hot ? 1 : 0.7) * 0.3);
        ctx.lineWidth = w + bl * 0.35;
        ctx.stroke();
        ctx.strokeStyle = hexA(c, al * (hot ? 1 : 0.7));
        ctx.lineWidth = w;
        ctx.stroke();
      };
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.shadowBlur = 0;
      ctx.lineCap = 'round';
      ctx.rotate(tn * (l % 2 ? -1.2 : 1.2));
      arcs(
        rr * 1.45,
        [0, 1, 2, 3, 4, 5].map((k) => [(k / 6) * 6.283, (k / 6) * 6.283 + 0.6])
      );
      glowStroke(1.6, 1);
      ctx.rotate(-tn * 2.4 * (l % 2 ? -1 : 1));
      arcs(rr * 1.7, [
        [0, 1.2],
        [3.14, 4.34],
      ]);
      glowStroke(1, 0.5);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = hexA(c, 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rr * 1.55, rr * 0.55, -0.25, 0, 6.283);
      ctx.stroke();
      const a = tn * 2 + l * 1.6,
        sx = Math.cos(a) * rr * 1.55,
        sy = Math.sin(a) * rr * 0.55,
        rx = sx * Math.cos(-0.25) - sy * Math.sin(-0.25),
        ry = sx * Math.sin(-0.25) + sy * Math.cos(-0.25);
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(rx, ry, 0, rx, ry, 6);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(1, hexA(c, 0));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, 6.283);
      ctx.fill();
      if (hot) {
        const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rr * 1.9);
        gg.addColorStop(0, hexA(c, 0.4));
        gg.addColorStop(1, hexA(c, 0));
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(0, 0, rr * 1.9, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
function prewarmBanners(th) {
  try {
    ['COMBO 100!', 'COMBO 200!', 'COMBO 300!'].forEach((t) =>
      plainBannerCached(t, th.accent || '#ffd34f', 24)
    );
  } catch (e) {}
  try {
    if (typeof dragonGlow === 'function') dragonGlow();
  } catch (e) {}
  const S = BN_STYLE[th.id];
  if (!S) return;
  for (const text of ['FEVER ×2!', 'OVERDRIVE!']) {
    const sz = fitFont(text, S.font, S.size, W * (S.fx ? 0.84 : 0.88));
    textPts(text, `${sz}px ${S.font}`, 5);
    textPts(text, `${sz}px ${S.font}`, 6);
  }
  for (const text of ['COMBO 100!', 'COMBO 200!', 'COMBO 300!', 'FEVER HABIS']) {
    const sz = Math.round(fitFont(text, S.font, S.size, W * (S.fx ? 0.84 : 0.88)) * 0.8);
    if (S.fx === 'gold') fxCached('gold', text, -9999, -9999, sz, S.font, false);
    else if (S.fx === 'neon') fxCached('neon', text, -9999, -9999, sz, S.font, S.c1, S.c2);
    else if (S.fx === 'chrome') fxCached('chrome', text, -9999, -9999, sz, S.font);
    else labelCached(S, text, sz);
  }
  if (!S.fx) return;
  for (const text of ['FEVER ×2!', 'OVERDRIVE!', 'FEVER HABIS']) {
    const size = fitFont(text, S.font, S.size, W * 0.84);
    for (const sz of [size, Math.round(size * 0.8)]) {
      if (S.fx === 'gold') {
        fxCached('gold', text, -9999, -9999, sz, S.font, false);
        fxCached('gold', text, -9999, -9999, sz, S.font, true);
      } else if (S.fx === 'neon') {
        fxCached('neon', text, -9999, -9999, sz, S.font, S.c1, S.c2);
        fxCached('neon', text, -9999, -9999, sz, S.font, '#ff2fd6', '#00ffd5');
        fxCached('neon', text, -9999, -9999, sz, S.font, '#00ffd5', '#ff2fd6');
      } else fxCached('chrome', text, -9999, -9999, sz, S.font);
    }
  }
}
function rehearse2D(th) {
  if (!th || !ctx) return;
  const nP = typeof particles !== 'undefined' ? particles.length : 0;
  ctx.save();
  try {
    const kinds = [
      ['FEVER ×2!', 'fever', 2.2],
      ['OVERDRIVE!', 'od', 2.1],
      ['COMBO 100!', 'combo', 1.5],
      ['COMBO 200!', 'combo', 1.5],
      ['FEVER HABIS', 'feverEnd', 1.2],
    ];
    for (const [text, kind, life] of kinds) {
      const b = {
        text,
        sub:
          kind === 'fever'
            ? 'SEMUA POIN DIKALI 2 · NOT MAKIN DERAS'
            : kind === 'od'
              ? 'POIN ×1.5 · KEBAL MISS'
              : '',
        color: th.accent || '#ffd34f',
        life,
        max: life,
        kind,
      };
      for (let T = 0.02; T < life; T += kind === 'fever' || kind === 'od' ? 0.05 : 0.2) {
        b.life = Math.max(0.05, life - T);
        try {
          drawThemeBanner(th, b, 0.016);
        } catch (e) {}
      }
      try {
        const e = plainBannerCached(text, th.accent || '#ffd34f', 24);
        ctx.drawImage(e.c, 0, 0, 2, 2);
      } catch (e) {}
    }
    FX_CACHE.forEach((e) => {
      ctx.drawImage(e.c, 0, 0, 2, 2);
      if (e.c2) ctx.drawImage(e.c2, 0, 0, 2, 2);
    });
    LBL_CACHE.forEach((e) => ctx.drawImage(e.c, 0, 0, 2, 2));
    if (typeof glowSpr === 'function' && th.lanes) {
      th.lanes.forEach((c) =>
        ['dot', 'flame', 'gold'].forEach((k) => {
          try {
            ctx.drawImage(glowSpr(c, k), 0, 0, 2, 2);
          } catch (e) {}
        })
      );
    }
    if (typeof glowSpr === 'function') {
      const cols = ['#fff3b0', '#e6fbff', th.accent, th.accent2];
      if (typeof BURST_COL !== 'undefined')
        Object.values(BURST_COL).forEach((a) => cols.push(...a));
      cols.filter(Boolean).forEach((c) =>
        ['dot', 'flame', 'gold'].forEach((k) => {
          try {
            ctx.drawImage(glowSpr(c, k), 0, 0, 2, 2);
          } catch (e) {}
        })
      );
    }
    try {
      if (typeof glowText === 'function') {
        ctx.save();
        ctx.font = `16px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        [
          ['×2', '#4fc3ff'],
          ['×3', '#4fff9a'],
          ['×4', '#ffd34f'],
          ...['×1.5', '×3', '×4.5', '×6', '×9', '×10'].map((m) => [m, '#7fe3ff']),
        ].forEach(([m, c]) => glowText(m, 0, 0, 16, c, c, 14));
        ctx.restore();
      }
    } catch (e) {}
    if (typeof dragonGlow === 'function') {
      const g = dragonGlow();
      if (g) ctx.drawImage(g, 0, 0, 2, 2);
    }
    try {
      odInit();
      if (th.id === 'siber') odScan();
      const k0 = odX.k;
      odX.k = 1;
      drawOdExtras(th, true, 0.5, 0.016);
      drawOdExtras(th, true, 0.5, 0.2);
      odX.emb.forEach((e) => (e.life = e.max = 1));
      odX.dust.forEach((p) => (p.life = p.max = 1));
      odX.k = k0;
    } catch (e) {}
    try {
      edgeGlow(odEdgePair(th)[0], 0.22, 0.35, 0.75);
    } catch (e) {}
    try {
      if (typeof drawOdBtn === 'function') drawOdBtn(true);
    } catch (e) {}
    try {
      if (typeof prewarmNotes === 'function') prewarmNotes(th);
    } catch (e) {}
    try {
      const g = typeof geo === 'function' ? geo() : null;
      if (g) {
        const rr = (g.bw / 4) * 0.34;
        if (typeof recSpr === 'function' && !th.three)
          for (let l = 0; l < 4; l++)
            for (const [on, pr] of [
              [0, 0],
              [1, 1],
              [1, 0],
            ])
              recSpr(th, l, th.lanes[l], !!on, !!pr, rr);
        if (!th.three)
          for (const o of [
            {},
            {
              fever: true,
            },
            {
              od: true,
            },
          ])
            drawHighway(
              th,
              g,
              Object.assign(
                {
                  vid: false,
                  pressed: [false, false, false, false],
                  flash: [0, 0, 0, 0],
                  spb: 0.5,
                  ph: 0,
                  t: 0,
                  look: 1.5,
                  leg: false,
                },
                o
              )
            );
        if (th.three && th.lanes) {
          const sb = bendNow;
          try {
            for (const [bn, o] of [
              [0, {}],
              [
                W * 0.14,
                {
                  fever: true,
                },
              ],
              [
                -W * 0.14,
                {
                  fever: true,
                },
              ],
              [
                W * 0.1,
                {
                  od: true,
                },
              ],
              [
                W * 0.1,
                {
                  fever: true,
                  od: true,
                },
              ],
            ]) {
              bendNow = bn;
              drawHighway(
                th,
                g,
                Object.assign(
                  {
                    vid: false,
                    pressed: [false, false, false, false],
                    flash: [0, 0, 0, 0],
                    spb: 0.5,
                    ph: 0,
                    t: 0.3,
                    look: 1.5,
                    leg: true,
                  },
                  o
                )
              );
            }
          } finally {
            bendNow = sb;
          }
        }
      }
    } catch (e) {}
    try {
      if (typeof glowText === 'function') {
        ctx.font = `13px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (const n of ['0']) glowText(n, 0, 0, 13, '#fff', th.accent2, 8);
      }
    } catch (e) {}
  } catch (e) {}
  ctx.restore();
  ctx.clearRect(0, 0, W, H);
  if (typeof particles !== 'undefined') particles.length = nP;
}
const OD_EDGE = {
  naga: ['255,58,18', '255,150,40'],
  siber: ['255,47,214', '0,255,213'],
  galaksi: ['138,61,255', '42,58,255'],
};
function hexRgb(h) {
  const n = parseInt(String(h || '#50c8ff').slice(1, 7), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
function odEdgePair(th) {
  const e = OD_EDGE[th && th.id];
  if (e) return e;
  const c = hexRgb(th && th.accent);
  return [c, c];
}
const odX = {
  k: 0,
  emb: null,
  dust: null,
  gl: 0,
  glY: 0,
  glDx: 0,
  nextGl: 0.4,
  gold: null,
  scan: null,
  scanKey: '',
};
function odInit() {
  if (odX.emb) return;
  odX.emb = Array.from(
    {
      length: 26,
    },
    () => ({
      life: 0,
      max: 1,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      s: 8,
      ph: 0,
    })
  );
  odX.dust = Array.from(
    {
      length: 44,
    },
    () => ({
      life: 0,
      max: 1,
      a: 0,
      r: 0,
      v: 0,
    })
  );
  const g = document.createElement('canvas');
  g.width = 16;
  g.height = 256;
  const x = g.getContext('2d'),
    lg = x.createLinearGradient(0, 0, 0, 256);
  lg.addColorStop(0, 'rgba(255,210,90,0)');
  lg.addColorStop(0.2, 'rgba(255,214,100,0.9)');
  lg.addColorStop(0.5, 'rgba(255,240,170,1)');
  lg.addColorStop(0.8, 'rgba(255,214,100,0.9)');
  lg.addColorStop(1, 'rgba(255,210,90,0)');
  x.fillStyle = lg;
  x.shadowColor = '#ffb300';
  x.shadowBlur = 6;
  x.fillRect(6, 0, 4, 256);
  odX.gold = g;
}
function odScan() {
  const sw = Math.max(24, Math.round(W * 0.13)),
    key = sw + 'x' + H;
  if (odX.scanKey === key) return odX.scan;
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = Math.max(2, Math.round(H));
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, sw, 0);
  gr.addColorStop(0, 'rgba(255,47,214,0.55)');
  gr.addColorStop(0.6, 'rgba(255,47,214,0.12)');
  gr.addColorStop(1, 'rgba(255,47,214,0)');
  for (let y = 0; y < c.height; y += 4) {
    x.fillStyle = gr;
    x.fillRect(0, y, sw, 1.4);
    if (y % 28 === 0) {
      x.fillStyle = 'rgba(0,255,213,0.35)';
      x.fillRect(0, y + 2, sw * 0.45, 1);
    }
  }
  odX.scan = c;
  odX.scanKey = key;
  return c;
}
function drawOdExtras(th, od, pulse, dt) {
  odX.k += ((od ? 1 : 0) - odX.k) * Math.min(1, dt * 4);
  if (odX.k < 0.01 || !th.three) return;
  odInit();
  const k = odX.k,
    cf = profile.comfort !== false ? 0.65 : 1;
  ctx.save();
  if (th.id === 'naga') {
    const spr = glowSpr('#ff7a2a', 'flame'),
      ramp = Math.min(1, k * 1.6);
    for (let ei = 0; ei < odX.emb.length; ei++) {
      const e = odX.emb[ei];
      if (ei >= odX.emb.length * ramp) break;
      if (e.life >= e.max) {
        if (!od || Math.random() > dt * 14) continue;
        const left = Math.random() < 0.5;
        e.x = left ? Math.random() * W * 0.13 : W - Math.random() * W * 0.13;
        e.y = H * (0.35 + Math.random() * 0.7);
        e.vx = (left ? 1 : -1) * (Math.random() * 10);
        e.vy = -(45 + Math.random() * 80);
        e.s = 8 + Math.random() * 12;
        e.life = 0;
        e.max = 1.2 + Math.random() * 1.3;
        e.ph = Math.random() * 6.28;
      }
      e.life += dt;
      e.x += (e.vx + Math.sin(e.life * 3 + e.ph) * 14) * dt;
      e.y += e.vy * dt;
      const a = Math.min(1, e.life * 4, (e.max - e.life) * 2) * k;
      if (a <= 0) continue;
      ctx.globalAlpha = a * 0.9;
      ctx.drawImage(spr, e.x - e.s / 2, e.y - e.s / 2, e.s, e.s);
    }
    ctx.globalAlpha = k * (0.3 + 0.55 * pulse) * (0.6 + 0.4 * cf);
    ctx.drawImage(odX.gold, -6, 0, 16, H);
    ctx.drawImage(odX.gold, W - 10, 0, 16, H);
  } else if (th.id === 'siber') {
    const sc = odScan(),
      sw = sc.width;
    ctx.globalAlpha = k * 0.8;
    ctx.drawImage(sc, 0, 0);
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sc, 0, 0);
    ctx.restore();
    odX.nextGl -= dt;
    if (od && odX.nextGl < 0) {
      odX.gl = 0.09;
      odX.glY = Math.random() * H * 0.9;
      odX.glDx = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 14);
      odX.nextGl = (0.35 + Math.random() * 0.8) / cf;
    }
    if (odX.gl > 0) {
      odX.gl -= dt;
      const bh = 10 + 30 * Math.random(),
        side = odX.glDx > 0 ? 0 : W - sw;
      ctx.globalAlpha = k * 0.9 * cf;
      ctx.drawImage(sc, 0, odX.glY, sw, bh, side + odX.glDx, odX.glY, sw, bh);
      ctx.fillStyle = 'rgba(0,255,213,0.5)';
      ctx.fillRect(side + odX.glDx * 0.5, odX.glY + bh * 0.5, sw * 0.6, 1.5);
    }
  } else if (th.id === 'galaksi') {
    const cx = W / 2,
      cy = H * 0.45,
      R0 = Math.min(W, H) * 0.22,
      R1 = Math.hypot(W, H) * 0.55;
    const ramp = Math.min(1, k * 1.6);
    for (let di = 0; di < odX.dust.length; di++) {
      const p = odX.dust[di];
      if (di >= odX.dust.length * ramp) break;
      if (p.life >= p.max) {
        if (!od || Math.random() > dt * 20) continue;
        p.a = Math.random() * 6.283;
        p.r = R0 * (0.8 + Math.random() * 0.6);
        p.v = 40 + Math.random() * 60;
        p.life = 0;
        p.max = 1.4 + Math.random() * 1.2;
      }
      p.life += dt;
      p.v += 260 * dt;
      p.r += p.v * dt;
      p.a += dt * 0.35;
      if (p.r > R1) {
        p.life = p.max;
        continue;
      }
      const x = cx + Math.cos(p.a) * p.r,
        y = cy + Math.sin(p.a) * p.r * 1.25,
        a =
          Math.min(1, p.life * 3, (p.max - p.life) * 2) *
          k *
          Math.min(1, (p.r - R0) / (R0 * 0.6) + 0.2);
      if (a <= 0) continue;
      const len = 1.5 + p.v * 0.012;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.r > R1 * 0.7 ? '#b98cff' : '#e9e4ff';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.a + (Math.PI / 2) * 0);
      ctx.fillRect(-len / 2, -0.9, len, 1.8);
      ctx.restore();
    }
  }
  ctx.restore();
}
function placePause(gap) {
  const pb = document.getElementById('pauseBtn');
  if (!pb) return;
  let key = '';
  if (gap) {
    const st = safeTop(),
      room = gap.r - gap.l;
    if (room >= 52) {
      key = Math.round((gap.l + gap.r) / 2) + '|' + Math.round(st + gap.y + gap.h / 2);
    } else key = Math.round(W / 2) + '|' + Math.round(st + 8 + 76 + 26);
  }
  if (pb.dataset.pos === key) return;
  pb.dataset.pos = key;
  if (!key) {
    pb.style.left = '';
    pb.style.top = '';
    pb.style.transform = '';
    return;
  }
  const [x, y] = key.split('|');
  pb.style.left = x + 'px';
  pb.style.top = y + 'px';
  pb.style.transform = 'translate(-50%,-50%)';
}
