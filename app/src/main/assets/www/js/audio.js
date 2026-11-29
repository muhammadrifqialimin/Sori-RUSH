let ac = null,
  master = null,
  noiseBuf = null,
  srcNode = null,
  fxIn = null,
  analyser = null,
  freqData = null;
function ensureAudio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
}
function stopSrc() {
  if (srcNode) {
    try {
      srcNode.stop();
      srcNode.disconnect();
    } catch (e) {}
    srcNode = null;
  }
}
function newMaster() {
  stopSrc();
  if (typeof stopHolds === 'function') stopHolds();
  if (master) {
    try {
      master.gain.setValueAtTime(0, ac.currentTime);
      master.disconnect();
    } catch (e) {}
  }
  const comp = ac.createDynamicsCompressor();
  master = ac.createGain();
  master.gain.value = 0.75;
  master.connect(comp);
  comp.connect(ac.destination);
  analyser = ac.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.8;
  comp.connect(analyser);
  freqData = new Uint8Array(analyser.frequencyBinCount);
  fxIn = makeFx(master, 0.32);
}
function makeFx(dest, wetAmt) {
  const inp = ac.createGain(),
    dl = ac.createDelay(1),
    fb = ac.createGain(),
    lp = ac.createBiquadFilter(),
    wet = ac.createGain();
  dl.delayTime.value = 0.23;
  fb.gain.value = 0.3;
  lp.type = 'lowpass';
  lp.frequency.value = 2200;
  wet.gain.value = wetAmt;
  inp.connect(dest);
  inp.connect(dl);
  dl.connect(lp);
  lp.connect(fb);
  fb.connect(dl);
  lp.connect(wet);
  wet.connect(dest);
  return inp;
}
function env(g, t, peak, dur, attack = 0.003) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function osc(type, f, t, dur, peak, filt, dest) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  let node = o;
  if (filt) {
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = filt;
    o.connect(fl);
    node = fl;
  }
  node.connect(g);
  g.connect(dest || master);
  env(g, t, peak, dur);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}
function noise(t, dur, peak, hp, dest) {
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noiseBuf;
  f.type = 'highpass';
  f.frequency.value = hp;
  s.connect(f);
  f.connect(g);
  g.connect(dest || master);
  env(g, t, peak, dur, 0.001);
  s.start(t);
  s.stop(t + dur + 0.05);
}
const TIMBRE = {
  bell: {
    parts: [
      [1, 'sine', 1, 0],
      [2, 'sine', 0.25, 1],
      [3, 'triangle', 0.05, 1],
      [0.5, 'sine', 0.22, 0],
    ],
    lp: 4000,
    oct: 0,
  },
  crystal: {
    parts: [
      [1, 'sine', 1, 0],
      [2.76, 'sine', 0.32, 1],
      [5.4, 'sine', 0.1, 1],
    ],
    lp: 7000,
    oct: 12,
    durMul: 0.8,
  },
  koto: {
    parts: [
      [1, 'triangle', 1, 0],
      [1, 'sawtooth', 0.35, 1],
      [2, 'sine', 0.2, 1],
    ],
    lp: 2600,
    oct: 0,
    bend: -0.012,
    durMul: 0.65,
  },
  water: {
    parts: [
      [1, 'sine', 1, 0],
      [2, 'sine', 0.18, 1],
    ],
    lp: 3500,
    oct: 0,
    glide: 1.5,
    durMul: 0.7,
  },
  chip: {
    parts: [
      [1, 'square', 0.55, 0],
      [2, 'square', 0.12, 1],
    ],
    lp: 6000,
    oct: 0,
    durMul: 0.45,
  },
  warm: {
    parts: [
      [1, 'sawtooth', 0.5, 0],
      [1.006, 'sawtooth', 0.4, 0],
      [0.5, 'sine', 0.4, 0],
    ],
    lp: 1700,
    oct: -12,
    durMul: 0.9,
  },
  synth: {
    parts: [
      [1, 'sawtooth', 0.45, 0],
      [1.008, 'square', 0.22, 0],
      [2, 'sine', 0.18, 1],
    ],
    lp: 3200,
    oct: 0,
    durMul: 0.55,
  },
  space: {
    parts: [
      [1, 'sine', 1, 0],
      [1.004, 'triangle', 0.4, 0],
      [0.996, 'sine', 0.4, 0],
      [2, 'sine', 0.1, 1],
    ],
    lp: 3000,
    oct: 0,
    durMul: 1.5,
  },
};
function tone(kind, t, midi, dur, vol, dest) {
  const T = TIMBRE[kind] || TIMBRE.bell;
  dur *= T.durMul || 1;
  const f = mtof(midi + (T.oct || 0)),
    out = ac.createGain(),
    lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = T.lp;
  lp.connect(out);
  out.connect(dest || fxIn);
  if (kind === 'koto') {
    lp.frequency.setValueAtTime(T.lp, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + 0.35);
  }
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  out.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.14);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  T.parts.forEach(([m, type, a, fast]) => {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    if (T.glide) {
      o.frequency.setValueAtTime(f * m * T.glide, t);
      o.frequency.exponentialRampToValueAtTime(f * m, t + 0.06);
    } else o.frequency.setValueAtTime(f * m, t);
    if (T.bend) o.frequency.exponentialRampToValueAtTime(f * m * (1 + T.bend), t + dur);
    g.gain.setValueAtTime(a, t);
    if (fast) g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.45);
    o.connect(g);
    g.connect(lp);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}
function sustain(kind, midi, vol) {
  const T = TIMBRE[kind] || TIMBRE.bell;
  const t = ac.currentTime,
    f = mtof(midi + (T.oct || 0)),
    out = ac.createGain(),
    lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = Math.min(2600, T.lp);
  lp.connect(out);
  out.connect(fxIn);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.03);
  out.gain.exponentialRampToValueAtTime(vol * 0.6, t + 0.35);
  const lfo = ac.createOscillator(),
    lg = ac.createGain();
  lfo.frequency.value = 5.2;
  lg.gain.value = f * 0.004;
  lfo.connect(lg);
  lfo.start(t);
  const wave = kind === 'chip' ? 'square' : kind === 'warm' ? 'sawtooth' : 'sine';
  const oscs = [
    [1, wave, kind === 'chip' ? 0.4 : 1],
    [2, 'sine', 0.15],
    [1.003, 'triangle', 0.35],
  ].map(([m, type, a]) => {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.value = f * m;
    lg.connect(o.frequency);
    g.gain.value = a;
    o.connect(g);
    g.connect(lp);
    o.start(t);
    return o;
  });
  let stopped = false;
  return {
    wobble(v) {
      if (stopped) return;
      const n = ac.currentTime;
      lg.gain.setTargetAtTime(f * (0.004 + 0.035 * v), n, 0.03);
      lfo.frequency.setTargetAtTime(5.2 + 3 * v, n, 0.05);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const n = ac.currentTime;
      try {
        out.gain.cancelScheduledValues(n);
        out.gain.setValueAtTime(Math.max(out.gain.value, 0.0002), n);
        out.gain.exponentialRampToValueAtTime(0.0001, n + 0.35);
        oscs.forEach((o) => o.stop(n + 0.4));
        lfo.stop(n + 0.4);
      } catch (e) {}
    },
  };
}
function padNotes(t, ns, dur, vol, dest) {
  ns.forEach((m) => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      f = ac.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.value = mtof(m);
    f.type = 'lowpass';
    f.frequency.value = 900;
    o.connect(f);
    f.connect(g);
    g.connect(dest || master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.setValueAtTime(vol, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}
const SFX = {
  kick(t, dest) {
    const o = osc('sine', 150, t, 0.32, 0.9, 0, dest);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
  },
  snare(t) {
    noise(t, 0.17, 0.45, 1400);
    osc('triangle', 190, t, 0.09, 0.3);
  },
  hat(t, open) {
    noise(t, open ? 0.14 : 0.04, open ? 0.12 : 0.1, 7500);
  },
  crash(t) {
    noise(t, 1.6, 0.28, 3500);
  },
  stick(t) {
    osc('square', 1500, t, 0.04, 0.12);
  },
  bass(t, m, dur) {
    osc('sawtooth', mtof(m), t, dur, 0.22, 500);
  },
  pad(t, ns, dur) {
    padNotes(t, ns, dur, 0.035);
  },
  ghost(t, m, dur) {
    tone(curTheme().sound, t, m, Math.max(0.5, dur + 0.3), 0.035);
  },
  hit(m, kind, when) {
    tone(curTheme().sound, when || ac.currentTime, m, 1.1, kind === 'gen' ? 0.15 : 0.12);
  },
  tick(when, accent) {
    const t = when || ac.currentTime;
    const o = osc('triangle', accent ? 1250 : 980, t, 0.07, accent ? 0.14 : 0.1, 5000);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.05);
    noise(t, 0.03, accent ? 0.07 : 0.05, 3500);
  },
  arp(notes, gap, vol) {
    const t0 = ac.currentTime;
    notes.forEach((m, i) => tone(curTheme().sound, t0 + i * gap, m, 0.9, vol));
  },
  od() {
    const t = ac.currentTime,
      o = ac.createOscillator(),
      g = ac.createGain(),
      f = ac.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(1600, t + 0.6);
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 3;
    o.connect(f);
    f.connect(g);
    g.connect(master);
    env(g, t, 0.18, 0.75, 0.05);
    o.start(t);
    o.stop(t + 0.8);
    noise(t + 0.1, 0.5, 0.12, 4000);
  },
  gong() {
    const t = ac.currentTime;
    [55, 82.4, 110, 164.8].forEach((f, i) => {
      osc('sine', f * (1 + i * 0.003), t, 2.6, 0.14 / (i + 1), 2000);
    });
    noise(t, 0.4, 0.05, 2000);
  },
  taiko(t, big, dest) {
    t = t || ac.currentTime;
    const o = osc('sine', big ? 95 : 130, t, 0.5, big ? 0.32 : 0.2, 900, dest);
    o.frequency.exponentialRampToValueAtTime(big ? 48 : 70, t + 0.18);
    noise(t, 0.05, big ? 0.06 : 0.04, 300, dest);
  },
  ding() {
    const t = ac.currentTime;
    tone('crystal', t, 84, 0.6, 0.08);
    tone('crystal', t + 0.08, 91, 0.6, 0.07);
  },
  fail() {
    const t = ac.currentTime;
    const o = osc('sawtooth', 220, t, 1.2, 0.12, 900);
    o.frequency.exponentialRampToValueAtTime(55, t + 1.1);
  },
};
function uiSound(kind) {
  if (!ac || ac.state !== 'running') return;
  const d = ac.destination,
    t = ac.currentTime;
  if (kind === 'tap') osc('triangle', 880, t, 0.06, 0.04, 3000, d);
  else if (kind === 'coin') {
    osc('square', 988, t, 0.08, 0.05, 4000, d);
    osc('square', 1319, t + 0.07, 0.18, 0.05, 4000, d);
  } else if (kind === 'buy') {
    [784, 988, 1175, 1568].forEach((f, i) => osc('triangle', f, t + i * 0.06, 0.25, 0.06, 5000, d));
  } else if (kind === 'no') osc('square', 180, t, 0.18, 0.05, 900, d);
}
const MENU_BPM = 96;
let MENU_SPB = 60 / MENU_BPM,
  menuStyle = '';
let menuTimer = null,
  menuNext = 0,
  menuStep = 0,
  menuGain = null,
  menuFx = null,
  menuStart = 0;
function startMenuMusic() {
  if (!ac || !profile.music || menuTimer || ac.state !== 'running') return;
  menuGain = ac.createGain();
  menuGain.gain.setValueAtTime(0.0001, ac.currentTime);
  menuGain.gain.exponentialRampToValueAtTime(0.8, ac.currentTime + 1.5);
  menuGain.connect(ac.destination);
  menuFx = makeFx(menuGain, 0.4);
  menuNext = ac.currentTime + 0.1;
  menuStart = menuNext;
  menuStep = 0;
  menuTimer = setInterval(menuSched, 50);
  menuSched();
}
function stopMenuMusic() {
  if (!menuTimer) return;
  clearInterval(menuTimer);
  menuTimer = null;
  const g = menuGain;
  try {
    g.gain.cancelScheduledValues(ac.currentTime);
    g.gain.setValueAtTime(Math.max(g.gain.value, 0.0002), ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.6);
  } catch (e) {}
  setTimeout(() => {
    try {
      g.disconnect();
    } catch (e) {}
  }, 900);
}
function menuSched() {
  const th = curTheme(),
    M = MOODS[th.mood] || MOODS.minor;
  const style = (th.menu && th.menu.style) || 'basic',
    bpm = (th.menu && th.menu.bpm) || MENU_BPM;
  if (style !== menuStyle || Math.abs(60 / bpm - MENU_SPB) > 1e-6) {
    if (menuStyle) {
      menuStart = menuNext;
      menuStep = 0;
    }
    menuStyle = style;
    MENU_SPB = 60 / bpm;
  }
  const e = MENU_SPB / 2;
  while (menuNext < ac.currentTime + 0.3) {
    const t = menuNext,
      bar = Math.floor(menuStep / 8),
      pos = menuStep % 8,
      ch = M.prog[bar % 4];
    const arp = [0, 1, 2, 1, 2, 0, 1, 2][pos],
      kick = (f, v) => {
        const o = osc('sine', f, t, 0.25, v, 0, menuGain);
        o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      };
    if (style === 'koto') {
      if (pos === 0) padNotes(t, ch.pad, MENU_SPB * 4, 0.014, menuGain);
      if (pos % 2 === 0 || pos === 5)
        tone(
          'koto',
          t,
          ch.pad[[0, 2, 1, 2, 0, 1, 2, 1][pos]] + 12 + (pos === 6 ? 12 : 0),
          1.1,
          0.034,
          menuFx
        );
      if (pos === 0 && bar % 2 === 0) tone('bell', t, ch.pad[0] + 24, 1.6, 0.012, menuFx);
    } else if (style === 'chip') {
      if (pos % 2 === 0)
        osc(
          'square',
          440 * Math.pow(2, (ch.pad[0] - 21 - 69) / 12),
          t,
          e * 0.9,
          0.05,
          1200,
          menuGain
        );
      tone('chip', t, ch.pad[arp] + 12, 0.18, 0.022, menuFx);
      tone('chip', t + e / 2, ch.pad[(arp + 1) % 3] + 24, 0.12, 0.014, menuFx);
      if (pos === 0 || pos === 4) noise(t, 0.08, 0.05, 1500, menuGain);
      if (pos % 2) noise(t, 0.03, 0.03, 9000, menuGain);
    } else if (style === 'rock') {
      if (pos === 0 || pos === 3 || pos === 4) kick(110, 0.32);
      if (pos === 2 || pos === 6) noise(t, 0.16, 0.08, 1200, menuGain);
      noise(t, 0.03, 0.02, 8000, menuGain);
      osc(
        'sawtooth',
        440 * Math.pow(2, (ch.pad[0] - 24 - 69) / 12),
        t,
        e * 0.95,
        0.06,
        700,
        menuGain
      );
      if (pos === 0) padNotes(t, ch.pad, MENU_SPB * 4, 0.016, menuGain);
    } else if (style === 'taiko') {
      if (pos === 0 || pos === 3 || pos === 4 || (pos === 7 && bar % 2))
        SFX.taiko(t, pos === 0, menuGain);
      if (pos === 0 && bar % 4 === 0) SFX.gong && osc('sine', 82.4, t, 2.4, 0.05, 1500, menuGain);
      if (pos === 0) padNotes(t, ch.pad, MENU_SPB * 4, 0.016, menuGain);
      if (pos === 0 || pos === 3 || pos === 6)
        tone(th.sound, t, ch.pad[[2, 1, 0][(pos / 3) | 0]] + 12, 0.9, 0.03, menuFx);
    } else if (style === 'arp') {
      if (pos === 0 || pos === 4) kick(130, 0.26);
      if (pos === 2 || pos === 6) noise(t, 0.04, 0.03, 7000, menuGain);
      for (let k = 0; k < 2; k++)
        tone(
          th.sound,
          t + (k * e) / 2,
          ch.pad[(pos * 2 + k) % 3] + 12 + ((pos * 2 + k) % 4 === 3 ? 12 : 0),
          0.25,
          0.022,
          menuFx
        );
      if (pos === 0) padNotes(t, ch.pad, MENU_SPB * 4, 0.018, menuGain);
    } else if (style === 'ambient') {
      if (pos === 0) padNotes(t, ch.pad, MENU_SPB * 4.2, 0.026, menuGain);
      if (pos === 0 && bar % 2 === 0) {
        const o = osc('sine', 60, t, 1.2, 0.12, 0, menuGain);
        o.frequency.exponentialRampToValueAtTime(40, t + 0.8);
      }
      if (pos === 3 || pos === 6)
        tone(th.sound, t, ch.pad[(bar + pos) % 3] + 24, 1.8, 0.018, menuFx);
    } else {
      if (pos === 0) padNotes(t, ch.pad, MENU_SPB * 4, 0.02, menuGain);
      if (pos === 0 || pos === 4) kick(120, 0.25);
      if (pos === 2 || pos === 6) noise(t, 0.05, 0.03, 8000, menuGain);
      tone(th.sound, t, ch.pad[arp] + 12 + (pos === 7 ? 12 : 0), 0.7, 0.028, menuFx);
    }
    menuStep++;
    menuNext += e;
  }
}
function menuClock() {
  return ac && menuTimer ? ac.currentTime - menuStart : performance.now() / 1000;
}
function sweepNoise(t, dur, peak, type, f0, f1, q, dest) {
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noiseBuf;
  s.loop = true;
  f.type = type;
  f.Q.value = q || 1;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(dest || master);
  env(g, t, peak, dur, 0.04);
  s.start(t);
  s.stop(t + dur + 0.05);
}
function sweepOsc(type, f0, f1, t, dur, peak, filt, dest) {
  const o = osc(type, f0, t, dur, peak, filt, dest);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  return o;
}
SFX.boom = function () {
  if (!ac || !master) return;
  const t = ac.currentTime + Math.random() * 0.05;
  sweepOsc('sine', 120, 40, t, 0.4, 0.12);
  noise(t, 0.5, 0.06, 900);
  noise(t + 0.08, 0.6, 0.03, 4000);
};
SFX.themeFever = function (id) {
  const t = ac.currentTime,
    th = curTheme(),
    M = MOODS[th.mood] || MOODS.minor;
  if (id === 'naga') {
    SFX.gong();
    sweepNoise(t, 1.1, 0.16, 'lowpass', 900, 160, 2);
    sweepOsc('sawtooth', 95, 48, t, 1.0, 0.07, 500);
  } else if (id === 'siber') {
    sweepOsc('sawtooth', 110, 112, t, 0.45, 0.05, 900);
    for (let i = 0; i < 8; i++) osc('square', 120, t + i * 0.05, 0.03, 0.03, 1500);
    sweepOsc('sawtooth', 220, 880, t + 0.4, 0.7, 0.06, 3000);
    [0, 4, 7, 12].forEach((s, i) => tone('synth', t + 0.5 + i * 0.08, M.tonic + 12 + s, 0.4, 0.07));
  } else if (id === 'galaksi') {
    sweepNoise(t, 1.2, 0.14, 'bandpass', 300, 6000, 3);
    [0, 7, 12, 19, 24].forEach((s, i) =>
      tone('space', t + 0.3 + i * 0.07, M.tonic + 12 + s, 0.9, 0.05)
    );
  } else if (id === 'sakura') {
    M.scale.slice(0, 8).forEach((m, i) => tone('koto', t + i * 0.045, m + 12, 0.6, 0.06));
    sweepOsc('sine', 90, 55, t + 0.9, 0.3, 0.25);
    noise(t + 0.9, 0.08, 0.06, 600);
  } else if (id === 'retro') {
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) =>
      tone('chip', t + i * 0.05, M.tonic + 12 + s, 0.15, 0.08)
    );
  } else if (id === 'inferno') {
    sweepNoise(t, 0.9, 0.15, 'lowpass', 400, 3000, 1);
    [1, 2.76, 5.4].forEach((m, i) => osc('triangle', 220 * m, t + 0.5, 1.2, 0.05 / (i + 1), 6000));
  } else if (id === 'salju') {
    [0, 7, 12, 19, 24, 31].forEach((s, i) =>
      tone('crystal', t + i * 0.06, M.tonic + 12 + s, 0.8, 0.05)
    );
  } else if (id === 'samudra') {
    sweepNoise(t, 1.0, 0.12, 'lowpass', 300, 2500, 1);
    [0, 4, 7, 12].forEach((s, i) => tone('water', t + 0.2 + i * 0.09, M.tonic + 12 + s, 0.6, 0.07));
  } else SFX.arp([72, 76, 79, 84, 88], 0.07, 0.09);
};
SFX.themeOd = function (id) {
  const t = ac.currentTime;
  if (id === 'naga') {
    sweepNoise(t, 1.4, 0.18, 'lowpass', 2500, 300, 1);
    sweepOsc('sawtooth', 70, 40, t, 1.2, 0.06, 400);
  } else if (id === 'siber') {
    for (let i = 0; i < 14; i++)
      osc('square', 900 + Math.random() * 900, t + i * 0.05, 0.03, 0.025, 4000);
    sweepNoise(t + 0.75, 0.3, 0.12, 'highpass', 2000, 8000, 1);
  } else if (id === 'galaksi') {
    sweepOsc('sine', 400, 40, t, 0.7, 0.14);
    sweepNoise(t + 0.55, 0.9, 0.12, 'bandpass', 200, 5000, 2);
  } else if (id === 'sakura') {
    [0, 5, 7, 12, 17, 19, 24].forEach((s, i) => tone('crystal', t + i * 0.05, 69 + s, 0.8, 0.04));
  } else if (id === 'retro') {
    sweepOsc('square', 200, 1600, t, 0.6, 0.05, 5000);
  } else if (id === 'inferno') {
    sweepOsc('sine', 140, 30, t, 0.8, 0.3);
    noise(t, 0.9, 0.18, 300);
  } else if (id === 'salju') {
    for (let i = 0; i < 10; i++)
      osc('triangle', 2000 + Math.random() * 3000, t + 0.45 + i * 0.02, 0.15, 0.03, 8000);
  }
};
function choir(t, midis, dur, vol) {
  midis.forEach((m) => {
    const f = mtof(m);
    [
      [700, 1.0],
      [1150, 0.6],
      [2600, 0.25],
    ].forEach(([fm, a]) => {
      const o = ac.createOscillator(),
        bp = ac.createBiquadFilter(),
        g = ac.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      o.detune.setValueAtTime((Math.random() - 0.5) * 12, t);
      bp.type = 'bandpass';
      bp.frequency.value = fm;
      bp.Q.value = 6;
      o.connect(bp);
      bp.connect(g);
      g.connect(master);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * a, t + dur * 0.3);
      g.gain.setValueAtTime(vol * a, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  });
}
SFX.legendBeat = function (id, t, b, tonic, spb) {
  const pent = [0, 2, 4, 7, 9, 12, 14];
  if (id === 'naga') {
    if (b % 16 === 0) {
      osc('sine', 82.4, t, 2.2, 0.05, 1500);
      noise(t, 0.3, 0.015, 2500);
    }
    if (b % 8 === 4)
      tone('koto', t, tonic + 12 + pent[Math.floor(Math.random() * pent.length)], 0.9, 0.03);
  } else if (id === 'siber') {
    const o = osc('sine', mtof(tonic - 24), t, spb * 0.55, 0.11, 400);
    o.frequency.exponentialRampToValueAtTime(mtof(tonic - 24) * 0.8, t + spb * 0.5);
    noise(t + spb / 2, 0.04, 0.015, 9000);
  } else if (id === 'galaksi') {
    if (b % 8 === 0) choir(t, [tonic, tonic + 7, tonic + 12], spb * 8.2, 0.012);
    if (b % 4 === 2) tone('space', t, tonic + 24 + pent[Math.floor(Math.random() * 5)], 1.4, 0.012);
  }
};
(function () {
  const oldF = SFX.themeFever,
    oldO = SFX.themeOd;
  const crack = (t, v) => {
    noise(t, 0.08, v, 1800);
    noise(t, 1.6, v * 0.45, 60);
    sweepNoise(t, 1.8, v * 0.5, 'lowpass', 1200, 80, 1);
  };
  const roar = (t, v) => {
    sweepNoise(t, 1.1, v, 'lowpass', 900, 140, 3);
    const o = sweepOsc('sawtooth', 110, 46, t, 1.0, v * 0.45, 600);
    o.detune.setValueAtTime(-20, t);
    const o2 = sweepOsc('square', 74, 38, t + 0.02, 0.95, v * 0.22, 420);
    o2.detune.setValueAtTime(15, t);
  };
  const swell = (t, ms, dur, v, wave, lp) =>
    ms.forEach((m) => {
      const o = ac.createOscillator(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      o.type = wave || 'sawtooth';
      o.frequency.value = mtof(m);
      o.detune.value = (Math.random() - 0.5) * 14;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lp * 0.3, t);
      f.frequency.exponentialRampToValueAtTime(lp, t + dur);
      o.connect(f);
      f.connect(g);
      g.connect(master);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
      o.start(t);
      o.stop(t + dur + 0.3);
    });
  const sub = (t, f0, f1, dur, v) => sweepOsc('sine', f0, f1, t, dur, v);
  SFX.themeFever = function (id) {
    if (!ac || !master) return;
    const t = ac.currentTime,
      T = (MOODS[curTheme().mood] || MOODS.minor).tonic;
    if (id === 'naga') {
      let tt = t;
      for (let i = 0; i < 9; i++) {
        SFX.taiko(tt, i === 8);
        tt += 0.11 * Math.pow(0.86, i);
      }
      const hit = tt + 0.02;
      SFX.gong();
      swell(t, [T, T + 7, T + 12], hit - t, 0.03, 'sawtooth', 1800);
      sub(hit, 90, 34, 0.9, 0.35);
      noise(hit, 0.25, 0.12, 300);
      roar(hit + 0.05, 0.16);
      const pent = [0, 2, 4, 7, 9];
      for (let i = 0; i < 12; i++)
        tone('koto', hit + 0.1 + i * 0.03, T + pent[i % 5] + Math.floor(i / 5) * 12, 0.7, 0.05);
      tone('crystal', hit + 0.5, T + 19, 1.4, 0.05);
    } else if (id === 'siber') {
      for (let i = 0; i < 10; i++)
        osc('square', 300 + (i % 3) * 420, t + i * 0.035, 0.025, 0.035, 5000);
      sweepOsc('sawtooth', 180, 2400, t + 0.3, 0.38, 0.05, 6000);
      sweepNoise(t + 0.3, 0.38, 0.07, 'highpass', 800, 9000, 1);
      const hit = t + 0.7;
      [0, 3, 7, 10, 12].forEach((s) => {
        const o = osc('sawtooth', mtof(T + 12 + s), hit, 0.9, 0.035, 2600);
        o.detune.setValueAtTime(-12, hit);
        const o2 = osc('sawtooth', mtof(T + 12 + s), hit, 0.9, 0.03, 2600);
        o2.detune.setValueAtTime(12, hit);
      });
      sub(hit, 70, 32, 1.1, 0.4);
      noise(hit, 0.12, 0.14, 1200);
      noise(hit + 0.25, 0.08, 0.06, 1500);
      [0, 7, 12, 19].forEach((s, i) => tone('synth', hit + 0.12 + i * 0.07, T + 12 + s, 0.3, 0.05));
    } else if (id === 'galaksi') {
      sweepNoise(t, 0.75, 0.12, 'bandpass', 400, 9000, 2);
      swell(t, [T, T + 7, T + 16], 0.75, 0.025, 'triangle', 3000);
      const hit = t + 0.78;
      sub(hit, 110, 28, 1.4, 0.38);
      sweepNoise(hit, 1.2, 0.14, 'bandpass', 6000, 300, 3);
      noise(hit, 0.2, 0.08, 500);
      [0, 7, 12, 16, 19, 24].forEach((s, i) =>
        tone('space', hit + 0.05 + i * 0.06, T + 12 + s, 1.2, 0.045)
      );
      for (let i = 0; i < 6; i++)
        tone(
          'crystal',
          hit + 0.4 + i * 0.09 + Math.random() * 0.03,
          T + 19 + [0, 4, 7, 12, 7, 4][i],
          0.5,
          0.03
        );
      choir(hit, [T + 12, T + 19, T + 24], 1.8, 0.016);
    } else oldF(id);
  };
  SFX.themeOd = function (id) {
    if (!ac || !master) return;
    const t = ac.currentTime,
      T = (MOODS[curTheme().mood] || MOODS.minor).tonic;
    if (id === 'naga') {
      crack(t, 0.22);
      roar(t + 0.15, 0.2);
      [0, 0.22, 0.44].forEach((d, i) => SFX.taiko(t + 0.3 + d, i === 2));
      swell(t + 0.2, [T - 12, T - 5, T], 0.6, 0.035, 'sawtooth', 1200);
    } else if (id === 'siber') {
      for (let i = 0; i < 6; i++) osc('square', i % 2 ? 1100 : 820, t + i * 0.12, 0.11, 0.04, 3000);
      for (let i = 0; i < 16; i++)
        osc('square', 400 + Math.random() * 1800, t + 0.7 + i * 0.02, 0.018, 0.03, 6000);
      sub(t + 0.75, 80, 30, 1.0, 0.4);
      noise(t + 0.75, 0.15, 0.12, 900);
    } else if (id === 'galaksi') {
      sub(t, 200, 22, 1.6, 0.36);
      sweepNoise(t, 1.4, 0.13, 'lowpass', 5000, 120, 2);
      choir(t + 0.2, [T, T + 7, T + 15], 2.0, 0.02);
      for (let i = 0; i < 5; i++) tone('space', t + 0.6 + i * 0.1, T + 24 - i * 3, 0.8, 0.04);
    } else oldO(id);
  };
})();
const SFX_PRE = {},
  SFX_PRE_P = {};
function preRenderSfx(key, fn, dur) {
  if (SFX_PRE[key]) return Promise.resolve(SFX_PRE[key]);
  if (SFX_PRE_P[key]) return SFX_PRE_P[key];
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !ac) return Promise.resolve(null);
  let off;
  try {
    off = new OAC(2, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  } catch (e) {
    return Promise.resolve(null);
  }
  const sv = [ac, master, fxIn];
  try {
    ac = off;
    master = off.createGain();
    master.connect(off.destination);
    fxIn = makeFx(master, 0.32);
    fn();
  } catch (e) {
    ac = sv[0];
    master = sv[1];
    fxIn = sv[2];
    return Promise.resolve(null);
  }
  ac = sv[0];
  master = sv[1];
  fxIn = sv[2];
  return (SFX_PRE_P[key] = new Promise((res) => {
    const done = (b) => {
      SFX_PRE[key] = b;
      delete SFX_PRE_P[key];
      res(b);
    };
    try {
      const p = off.startRendering();
      if (p && p.then) p.then(done, () => res(null));
      else off.oncomplete = (e) => done(e.renderedBuffer);
    } catch (e) {
      res(null);
    }
  }));
}
function playPre(b) {
  if (!ac || !master || !b) return false;
  try {
    const s = ac.createBufferSource();
    s.buffer = b;
    s.connect(master);
    s.start();
    return true;
  } catch (e) {
    return false;
  }
}
(function () {
  const rawF = SFX.themeFever,
    rawO = SFX.themeOd;
  const keyOf = (k, id) => k + '|' + id + '|' + (MOODS[curTheme().mood] || MOODS.minor).tonic;
  SFX.themeFever = function (id) {
    const b = SFX_PRE[keyOf('f', id)];
    if (!playPre(b)) {
      rawF(id);
      preRenderSfx(keyOf('f', id), () => rawF(id), 3.6);
    }
  };
  SFX.themeOd = function (id) {
    const b = SFX_PRE[keyOf('o', id)];
    if (!playPre(b)) {
      rawO(id);
      preRenderSfx(keyOf('o', id), () => rawO(id), 3.4);
    }
  };
  window.prewarmSfx = function (th) {
    if (!th || !ac) return Promise.resolve();
    const id = th.id;
    return Promise.all([
      preRenderSfx(keyOf('f', id), () => rawF(id), 3.6),
      preRenderSfx(keyOf('o', id), () => rawO(id), 3.4),
    ]).catch(() => {});
  };
})();
(function () {
  const raw = SFX.boom;
  SFX.boom = function () {
    if (!ac || !master) return;
    const b = SFX_PRE['boom'];
    if (b) {
      try {
        const s = ac.createBufferSource();
        s.buffer = b;
        s.playbackRate.value = 0.9 + Math.random() * 0.2;
        s.connect(master);
        s.start(ac.currentTime + Math.random() * 0.05);
        return;
      } catch (e) {}
    }
    raw();
    preRenderSfx('boom', () => raw(), 1.0);
  };
  const pw = window.prewarmSfx;
  window.prewarmSfx = (th) =>
    Promise.all([pw(th), preRenderSfx('boom', () => raw(), 1.0)]).catch(() => {});
})();
(function () {
  const raw = SFX.gong;
  if (!raw) return;
  SFX.gong = function () {
    if (!ac || !master) return;
    const b = SFX_PRE['gong'];
    if (b && playPre(b)) return;
    raw();
  };
  const pw = window.prewarmSfx;
  window.prewarmSfx = (th) =>
    Promise.all([pw(th), preRenderSfx('gong', () => raw(), 2.8)]).catch(() => {});
})();
