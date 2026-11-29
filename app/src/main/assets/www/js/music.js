const GEN_DIFF = [
  {
    grid: 4,
    prob: 0.75,
    sixteenth: 0,
    chord: 0,
    look: 1.9,
  },
  {
    grid: 8,
    prob: 0.5,
    sixteenth: 0,
    chord: 0.05,
    look: 1.6,
  },
  {
    grid: 8,
    prob: 0.68,
    sixteenth: 0.14,
    chord: 0.12,
    look: 1.3,
  },
];
const AUD_DIFF = [
  {
    gap: 0.42,
    keep: 0.5,
    chord: 0,
    look: 1.9,
    holdMin: 0.6,
    holdProb: 0.7,
    holdRatio: 0.16,
  },
  {
    gap: 0.26,
    keep: 0.78,
    chord: 0.05,
    look: 1.6,
    holdMin: 0.5,
    holdProb: 0.6,
    holdRatio: 0.13,
  },
  {
    gap: 0.15,
    keep: 1.0,
    chord: 0.14,
    look: 1.3,
    holdMin: 0.45,
    holdProb: 0.5,
    holdRatio: 0.1,
  },
];
const MOODS = {
  minor: {
    scale: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79],
    prog: [
      {
        root: 45,
        pad: [57, 60, 64],
      },
      {
        root: 41,
        pad: [53, 57, 60],
      },
      {
        root: 48,
        pad: [55, 60, 64],
      },
      {
        root: 43,
        pad: [55, 59, 62],
      },
    ],
    end: [45, 57, 60, 64, 69],
    tonic: 57,
  },
  major: {
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81],
    prog: [
      {
        root: 48,
        pad: [55, 60, 64],
      },
      {
        root: 43,
        pad: [55, 59, 62],
      },
      {
        root: 45,
        pad: [57, 60, 64],
      },
      {
        root: 41,
        pad: [53, 57, 60],
      },
    ],
    end: [48, 55, 60, 64, 67],
    tonic: 60,
  },
  japan: {
    scale: [57, 58, 62, 64, 65, 69, 70, 74, 76, 77],
    prog: [
      {
        root: 45,
        pad: [57, 60, 64],
      },
      {
        root: 46,
        pad: [58, 62, 65],
      },
      {
        root: 45,
        pad: [57, 60, 64],
      },
      {
        root: 40,
        pad: [52, 57, 59],
      },
    ],
    end: [45, 57, 64, 69],
    tonic: 57,
  },
  blues: {
    scale: [57, 60, 62, 63, 64, 67, 69, 72, 75, 76],
    prog: [
      {
        root: 45,
        pad: [55, 57, 61],
      },
      {
        root: 50,
        pad: [54, 57, 60],
      },
      {
        root: 45,
        pad: [55, 57, 61],
      },
      {
        root: 52,
        pad: [56, 59, 62],
      },
    ],
    end: [45, 57, 60, 64, 67],
    tonic: 57,
  },
};
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function addFeverExtras(notes, cands, di, rng) {
  const want = Math.round(notes.length * CFG.fever.extra[di]);
  if (!want || !cands.length) return notes;
  const times = notes.map((n) => n.t).sort((a, b) => a - b);
  const holds = notes.filter((n) => n.len);
  const minGap = [0.2, 0.14, 0.1][di];
  const nearest = (t) => {
    let lo = 0,
      hi = times.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (times[m] < t) lo = m + 1;
      else hi = m;
    }
    let d = 1e9;
    if (lo < times.length) d = Math.min(d, times[lo] - t);
    if (lo > 0) d = Math.min(d, t - times[lo - 1]);
    return {
      d,
      lo,
    };
  };
  const added = [];
  for (const c of cands) {
    if (added.length >= want) break;
    const nr = nearest(c.t);
    if (nr.d < minGap) continue;
    let lane = -1;
    for (let k = 0; k < 4; k++) {
      const L = (c.lane + k) % 4;
      if (!holds.some((h) => h.lane === L && c.t >= h.t - 0.08 && c.t <= h.t + h.len + 0.12)) {
        lane = L;
        break;
      }
    }
    if (lane < 0) continue;
    times.splice(nr.lo, 0, c.t);
    added.push({
      t: c.t,
      lane,
      midi: c.midi,
      perc: c.perc,
      extra: true,
      dormant: true,
    });
  }
  return notes.concat(added).sort((a, b) => a.t - b.t || a.lane - b.lane);
}
const laneOfIdx = (i) => Math.min(3, Math.floor(i / 2.5));
function buildGen(s, di) {
  const d = GEN_DIFF[di],
    M = MOODS[s.mood] || MOODS.minor,
    SCALE = M.scale,
    BARS = s.bars || 32;
  const rng = mulberry32(s.seed * 7 + di * 1013 + 1);
  const spb = 60 / s.bpm,
    bar = spb * 4,
    step = bar / d.grid;
  let notes = [];
  const events = [];
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const prob = d.prob * (s.bpm < 95 && di > 0 ? 1.12 : s.bpm > 150 ? 0.85 : 1);
  function genPhrase() {
    const out = [];
    let idx = ri(3, 6);
    for (let st = 0; st < 4 * d.grid; st++) {
      const onBeat = st % (d.grid / 4) === 0;
      const p = onBeat ? Math.min(0.95, prob + 0.2) : prob * 0.8;
      if (rng() < p) {
        idx = Math.max(0, Math.min(9, idx + ri(-2, 2) + (idx < 2 ? 1 : 0) - (idx > 7 ? 1 : 0)));
        out.push({
          s: st,
          idx,
          chord: rng() < d.chord,
        });
        if (d.sixteenth && rng() < d.sixteenth) {
          const idx2 = Math.max(0, Math.min(9, idx + (rng() < 0.5 ? -2 : 2)));
          out.push({
            s: st + 0.5,
            idx: idx2,
            chord: false,
          });
          idx = idx2;
        }
      }
    }
    return out;
  }
  const phrases = {
    A: genPhrase(),
    B: genPhrase(),
    C: genPhrase(),
    D: genPhrase(),
  };
  const chordTone = (m, t) => {
    const pad = M.prog[Math.floor(t / bar + 1e-6) % 4].pad,
      T = pad.map((x) => x % 12);
    for (let d = 0; d <= 6; d++) {
      if (T.includes((m - d + 120) % 12)) return m - d;
      if (T.includes((m + d) % 12)) return m + d;
    }
    return m;
  };
  const pattern = ['A', 'B', 'A', 'B', 'C', 'C', 'A', 'D', 'C', 'D', 'A', 'B'];
  const nPhr = Math.floor((BARS - 4) / 4);
  for (let b = 2; b < 4; b++)
    for (let q = 0; q < 4; q++) {
      const lane = (b - 2) * 4 + q < 4 ? q : 3 - q;
      notes.push({
        t: b * bar + q * spb,
        lane,
        midi: SCALE[Math.round(lane * 2.5 + 1)],
      });
    }
  for (let pi = 0; pi < nPhr; pi++) {
    const k = pi === nPhr - 1 ? 'A' : pattern[pi % pattern.length];
    const base = (4 + pi * 4) * bar;
    for (const n of phrases[k]) {
      const t = base + n.s * step,
        lane = laneOfIdx(n.idx);
      notes.push({
        t,
        lane,
        midi: SCALE[n.idx],
      });
      if (n.chord) {
        const l2 = (lane + 2) % 4;
        notes.push({
          t,
          lane: l2,
          midi: chordTone(SCALE[Math.min(9, Math.round(l2 * 2.5 + 1))], t),
        });
      }
    }
  }
  notes.push({
    t: BARS * bar,
    lane: 0,
    midi: M.tonic,
  });
  notes.push({
    t: BARS * bar,
    lane: 3,
    midi: M.tonic + 12,
  });
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  const holdP = [0.35, 0.28, 0.22][di];
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.t < 4 * bar || n.t >= BARS * bar) continue;
    if ((notes[i - 1] && notes[i - 1].t === n.t) || (notes[i + 1] && notes[i + 1].t === n.t))
      continue;
    const gapT = (notes[i + 1] ? notes[i + 1].t : BARS * bar) - n.t;
    if (gapT >= spb * 0.95 && rng() < holdP) n.len = Math.min(gapT - spb * 0.3, bar);
  }
  for (const n of notes)
    events.push({
      t: n.t,
      type: 'ghost',
      midi: n.midi + 12,
      dur: n.len || Math.min(0.45, spb * 0.9),
    });
  {
    const step2 = step / 2,
      cands = [];
    let li = 0;
    for (let tt = 4 * bar + step2; tt < BARS * bar - step2; tt += step2) {
      while (li < notes.length - 1 && notes[li + 1].t <= tt) li++;
      const prevLane = notes[li] ? notes[li].lane : 0;
      const lane = (prevLane + 1 + Math.floor(rng() * 3)) % 4;
      cands.push({
        t: tt,
        lane,
        midi: chordTone(SCALE[Math.min(9, Math.round(lane * 2.5 + 1))], tt),
        r: rng(),
      });
    }
    cands.sort((a, b) => a.r - b.r);
    notes = addFeverExtras(notes, cands, di, rng);
  }
  for (let i = 4; i >= 1; i--)
    events.push({
      t: -i * spb,
      type: 'stick',
    });
  for (let b = 0; b < BARS; b++) {
    const ch = M.prog[b % 4],
      t0 = b * bar,
      main = b >= 4;
    events.push({
      t: t0,
      type: 'pad',
      notes: ch.pad,
      dur: bar,
    });
    const kicks = main ? (d.grid >= 8 ? [0, 1.5, 2, 2.5] : [0, 2]) : [0];
    kicks.forEach((k) =>
      events.push({
        t: t0 + k * spb,
        type: 'kick',
      })
    );
    if (main) {
      events.push({
        t: t0 + spb,
        type: 'snare',
      });
      events.push({
        t: t0 + 3 * spb,
        type: 'snare',
      });
      const swing = s.mood === 'blues';
      for (let e = 0; e < 8; e++) {
        const off = swing && e % 2 ? spb * 0.17 : 0;
        events.push({
          t: t0 + (e * spb) / 2 + off,
          type: 'bass',
          midi: ch.root + (e % 2 ? 12 : 0),
          dur: (spb / 2) * 0.85,
        });
      }
    }
    if (b >= 2) {
      const hs = s.bpm >= 140 && main ? 16 : 8;
      for (let h = 0; h < hs; h++)
        events.push({
          t: t0 + (h * bar) / hs,
          type: 'hat',
          open: h % (hs / 2) === hs / 2 - 1,
        });
    }
    if (b === 4 || (b > 4 && (b - 4) % 16 === 0))
      events.push({
        t: t0,
        type: 'crash',
      });
  }
  events.push(
    {
      t: BARS * bar,
      type: 'crash',
    },
    {
      t: BARS * bar,
      type: 'kick',
    },
    {
      t: BARS * bar,
      type: 'pad',
      notes: M.end,
      dur: 2.5,
    }
  );
  events.sort((a, b) => a.t - b.t);
  return {
    kind: 'gen',
    notes,
    events,
    spb,
    phase: 0,
    look: d.look,
    len: BARS * bar,
    end: BARS * bar + 2.6,
  };
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len,
      wr = Math.cos(ang),
      wi = Math.sin(ang),
      h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k,
          b = a + h;
        const tr = re[b] * cr - im[b] * ci,
          ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nc = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nc;
      }
    }
  }
}
const KEY_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KEY_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function detectKey(ch) {
  let best = {
    tonic: 9,
    minor: true,
    r: -9,
  };
  const corr = (prof, rot) => {
    let mx = 0,
      my = 0;
    for (let i = 0; i < 12; i++) {
      mx += ch[(i + rot) % 12];
      my += prof[i];
    }
    mx /= 12;
    my /= 12;
    let n = 0,
      dx = 0,
      dy = 0;
    for (let i = 0; i < 12; i++) {
      const a = ch[(i + rot) % 12] - mx,
        b = prof[i] - my;
      n += a * b;
      dx += a * a;
      dy += b * b;
    }
    return n / Math.sqrt(dx * dy || 1);
  };
  for (let r = 0; r < 12; r++) {
    const a = corr(KEY_MAJ, r),
      b = corr(KEY_MIN, r);
    if (a > best.r)
      best = {
        tonic: r,
        minor: false,
        r: a,
      };
    if (b > best.r)
      best = {
        tonic: r,
        minor: true,
        r: b,
      };
  }
  return {
    tonic: best.tonic,
    minor: best.minor,
  };
}
async function analyzeAudio(chans, srIn, onProg) {
  const L = chans[0].length,
    ds = srIn > 30000 ? 2 : 1,
    n = Math.floor(L / ds),
    sr = srIn / ds;
  const x = new Float32Array(n),
    nc = chans.length;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < ds; k++) {
      const j = i * ds + k;
      for (let c = 0; c < nc; c++) s += chans[c][j];
    }
    x[i] = s / (ds * nc);
  }
  const N = 1024,
    HOP = 256,
    half = N / 2,
    frames = Math.max(0, Math.floor((n - N) / HOP));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const re = new Float32Array(N),
    im = new Float32Array(N),
    prev = new Float32Array(half);
  const flux = new Float32Array(frames),
    cent = new Float32Array(frames),
    energy = new Float32Array(frames);
  const chroma = new Float32Array(frames * 12);
  const binHz = sr / N,
    kMax = Math.min(half, Math.floor(11000 / binHz));
  const kLo = Math.max(1, Math.round(70 / binHz)),
    kHi = Math.min(half, Math.round(2100 / binHz));
  const pcOf = new Int8Array(half);
  for (let k = 1; k < half; k++) {
    const m = 12 * Math.log2((k * binHz) / 440) + 69;
    pcOf[k] = ((Math.round(m) % 12) + 12) % 12;
  }
  const gch = new Float64Array(12);
  for (let f = 0; f < frames; f++) {
    const o = f * HOP;
    for (let i = 0; i < N; i++) {
      re[i] = x[o + i] * win[i];
      im[i] = 0;
    }
    fft(re, im);
    let fl = 0,
      num = 0,
      den = 0;
    const cb = f * 12;
    for (let k = 1; k < kMax; k++) {
      const p2 = re[k] * re[k] + im[k] * im[k],
        mag = Math.sqrt(p2);
      const m = Math.log1p(100 * mag);
      const dd = m - prev[k];
      if (dd > 0) fl += dd;
      prev[k] = m;
      num += k * m;
      den += m;
      if (k >= kLo && k < kHi) {
        chroma[cb + pcOf[k]] += mag;
      }
    }
    for (let c = 0; c < 12; c++) gch[c] += chroma[cb + c];
    let ton = 0;
    for (let c = 0; c < 12; c++) ton += chroma[cb + c];
    flux[f] = fl;
    cent[f] = den > 0 ? (num / den) * binHz : 0;
    energy[f] = ton;
    if (f % 400 === 0) {
      onProg && onProg((f / frames) * 0.95);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  const pre = new Float64Array(frames + 1);
  for (let i = 0; i < frames; i++) pre[i + 1] = pre[i] + flux[i];
  const gmean = pre[frames] / Math.max(1, frames),
    Wn = 16,
    fps = sr / HOP;
  const LAT = (N * 0.5 - HOP * 0.75) / sr + 0.02;
  const key = detectKey(gch);
  const scale = key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const inKey = new Array(12).fill(false);
  scale.forEach((d) => (inKey[(key.tonic + d) % 12] = true));
  const snap = (pc) => {
    if (inKey[pc]) return pc;
    for (let d = 1; d < 6; d++) {
      if (inKey[(pc + d) % 12]) return (pc + d) % 12;
      if (inKey[(pc + 12 - d) % 12]) return (pc + 12 - d) % 12;
    }
    return pc;
  };
  const chromaWin = (f) => {
    const v = new Float32Array(12);
    for (let k = f; k < Math.min(frames, f + 6); k++)
      for (let c = 0; c < 12; c++) v[c] += chroma[k * 12 + c];
    return v;
  };
  const cosSim = (a, b) => {
    let n = 0,
      x = 0,
      y = 0;
    for (let c = 0; c < 12; c++) {
      n += a[c] * b[c];
      x += a[c] * a[c];
      y += b[c] * b[c];
    }
    return n / Math.sqrt(x * y || 1);
  };
  const raw = [];
  for (let i = 3; i < frames - 3; i++) {
    const v = flux[i];
    if (
      v <= flux[i - 1] ||
      v <= flux[i - 2] ||
      v <= flux[i - 3] ||
      v < flux[i + 1] ||
      v < flux[i + 2] ||
      v < flux[i + 3]
    )
      continue;
    const a = Math.max(0, i - Wn),
      b = Math.min(frames, i + Wn + 1),
      lm = (pre[b] - pre[a]) / (b - a);
    if (!(v > lm * 1.35 + gmean * 0.2)) continue;
    const cs = new Float32Array(12);
    for (let f = i; f < Math.min(frames, i + 8); f++)
      for (let c = 0; c < 12; c++) cs[c] += chroma[f * 12 + c];
    let pc = 0;
    for (let c = 1; c < 12; c++) if (cs[c] > cs[pc]) pc = c;
    const ref = chromaWin(i + 2),
      refE = ref.reduce((a, b) => a + b, 0);
    let rp = 0;
    for (let c = 1; c < 12; c++) if (ref[c] > ref[rp]) rp = c;
    const refShare = ref[rp] / (refE || 1);
    let f2 = i + 4,
      bad = 0;
    const lim = Math.min(frames, i + Math.round(fps * 4));
    while (f2 < lim) {
      const w = chromaWin(f2),
        e = w.reduce((a, b) => a + b, 0);
      const ok = e > refE * 0.3 && cosSim(w, ref) > 0.8 && w[rp] / (e || 1) > refShare * 0.6;
      if (ok) bad = 0;
      else if (++bad > 6) break;
      f2 += 2;
    }
    raw.push([i / fps + LAT, v - lm, cent[i], Math.max(0, f2 - bad * 2 - i) / fps, snap(pc)]);
  }
  let bpm = 0,
    phase = 0;
  if (frames > fps * 8) {
    const fm = new Float32Array(frames);
    for (let i = 0; i < frames; i++) fm[i] = Math.max(0, flux[i] - gmean);
    let bestV = -1,
      bestLag = 0;
    const lo = Math.floor((fps * 60) / 180),
      hi = Math.ceil((fps * 60) / 70);
    for (let lag = lo; lag <= hi; lag++) {
      let s = 0;
      for (let i = 0; i + lag < frames; i += 2) s += fm[i] * fm[i + lag];
      const bb = (60 * fps) / lag,
        w = 1 - 0.25 * Math.abs(Math.log2(bb / 120));
      s *= w;
      if (s > bestV) {
        bestV = s;
        bestLag = lag;
      }
    }
    let bp = -1,
      bestPer = bestLag;
    for (let per = bestLag - 1; per <= bestLag + 1; per += 0.05) {
      for (let p = 0; p < per; p += 1) {
        let s = 0;
        for (let x2 = p; x2 < frames; x2 += per) s += fm[Math.round(x2)] || 0;
        if (s > bp) {
          bp = s;
          phase = p;
          bestPer = per;
        }
      }
    }
    bpm = Math.round((6000 * fps) / bestPer) / 100;
    phase = phase / fps + LAT;
  }
  const maxS = raw.reduce((m, o) => Math.max(m, o[1]), 1e-9);
  const cs = raw.map((o) => o[2]).sort((a, b) => a - b),
    q = (p) => cs[Math.min(cs.length - 1, Math.floor(p * cs.length))] || 0;
  const q1 = q(0.25),
    q2 = q(0.5),
    q3 = q(0.75);
  const onsets = raw.map((o) => [
    Math.round(o[0] * 1000) / 1000,
    Math.round((o[1] / maxS) * 100) / 100,
    o[2] < q1 ? 0 : o[2] < q2 ? 1 : o[2] < q3 ? 2 : 3,
    Math.round(o[3] * 100) / 100,
    o[4],
  ]);
  onProg && onProg(1);
  return {
    onsets,
    bpm,
    phase: Math.round(phase * 1000) / 1000,
    key,
  };
}
const midiOfPc = (pc) => 67 + ((pc - 7 + 12) % 12);
function buildAudio(s, di, buf) {
  const P = AUD_DIFF[di],
    dens = s.density || 1,
    off = (s.offset || 0) / 1000,
    dur = s.duration;
  const gap = P.gap / dens,
    keep = Math.min(1, P.keep * dens);
  const rng = mulberry32(hashStr(s.id) + di * 977);
  const ss = s.onsets.map((o) => o[1]).sort((a, b) => a - b);
  const thr = ss[Math.floor((1 - keep) * (ss.length - 1))] || 0;
  const strong = ss[Math.floor(0.85 * (ss.length - 1))] || 1;
  const cand = s.onsets
    .filter((o) => o[1] >= thr && o[0] >= 0.8 && o[0] <= dur - 0.3)
    .sort((a, b) => b[1] - a[1]);
  const acc = [],
    chosen = [];
  for (const o of cand) {
    let lo = 0,
      hi = acc.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (acc[m] < o[0]) lo = m + 1;
      else hi = m;
    }
    if ((lo > 0 && o[0] - acc[lo - 1] < gap) || (lo < acc.length && acc[lo] - o[0] < gap)) continue;
    acc.splice(lo, 0, o[0]);
    chosen.push(o);
  }
  chosen.sort((a, b) => a[0] - b[0]);
  const fallback = [69, 72, 74, 76];
  const notes = [];
  let l1 = -1,
    l2 = -1,
    holdUntil = -1;
  const smart = s.ver >= 4,
    follow = smart && profile.laneMelody !== false;
  let pm = null,
    pl = 1,
    rapK = 0,
    rapS = 0;
  const laneOfMel = (m, coarse) => {
    if (m == null || m < 0) return coarse;
    if (pm == null) pl = coarse;
    else {
      const d = m - pm;
      if (d >= 5) pl = Math.min(3, pl + 2);
      else if (d > 0) pl = Math.min(3, pl + 1);
      else if (d <= -5) pl = Math.max(0, pl - 2);
      else if (d < 0) pl = Math.max(0, pl - 1);
    }
    pm = m;
    return pl;
  };
  const chordAt = (t) => {
    const C = s.chords;
    if (!C || !C.length) return null;
    let lo = 0,
      hi = C.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (C[m][0] <= t) lo = m;
      else hi = m - 1;
    }
    return C[lo];
  };
  const toneAbove = (m, t) => {
    const c = chordAt(t);
    if (!c) return m + (s.key && s.key.minor ? 3 : 4);
    const T = [c[1], (c[1] + (c[2] ? 3 : 4)) % 12, (c[1] + 7) % 12];
    for (let d = 3; d <= 9; d++) if (T.includes((m + d) % 12)) return m + d;
    return m + 7;
  };
  for (let k = 0; k < chosen.length; k++) {
    const o = chosen[k];
    if (o[0] < holdUntil) continue;
    const next = chosen[k + 1];
    let lane = follow
      ? o[6]
        ? o[2] <= 1
          ? rapK++ % 2
          : 2 + (rapS++ % 2)
        : laneOfMel(o[5], o[2])
      : o[2];
    if (lane === l1 && lane === l2) {
      lane = (lane + (rng() < 0.5 ? 1 : 3)) % 4;
      if (follow) pl = lane;
    } else if (!follow && rng() < 0.18) lane = (lane + (rng() < 0.5 ? 1 : 3)) % 4;
    const perc = smart && o[5] === -1;
    const midi = smart && o[5] >= 0 ? o[5] : o[4] != null ? midiOfPc(o[4]) : fallback[lane];
    const n = {
      t: o[0] + off,
      lane,
      midi,
      sus: o[3],
    };
    if (perc) n.perc = true;
    const room = dur - o[0] - 0.3;
    const sus = o[3] != null ? o[3] : ((next ? next[0] : dur) - o[0] - 0.2) * 0.6;
    const len = Math.min(sus - 0.1, room, 4);
    const nh = notes.reduce((c, x) => c + (x.len ? 1 : 0), 0);
    if (len >= P.holdMin && nh < (notes.length + 1) * P.holdRatio * 2 + 1 && rng() < P.holdProb) {
      n.len = Math.round(Math.min(len, 2.5) * 100) / 100;
      holdUntil = o[0] + n.len + gap * 0.6;
    }
    notes.push(n);
    if (!n.len && !perc && P.chord && o[1] >= strong && rng() < P.chord * 2)
      notes.push({
        t: o[0] + off,
        lane: (lane + 2) % 4,
        midi: smart ? toneAbove(midi, o[0]) : midi + (s.key && s.key.minor ? 3 : 4),
      });
    l2 = l1;
    l1 = lane;
  }
  const target = Math.round(notes.length * P.holdRatio);
  let have = notes.filter((n) => n.len).length;
  if (have < target) {
    const cands = [];
    for (let k = 0; k < notes.length; k++) {
      const n = notes[k];
      if (n.len) continue;
      if ((notes[k - 1] && notes[k - 1].t === n.t) || (notes[k + 1] && notes[k + 1].t === n.t))
        continue;
      const room = (notes[k + 1] ? notes[k + 1].t : dur) - n.t - 0.22;
      if (room < P.holdMin) continue;
      cands.push({
        n,
        room,
        score: (n.sus || 0) + room * 0.5,
      });
    }
    cands.sort((a, b) => b.score - a.score);
    for (const c of cands) {
      if (have >= target) break;
      c.n.len =
        Math.round(Math.min(c.room, Math.max(P.holdMin, c.n.sus || 0, c.room * 0.75), 3) * 100) /
        100;
      have++;
    }
  }
  notes.forEach((n) => delete n.sus);
  const chosenT = new Set(notes.map((n) => Math.round((n.t - off) * 1000)));
  const fc = s.onsets
    .filter((o) => o[0] >= 0.8 && o[0] <= dur - 0.3 && !chosenT.has(Math.round(o[0] * 1000)))
    .sort((a, b) => b[1] - a[1])
    .map((o) => ({
      t: o[0] + off,
      lane: o[2],
      midi: smart && o[5] >= 0 ? o[5] : o[4] != null ? midiOfPc(o[4]) : fallback[o[2]],
      perc: smart && o[5] === -1,
    }));
  const allNotes = addFeverExtras(notes, fc, di, rng);
  const events = [
    {
      t: -3,
      type: 'stick',
    },
    {
      t: -2,
      type: 'stick',
    },
    {
      t: -1,
      type: 'stick',
    },
  ];
  const spb = s.bpm ? 60 / s.bpm : 0;
  return {
    kind: 'audio',
    notes: allNotes,
    events,
    spb,
    phase: (s.phase || 0) + off,
    look: P.look,
    len: dur,
    end: dur + 0.8,
    buf,
  };
}
