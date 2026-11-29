const DIFF_NAMES = ['GAMPANG', 'SEDANG', 'SUSAH'];
const KEYMAP = {
  a: 0,
  w: 1,
  s: 2,
  d: 3,
  arrowleft: 0,
  arrowup: 1,
  arrowdown: 2,
  arrowright: 3,
};
let song = null,
  diffIdx = 0,
  startAt = 0,
  evIdx = 0,
  schedTimer = null,
  curSong = null;
let state = 'menu',
  score = 0,
  combo = 0,
  maxCombo = 0,
  counts = null;
let pressed = [false, false, false, false],
  flash = [0, 0, 0, 0],
  judgeText = null,
  particles = [],
  banner = null,
  tipText = null;
let bufCache = {
  id: null,
  buf: null,
  song: null,
};
let activeHolds = [],
  awaitRel = [];
let cinePendAt = -1,
  cineUntil = -1,
  bendK = 0,
  cineLen = 1.6,
  warming = false,
  runId = 0,
  hitVoices = [];
let health = 60,
  energy = 0,
  odUntil = -1,
  autoUntil = -1,
  shieldLeft = 0,
  reviveLeft = 0;
let loadout = [],
  usedActive = {},
  lookMul = 1,
  wob = [0, 0, 0, 0],
  shiftDown = false;
let feverAt = 50,
  win = {
    perfect: 0.05,
    great: 0.1,
    good: 0.15,
  },
  failedRun = false;
const has = (id) => loadout.includes(id);
const perma = (id) => !!(profile.perma && profile.perma[id]);
const odDur = () => (has('odLong') ? 12 : CFG.energy.odDur);
let regenAcc = 0;
const OD_COLOR = '#5fd8ff';
function now() {
  return ac ? ac.currentTime - startAt : 0;
}
const fever = () => combo >= feverAt;
const odActive = () => state !== 'menu' && now() >= 0 && odUntil > now();
function baseMult() {
  return Math.min(4, 1 + Math.floor(combo / 10));
}
function mult() {
  let m =
    baseMult() *
    (fever() ? 2 : 1) *
    (odActive() ? CFG.energy.odMult : 1) *
    (has('score15') ? 1.5 : 1);
  return Math.min(CFG.multCap, m);
}
function lookNow() {
  return (
    song.look *
    (has('santai') ? 1.25 : 1) *
    lookMul *
    (mgMode === 'survival' ? survivalSpeed(now()) : 1)
  );
}
function stopHolds() {
  activeHolds.forEach((n) => {
    n.holding = false;
    n.snd && n.snd.stop();
  });
  activeHolds = [];
  awaitRel = [];
}
const bgv = $('bgv');
let vidCache = {
    id: null,
    url: null,
  },
  vidOn = false,
  vidLoop = false,
  vidOff = 0,
  vidCheck = 0;
function dropVidCache() {
  if (vidCache.url) URL.revokeObjectURL(vidCache.url);
  vidCache = {
    id: null,
    url: null,
  };
}
async function prepVideo(s) {
  stopVideo();
  if (!s.video || profile.videoMode === 'off') return;
  try {
    if (vidCache.id !== s.id) {
      dropVidCache();
      let blob;
      if (s.video === 'self') {
        const ab = await DB.getAudio(s.id);
        blob = new Blob([ab], {
          type: s.videoMime || 'video/mp4',
        });
      } else {
        const v = await DB.getVideo(s.id);
        if (!v) return;
        blob =
          v instanceof Blob
            ? v
            : new Blob([v], {
                type: s.videoMime || 'video/mp4',
              });
      }
      vidCache = {
        id: s.id,
        url: URL.createObjectURL(blob),
      };
    }
    if (bgv.src !== vidCache.url) bgv.src = vidCache.url;
    bgv.muted = true;
    bgv.loop = s.type === 'gen';
    await new Promise((res) => {
      if (bgv.readyState >= 1) return res();
      bgv.onloadedmetadata = res;
      bgv.onerror = res;
      setTimeout(res, 5000);
    });
    if (!bgv.duration || isNaN(bgv.duration)) return;
    vidLoop = s.type === 'gen';
    vidOff = s.vOff || 0;
    vidCheck = 0;
    try {
      bgv.currentTime = Math.max(0, vidOff);
    } catch (e) {}
    bgv.style.display = 'block';
    vidOn = true;
  } catch (e) {
    console.warn('video', e);
    stopVideo();
  }
}
function syncVideo(t) {
  if (!vidOn) return;
  const D = bgv.duration;
  let vt = t + vidOff;
  if (vidLoop && vt > 0) vt = vt % D;
  if (vt < 0 || vt > D) {
    if (!bgv.paused) bgv.pause();
    return;
  }
  if (bgv.paused) {
    try {
      bgv.currentTime = vt;
    } catch (e) {}
    bgv.play().catch(() => {});
    return;
  }
  const n = performance.now();
  if (n - vidCheck > 800) {
    vidCheck = n;
    if (Math.abs(bgv.currentTime - vt) > 0.2) bgv.currentTime = vt;
  }
}
function stopVideo() {
  vidOn = false;
  try {
    bgv.pause();
  } catch (e) {}
  bgv.style.display = 'none';
}
async function getBuffer(s) {
  if (bufCache.id === s.id && bufCache.buf) return bufCache.buf;
  show('loadScr');
  $('lTitle').textContent = 'Bentar, lagi nyiapin lagunya…';
  $('lBar').style.width = '50%';
  $('lInfo').textContent = s.name;
  const ab = await DB.getAudio(s.id);
  if (!ab) throw new Error('File lagu hilang');
  const buf = await ac.decodeAudioData(ab.slice(0));
  bufCache = {
    id: s.id,
    buf,
    song: s,
  };
  return buf;
}
async function startGame(s, d, items) {
  if (!s) return;
  ensureAudio();
  stopMenuMusic();
  curSong = s;
  diffIdx = d;
  if (!s.mg) {
    profile.lastPlayed[s.id] = Date.now();
    profile.lastSong = s.id;
    mgMode = null;
  }
  legendFx = [];
  loadout = (items || []).filter((id) => (profile.items[id] || 0) > 0);
  loadout.forEach((id) => profile.items[id]--);
  saveProfile();
  gameThemeId = profile.trial || null;
  applyThemeCss();
  {
    const th0 = curTheme();
    if (th0.three && profile.quality !== 'low' && typeof BG3D !== 'undefined') {
      const raf2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const built = BG3D.ready && BG3D.ready(th0.id);
      if (!built || BG3D.warmLeft() > 0 || !BG3D.rehearsed()) {
        show('loadScr');
        $('lTitle').textContent = 'Menyiapkan dunia ' + th0.name + '…';
        $('lInfo').textContent = '';
        $('lBar').style.width = '30%';
        await raf2();
        if (!built) {
          try {
            BG3D.setTheme(th0);
          } catch (e) {}
        }
        const n0 = Math.max(1, BG3D.warmLeft());
        while (BG3D.warmLeft() > 0) {
          for (let i = 0; i < 3; i++) BG3D.warmStep();
          $('lBar').style.width = Math.round(40 + 60 * (1 - BG3D.warmLeft() / n0)) + '%';
          await raf2();
        }
        $('lTitle').textContent = 'Gladi bersih efek ' + th0.name + '…';
        await raf2();
        try {
          BG3D.rehearse();
        } catch (e) {}
        $('lBar').style.width = '100%';
      }
    }
    try {
      prewarmBanners(th0);
      rehearse2D(th0);
    } catch (e) {}
    try {
      if (window.prewarmSfx)
        await Promise.race([prewarmSfx(th0), new Promise((r) => setTimeout(r, 1500))]);
    } catch (e) {}
  }
  try {
    if (s.type === 'gen') {
      song = buildGen(s, d);
      if (s.mg) survivalThin(song);
    } else {
      const buf = await getBuffer(s);
      if ((s.ver || 1) < 5) {
        show('loadScr');
        $('lTitle').textContent = 'Nyetel ulang nada lagunya…';
        $('lInfo').textContent = 'Cuma sekali kok, buat lagu lama';
        $('lBar').style.width = '0%';
        let an = {
          onsets: s.onsets,
          bpm: s.bpm,
          phase: s.phase,
          key: s.key,
        };
        if ((s.ver || 1) < 3) {
          const chans = [];
          for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++)
            chans.push(buf.getChannelData(c));
          an = await analyzeAudio(chans, buf.sampleRate, (p) => {
            $('lBar').style.width = Math.round(p * 30) + '%';
          });
        }
        $('lTitle').textContent = 'AI lagi dengerin nada lagunya…';
        const pa = await pitchAnalyze(
          buf,
          an,
          (p) => {
            $('lBar').style.width = Math.round(30 + p * 68) + '%';
          },
          (st) => {
            if (st === 'fallback') $('lTitle').textContent = 'Nyetel nada lagunya…';
          },
          s.notesAI
        );
        Object.assign(s, {
          onsets: an.onsets,
          bpm: an.bpm,
          phase: an.phase,
          key: pa.key,
          chords: pa.chords,
          ai: pa.ai,
          notesAI: pa.notes,
          ver: 5,
        });
        try {
          await DB.put(s);
        } catch (e) {}
      }
      song = buildAudio(s, d, buf);
    }
    await prepVideo(s);
  } catch (e) {
    toast('Waduh, lagunya gagal dimuat (' + e.message + ')');
    show('songs');
    return;
  }
  song.notes.forEach((n) => {
    n.hit = false;
    n.judged = false;
  });
  newMaster();
  score = 0;
  combo = 0;
  maxCombo = 0;
  counts = {
    perfect: 0,
    great: 0,
    good: 0,
    miss: 0,
  };
  particles = [];
  judgeText = null;
  banner = null;
  tipText = null;
  flash = [0, 0, 0, 0];
  pressed = [false, false, false, false];
  activeHolds = [];
  awaitRel = [];
  wob = [0, 0, 0, 0];
  lookMul = 1;
  usedActive = {};
  failedRun = false;
  health = CFG.health.start + (perma('heart') ? 20 : 0);
  energy = has('energyStart') ? 50 : 0;
  odUntil = -1;
  autoUntil = -1;
  cineUntil = -1;
  cinePendAt = -1;
  bendK = 0;
  regenAcc = 0;
  if (has('startCombo')) {
    combo = 20;
    maxCombo = 20;
  }
  feverAt = has('feverq') ? CFG.fever.atQuick : CFG.fever.at;
  win = has('perfect')
    ? {
        perfect: 0.075,
        great: 0.12,
        good: 0.16,
      }
    : {
        perfect: 0.05,
        great: 0.1,
        good: 0.15,
      };
  if (has('besar')) win.good += 0.025;
  shieldLeft = has('shield') ? 3 : 0;
  reviveLeft = has('revive') ? 1 : 0;
  renderItemBtns();
  $('odBtn').classList.add('hidden');
  startAt = ac.currentTime + 1000;
  evIdx = 0;
  taikoBeat = -1;
  legBeat = -1;
  warming = true;
  show(null);
  state = 'play';
  clearInterval(schedTimer);
  const myRun = ++runId;
  await new Promise((res) => {
    const t0 = performance.now();
    let good = 0,
      last = t0,
      n = 0;
    const tick = () => {
      const nw = performance.now(),
        d = nw - last;
      last = nw;
      n++;
      if (n > 6 && d < 34) good++;
      else if (n > 6) good = 0;
      if ((good >= 15 && nw - t0 > 500) || nw - t0 > 4000 || runId !== myRun) return res();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  warming = false;
  if (runId !== myRun || state === 'menu' || state === 'result') return;
  startAt = ac.currentTime + 3.0;
  if (song.buf) {
    srcNode = ac.createBufferSource();
    srcNode.buffer = song.buf;
    const g = ac.createGain();
    g.gain.value = 0.8;
    srcNode.connect(g);
    g.connect(master);
    srcNode.start(startAt);
  }
  schedTimer = setInterval(schedule, 25);
  schedule();
  if (typeof BG3D !== 'undefined' && BG3D.calm) BG3D.calm(5);
  if (window.DIAG) DIAG.start();
}
function schedule() {
  if (state !== 'play') return;
  const horizon = now() + 0.2;
  while (evIdx < song.events.length && song.events[evIdx].t < horizon) {
    const e = song.events[evIdx++],
      t = startAt + e.t;
    if (t < ac.currentTime - 0.05) continue;
    const tt = Math.max(t, ac.currentTime);
    if (e.type === 'pad') SFX.pad(tt, e.notes, e.dur);
    else if (e.type === 'bass') SFX.bass(tt, e.midi, e.dur);
    else if (e.type === 'hat') SFX.hat(tt, e.open);
    else if (e.type === 'ghost') SFX.ghost(tt, e.midi, e.dur);
    else SFX[e.type](tt);
  }
  const th = curTheme();
  if (th.taiko && song.spb > 0) {
    const ph = song.phase || 0;
    if (taikoBeat < 0) taikoBeat = Math.max(0, Math.ceil((now() - ph) / song.spb));
    while (ph + taikoBeat * song.spb < horizon) {
      const bt = ph + taikoBeat * song.spb,
        t = startAt + bt,
        b4 = taikoBeat % 4;
      if (bt > 0.05 && t >= ac.currentTime - 0.02 && (b4 === 0 || (fever() && b4 === 2)))
        SFX.taiko(Math.max(t, ac.currentTime), b4 === 0);
      taikoBeat++;
    }
  }
  if (th.three && song.spb > 0) {
    const ph = song.phase || 0;
    if (legBeat < 0) legBeat = Math.max(0, Math.ceil((now() - ph) / song.spb));
    const tonic =
      song.kind === 'gen'
        ? (MOODS[curSong.mood] || MOODS.minor).tonic
        : 57 + ((curSong.key && curSong.key.tonic != null ? curSong.key.tonic : 9) - 9);
    while (ph + legBeat * song.spb < horizon) {
      const bt = ph + legBeat * song.spb,
        t = startAt + bt;
      if (bt > 0.05 && t >= ac.currentTime - 0.02)
        SFX.legendBeat(th.id, Math.max(t, ac.currentTime), legBeat, tonic, song.spb);
      legBeat++;
    }
  }
}
let taikoBeat = -1,
  legBeat = -1;
function pause() {
  if (state !== 'play') return;
  state = 'pause';
  try {
    ac.suspend();
  } catch (e) {}
  try {
    bgv.pause();
  } catch (e) {}
  pressed = [false, false, false, false];
  show('pauseScr');
}
function resume() {
  if (state !== 'pause') return;
  show(null);
  state = 'play';
  try {
    ac.resume();
  } catch (e) {}
}
function endTrial() {
  if (profile.trial) {
    profile.tried[profile.trial] = true;
    profile.trial = null;
    saveProfile();
  }
  gameThemeId = null;
  applyThemeCss();
}
function quit() {
  state = 'menu';
  clearInterval(schedTimer);
  stopSrc();
  stopHolds();
  stopVideo();
  if (master) {
    try {
      master.gain.setValueAtTime(0, ac.currentTime);
    } catch (e) {}
  }
  if (ac && ac.state === 'suspended') ac.resume();
  endTrial();
  if (curSong) openDiff(curSong);
  else show('menu');
}
function gradeOf(acc) {
  return acc >= 95 ? 'S' : acc >= 85 ? 'A' : acc >= 70 ? 'B' : acc >= 55 ? 'C' : 'D';
}
function calcCoins(failed, grade, isBest) {
  const C = CFG.coin,
    dl = has('santai') && diffIdx === 2 ? 1 : diffIdx,
    lines = [];
  const base = Math.min(
    Math.round(C.cap[dl] * (perma('bigBag') ? 1.5 : 1)),
    Math.floor((score / C.div) * C.mult[dl])
  );
  if (failed) lines.push(['Hiburan (25% dari skor)', Math.floor(base * C.failShare)]);
  else {
    lines.push(['Dari skor', base]);
    if (counts.miss === 0) lines.push(['Full Combo', C.fullCombo[dl]]);
    if (grade === 'S') lines.push(['Grade S', C.gradeS[dl]]);
    if (isBest) lines.push(['Rekor baru', C.record[dl]]);
  }
  let total = lines.reduce((a, l) => a + l[1], 0);
  if (has('coin2') && total > 0) {
    lines.push(['Item Koin ×2', total]);
    total *= 2;
  }
  if (perma('goldWallet') && total > 0) {
    const v = Math.ceil(total * 0.1);
    lines.push(['Dompet Emas +10%', v]);
    total += v;
  }
  return {
    lines,
    total,
    dl,
  };
}
function endRun(failed) {
  if (mgMode === 'survival') {
    survivalEnd(failed);
    return;
  }
  state = 'result';
  clearInterval(schedTimer);
  stopHolds();
  stopVideo();
  failedRun = failed;
  const t = now(),
    total = Math.max(1, counts.perfect + counts.great + counts.good + counts.miss);
  const acc = ((counts.perfect + counts.great * 0.7 + counts.good * 0.4) / total) * 100;
  const g = failed ? 'F' : gradeOf(Math.min(100, acc + (has('bonusGrade') ? 5 : 0)));
  const gc = {
    S: '#ffd34f',
    A: '#4fff9a',
    B: '#4fc3ff',
    C: '#c98bff',
    D: '#ff4f6d',
    F: '#ff4f6d',
  }[g];
  const key = curSong.id + ':' + diffIdx,
    isBest = !failed && score > (best[key] || 0);
  if (isBest) {
    best[key] = score;
    bestFlag[key] = loadout.some((id) => id !== 'coin2') ? '🧪' : '';
    saveBest();
  }
  const GO = 'SABCDF';
  const prevG = profile.bestGrade[key];
  if (!failed && (!prevG || GO.indexOf(g) < GO.indexOf(prevG))) profile.bestGrade[key] = g;
  const coins = calcCoins(failed, g, isBest);
  profile.coins += coins.total;
  saveProfile();
  $('grade').textContent = g;
  $('grade').style.color = gc;
  $('grade').style.textShadow = `0 0 20px ${gc},0 0 50px ${gc}`;
  $('resTitle').textContent = failed
    ? `Yah, tumbang di ${Math.min(99, Math.floor((t / song.len) * 100))}%… coba lagi?`
    : counts.miss === 0
      ? 'Mantap, full combo!'
      : isBest
        ? 'Rekor baru, gila!'
        : acc >= 85
          ? 'Keren, mainmu rapi!'
          : 'Beres! Bisa lebih bagus lagi nih';
  $('resTitle').style.color = failed ? '#ff4f6d' : 'var(--accent)';
  $('resScore').textContent = fmtNum(score);
  $('resStats').innerHTML = `AKURASI <b>${acc.toFixed(1)}%</b> · MAX COMBO <b>${maxCombo}</b><br>
    <span style="color:#ffd34f">PERFECT ${counts.perfect}</span> · <span style="color:#4fff9a">GREAT ${counts.great}</span><br>
    <span style="color:#4fc3ff">GOOD ${counts.good}</span> · <span style="color:#ff4f6d">MISS ${counts.miss}</span>`;
  const box = $('resCoins');
  box.innerHTML =
    coins.lines
      .map((l) => `<div class="cl"><span>${esc(l[0])}</span><b>+${fmtNum(l[1])}</b></div>`)
      .join('') +
    `<div class="cl tot"><span>Koin didapat</span><b id="coinCount">+0</b></div>` +
    (coins.dl !== diffIdx
      ? `<div class="cl note">Pakai Mode Santai di Susah, jadi koinnya dihitung kayak Sedang</div>`
      : '');
  $('result').classList.toggle('see3d', !!(curTheme().three && BG3D.active()));
  show('result');
  if (window.DIAG && DIAG.on) DIAG.report();
  countUp(
    $('coinCount'),
    0,
    coins.total,
    900,
    (v) => '+' + fmtNum(v),
    () => {
      if (coins.total) uiSound('coin');
    }
  );
  updateCoinLabels();
  if (typeof onRunEnd === 'function')
    onRunEnd({
      failed,
      grade: g,
      score,
      coins: coins.total,
      song: curSong,
      pct: Math.min(99, Math.floor((t / song.len) * 100)),
      isBest,
    });
}
function finish() {
  endRun(false);
}
function fail() {
  if (state !== 'play') return;
  SFX.fail();
  try {
    master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
  } catch (e) {}
  setTimeout(() => stopSrc(), 1500);
  banner = {
    text: 'GAGAL!',
    sub: '',
    color: '#ff4f6d',
    life: 1.2,
    max: 1.2,
  };
  endRun(true);
}
function heal(v) {
  if (fever()) v *= 2;
  health = Math.min(100, health + v);
}
function damage() {
  if (now() < CFG.health.grace || odActive()) return;
  health -= CFG.health.miss[diffIdx];
  if (diffIdx === 0) health = Math.max(1, health);
  if (health <= 0) {
    if (reviveLeft > 0) {
      reviveLeft--;
      health = CFG.health.revive;
      showBanner('NYAWA KEDUA!', 'NYAWA TERISI 50%', '#ff6b8a', 1.5);
      SFX.ding();
    } else fail();
  }
}
function addEnergy(v) {
  if (energy >= 100) return;
  energy = Math.min(100, energy + v * (perma('battery') ? 1.2 : 1));
  if (energy >= 100) {
    SFX.ding();
    $('odBtn').classList.remove('hidden');
    tip('od', 'OVERDRIVE siap! Tap tombol ⚡ (keyboard: Spasi)');
  }
}
function activateOD() {
  if (state !== 'play' || energy < 100 || odActive()) return;
  odUntil = now() + odDur();
  energy = 0;
  $('odBtn').classList.add('hidden');
  showBanner('OVERDRIVE!', 'POIN ×1.5 · KEBAL MISS', '#6fe3ff', 2.1, 'od');
  SFX.od();
  bannerSound(curTheme(), 'od');
  lockRes();
  if (window.DIAG) DIAG.mark('OVERDRIVE');
  fxQ.push(
    () => triggerFx('od'),
    () => {
      burst(0, 10);
      burst(1, 10);
    },
    () => {
      burst(2, 10);
      burst(3, 10);
    }
  );
}
function showBanner(text, sub, color, life, kind) {
  banner = {
    text,
    sub,
    color,
    life,
    max: life,
    kind,
  };
}
const EDGE_CACHE = {};
function edgeGlow(rgb, a, r0, r1) {
  const key = rgb + a + r0 + r1 + W + 'x' + H;
  let c = EDGE_CACHE[key];
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W / 3));
    c.height = Math.max(2, Math.round(H / 3));
    const x = c.getContext('2d'),
      w = c.width,
      h = c.height;
    const g = x.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * r0,
      w / 2,
      h / 2,
      Math.max(w, h) * r1
    );
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    EDGE_CACHE[key] = c;
  }
  ctx.drawImage(c, 0, 0, W, H);
}
function lockRes() {
  try {
    if (curTheme().three && BG3D.calm) BG3D.calm(7);
  } catch (e) {}
}
let fxQ = [];
function startFever() {
  showBanner('FEVER ×2!', 'SEMUA POIN DIKALI 2 · NOT MAKIN DERAS', '#ffd34f', 2.2, 'fever');
  lockRes();
  if (window.DIAG) DIAG.mark('FEVER');
  if (BN_STYLE[curTheme().id] && SFX.themeFever) bannerSound(curTheme(), 'fever');
  else SFX.arp([72, 76, 79, 84, 88], 0.07, 0.09);
  fxQ.push(
    () => {
      triggerFx('fever');
      if (curTheme().three && BG3D.active() && profile.quality !== 'low') {
        cineLen = BG3D.cineLen();
        if (curTheme().id === 'naga') cinePendAt = now() + 0.2;
        else {
          cineUntil = now() + cineLen;
          BG3D.cine(cineLen);
        }
      }
    },
    () => {
      burst(0, 14);
      burst(1, 14);
    },
    () => {
      burst(2, 14);
      burst(3, 14);
    }
  );
}
function tip(key, text) {
  if (profile.tips[key]) return;
  profile.tips[key] = 1;
  saveProfile();
  tipText = {
    text,
    life: 4,
  };
}
function setJudge(j) {
  const map = {
    perfect: ['PERFECT!', '#ffd34f'],
    great: ['GREAT', '#4fff9a'],
    good: ['GOOD', '#4fc3ff'],
    miss: ['MISS', '#ff4f6d'],
  };
  judgeText = {
    text: map[j][0],
    color: map[j][1],
    life: 0.6,
  };
}
function applyHit(n, d) {
  n.judged = true;
  n.hit = true;
  let j, pts;
  if (d <= win.perfect) {
    j = 'perfect';
    pts = 300;
  } else if (d <= win.great) {
    j = 'great';
    pts = 200;
  } else {
    j = 'good';
    pts = 100;
  }
  counts[j]++;
  combo++;
  maxCombo = Math.max(maxCombo, combo);
  if (combo === feverAt) startFever();
  if (combo % 100 === 0) {
    lockRes();
    if (window.DIAG) DIAG.mark('COMBO ' + combo);
    triggerFx('milestone', {
      combo,
    });
    if (combo !== feverAt) showBanner('COMBO ' + combo + '!', '', curTheme().accent, 1.5, 'combo');
  }
  score += Math.round(pts * mult());
  heal(j === 'perfect' ? CFG.health.perfect : CFG.health.hit);
  hitSound(n, j);
  flash[n.lane] = 1;
  setJudge(j);
  if (j === 'perfect') themePerfectHook(n.lane);
  if (curTheme().three)
    BG3D.trigger('hit', {
      lane: n.lane,
      j,
    });
  burst(n.lane, j === 'perfect' ? 22 : 12);
  if (n.len) {
    n.holding = true;
    n.holdAcc = 0;
    n.healAcc = 0;
    n.healed = 0;
    n.relAt = null;
    n.whAcc = 0;
    n.snd =
      (profile.hitSound || 'pitch') === 'pitch' && !n.perc
        ? sustain(
            curTheme().sound,
            song.kind === 'gen' ? n.midi + 12 : n.midi || 72,
            song.kind === 'gen' ? 0.07 : 0.06
          )
        : null;
    activeHolds.push(n);
    tip(
      'hold',
      'Tahan sampai habis → isi ENERGI ⚡ & nyawa ❤️. Lepas pas di ujung = PERFECT RELEASE! Goyang jari = bonus'
    );
  }
}
function inTime(e) {
  const pn = performance.now(),
    ts = e && e.timeStamp;
  const lag = ts > 0 && ts <= pn + 5 && pn - ts < 1500 ? (pn - ts) / 1000 : 0;
  if (window.DIAG && DIAG.on) DIAG.input(lag * 1000);
  return now() - lag;
}
function judge(lane, tIn) {
  const t = (tIn != null ? tIn : now()) - (profile.latency || 0);
  let bestN = null,
    bestD = 1e9;
  for (const n of song.notes) {
    if (n.t - t > win.good) break;
    if (n.judged || n.skip || n.dormant || n.lane !== lane) continue;
    const d = Math.abs(n.t - t);
    if (d <= win.good && d < bestD) {
      bestD = d;
      bestN = n;
    }
  }
  if (bestN) applyHit(bestN, bestD);
}
function onMiss(n) {
  n.judged = true;
  n.missed = true;
  counts.miss++;
  if (shieldLeft > 0) {
    shieldLeft--;
    judgeText = {
      text: 'PERISAI',
      color: '#9fd8ff',
      life: 0.6,
    };
    return;
  }
  if (fever()) showBanner('FEVER HABIS', '', '#ff4f6d', 1.2, 'feverEnd');
  const pc = combo;
  combo = 0;
  setJudge('miss');
  if (curTheme().three)
    BG3D.trigger('miss', {
      combo: pc,
    });
  damage();
}
function completeHold(n, perfectRel) {
  n.holding = false;
  n.done = true;
  n.snd && n.snd.stop();
  score += Math.round(50 * mult());
  if (!odActive()) {
    heal(CFG.health.holdDone);
    addEnergy(CFG.energy.perHold);
  }
  burst(n.lane, 18);
  flash[n.lane] = 1;
  if (perfectRel) perfectRelease(n);
}
function hitSound(n, j) {
  const mode = profile.hitSound || 'pitch';
  if (mode === 'off' || !ac) return;
  const lead = n.t - now(),
    when = ac.currentTime + (lead > 0 && lead < 0.16 ? lead : 0);
  const nw = ac.currentTime;
  hitVoices = hitVoices.filter((x) => x > nw - 0.12);
  if (hitVoices.length >= 3) return;
  hitVoices.push(nw);
  if (mode === 'perc' || n.perc) {
    SFX.tick(when, j === 'perfect');
    return;
  }
  SFX.hit(song.kind === 'gen' ? n.midi + 12 : n.midi || 72, song.kind, when);
}
let fpsT = 0,
  fpsN = 0,
  fpsVal = 0;
function drawFps(dt) {
  fpsT += dt;
  fpsN++;
  if (fpsT >= 0.5) {
    fpsVal = Math.round(fpsN / fpsT);
    fpsT = 0;
    fpsN = 0;
  }
  ctx.save();
  ctx.font = `9px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const txt =
    fpsVal +
    ' FPS' +
    (typeof BG3D !== 'undefined' && BG3D.active() && BG3D.rScale() < 1
      ? ' · res ' + Math.round(BG3D.rScale() * 100) + '%'
      : '');
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(4, H - 22, ctx.measureText(txt).width + 10, 16);
  ctx.fillStyle = fpsVal >= 50 ? '#7dff9a' : fpsVal >= 30 ? '#ffd34f' : '#ff6a5a';
  ctx.fillText(txt, 9, H - 9);
  ctx.restore();
}
function perfectRelease(n) {
  score += Math.round(CFG.release.pts * mult());
  judgeText = {
    text: 'PERFECT RELEASE',
    color: curTheme().accent,
    life: 0.8,
  };
  if ((profile.hitSound || 'pitch') === 'pitch' && !n.perc)
    tone(
      curTheme().sound,
      ac.currentTime,
      (n.midi || 72) + (song.kind === 'gen' ? 24 : 12),
      0.6,
      0.08
    );
  if (!odActive()) addEnergy(4);
}
function onRelease(lane, tIn) {
  if (state !== 'play') return;
  const t = (tIn != null ? tIn : now()) - (profile.latency || 0);
  for (let i = activeHolds.length - 1; i >= 0; i--) {
    const n = activeHolds[i];
    if (n.lane !== lane) continue;
    if (n.t + n.len - t <= CFG.release.window) {
      completeHold(n, true);
      activeHolds.splice(i, 1);
    }
  }
  for (let i = awaitRel.length - 1; i >= 0; i--) {
    const n = awaitRel[i];
    if (n.lane === lane) {
      perfectRelease(n);
      awaitRel.splice(i, 1);
    }
  }
}
function useActive(id) {
  if (state !== 'play' || usedActive[id] || !has(id)) return;
  usedActive[id] = true;
  renderItemBtns();
  const t = now();
  if (id === 'autopilot') {
    autoUntil = t + CFG.autopilotDur;
    showBanner('🤖 AUTOPILOT', CFG.autopilotDur + ' DETIK', '#7dffb0', 1.2);
  }
  if (id === 'bomb') {
    const L = lookNow();
    for (const n of song.notes) {
      if (n.skip || n.dormant || n.judged) continue;
      const z = (n.t - t) / L;
      if (z > 1) break;
      if (z < -0.05) continue;
      applyHit(n, win.perfect + 0.01);
      if (n.len) {
        const i = activeHolds.indexOf(n);
        if (i >= 0) activeHolds.splice(i, 1);
        completeHold(n, false);
      }
    }
    showBanner('💣 BOM!', 'SEMUA NOT DI LAYAR KENA', '#ff9a3d', 1.2);
    for (let l = 0; l < 4; l++) burst(l, 26);
  }
}
function update(dt) {
  const t = now();
  const target = fever() ? 1 - CFG.fever.speed[diffIdx] : 1;
  lookMul += (target - lookMul) * Math.min(1, dt * 1.5);
  if (has('regen') && t > 0) {
    regenAcc += dt;
    while (regenAcc >= 2) {
      regenAcc -= 2;
      health = Math.min(100, health + 1);
    }
  }
  const L = lookNow(),
    auto = autoUntil > t || cineUntil > t;
  for (const n of song.notes) {
    if (n.t > t + L * 1.05) break;
    if (n.skip) continue;
    if (n.dormant) {
      if ((n.t - t) / L <= 1.02) {
        if (fever()) n.dormant = false;
        else {
          n.skip = true;
          continue;
        }
      } else continue;
    }
    if (n.judged) continue;
    if (auto && n.t <= t) {
      applyHit(n, 0);
      continue;
    }
    if (!skipMiss && t - n.t > win.good) onMiss(n);
    if (state !== 'play') return;
  }
  for (let i = activeHolds.length - 1; i >= 0; i--) {
    const n = activeHolds[i],
      tail = n.t + n.len,
      held = pressed[n.lane] || autoUntil > t || cineUntil > t;
    if (t >= tail) {
      completeHold(n, false);
      activeHolds.splice(i, 1);
      if (held && autoUntil <= t && cineUntil <= t) {
        n.awaitUntil = t + 0.15;
        awaitRel.push(n);
      }
      continue;
    }
    if (!held) {
      if (n.relAt == null) n.relAt = t;
      const tol = has('lem') ? 0.35 : 0;
      if (t - n.relAt > tol && t < tail - 0.12) {
        n.holding = false;
        n.dropped = true;
        n.snd && n.snd.stop();
        activeHolds.splice(i, 1);
        continue;
      }
    } else n.relAt = null;
    n.holdAcc += dt;
    while (n.holdAcc >= 0.1) {
      n.holdAcc -= 0.1;
      score += Math.round(5 * mult());
    }
    if (!odActive()) {
      const lim = CFG.health.holdCap - CFG.health.holdDone;
      n.healAcc += dt;
      while (n.healAcc >= 0.25) {
        n.healAcc -= 0.25;
        if (n.healed < lim) {
          const v = Math.min(CFG.health.holdTick, lim - n.healed);
          n.healed += v;
          heal(v);
        }
      }
    }
    const w = shiftDown && pressed[n.lane] ? 1 : Math.min(1, wob[n.lane] / 30);
    n.wob = w;
    n.snd && n.snd.wobble(w);
    if (w > 0.15) {
      n.whAcc += dt;
      while (n.whAcc >= 0.1) {
        n.whAcc -= 0.1;
        score += Math.round(CFG.whammy.pts * mult());
      }
    }
    flash[n.lane] = Math.max(flash[n.lane], 0.5);
    sparks(n.lane);
  }
  for (let l = 0; l < 4; l++) wob[l] = Math.max(0, wob[l] - dt * 90);
  if (awaitRel.length) awaitRel = awaitRel.filter((n) => t <= n.awaitUntil);
  syncVideo(t);
  if (t > song.end) finish();
}
function fxColor(lane) {
  return odActive() ? (Math.random() < 0.4 ? '#e6fbff' : OD_COLOR) : laneColor(lane);
}
function sparks(lane) {
  if (particles.length > 450) return;
  const g = geo(),
    p = proj(lane, 0, g);
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.3,
      sp = 200 + Math.random() * 320;
    particles.push({
      x: p.x + (Math.random() - 0.5) * 22,
      y: p.y - 6,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.3 + Math.random() * 0.35,
      c: Math.random() < 0.45 ? (odActive() ? '#e6fbff' : '#fff3b0') : fxColor(lane),
    });
  }
}
const BURST_COL = {
  petal: ['#ffc2d9', '#ff8fbc', '#fff0f6'],
  flame: ['#ff6a1f', '#ffb21f', '#ffd84a'],
  gold: ['#ffcc33', '#fff3b0', '#ff8a3d'],
  star: ['#ffffff', '#c9b6ff', '#9fe0ff'],
};
function burst(lane, n) {
  const inGame = state === 'play';
  const g = inGame ? geo() : geoMenu(),
    p = proj(lane, 0, g),
    th = curTheme();
  const skin = profile.burstSkin,
    shape = skin || (th.fx && th.fx.burst),
    od = inGame && odActive();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2,
      sp = 120 + Math.random() * 320;
    let c = od ? fxColor(lane) : laneColor(lane);
    if (shape && !od && BURST_COL[shape]) c = BURST_COL[shape][i % 3];
    if (shape === 'glitch' && !od) c = th.lanes[(lane + i) % 4];
    if (skin) {
      const S = SKINS.find((k) => k.id === skin);
      c =
        skin === 'skRainbow'
          ? `hsl(${(performance.now() / 4 + i * 40) % 360},100%,65%)`
          : i % 3
            ? S.col
            : '#ffffff';
    }
    particles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.4,
      c,
      shape,
    });
  }
}
let lastFrame = performance.now(),
  skipMiss = false,
  diag3d = 0,
  legLock = 0;
let fpsAcc = 0,
  fpsPrevTs = 0,
  hzSamples = [];
function fpsCap() {
  const v = profile.fpsCap;
  return v == null ? 60 : v;
}
let refPlay = false,
  hzPlay = [],
  paceCap = 0;
function applyRefresh() {
  try {
    if (!window.SoriNative) return;
    if (SoriNative.setPlay) SoriNative.setPlay(fpsCap(), refPlay);
    else if (SoriNative.setRefresh) SoriNative.setRefresh(fpsCap());
  } catch (e) {}
}
function setPlayRefresh(on) {
  if (refPlay === on) return;
  refPlay = on;
  hzPlay = [];
  paceCap = 0;
  if (on) {
    window.__hzNow = 0;
    window.__paceCap = 0;
  }
  applyRefresh();
}
function maxHz() {
  let h = 0;
  try {
    if (window.SoriNative && SoriNative.maxHz) h = SoriNative.maxHz();
  } catch (e) {}
  return Math.max(h || 0, profile.hzMax || 0, window.__hz || 0) || null;
}
setTimeout(applyRefresh, 500);
function frame(ts) {
  if (
    fpsPrevTs &&
    state === 'menu' &&
    !window.__booting &&
    !document.hidden &&
    performance.now() > 4000
  ) {
    const d = ts - fpsPrevTs;
    if (d > 3 && d < 40) hzSamples.push(d);
    if (hzSamples.length >= 120) {
      const s = hzSamples.slice().sort((a, b) => a - b),
        m = s[24];
      hzSamples = [];
      window.__hz = [30, 60, 90, 120, 144, 165].reduce(
        (b, h) => (Math.abs(1000 / h - m) < Math.abs(1000 / b - m) ? h : b),
        60
      );
      if (window.__hz > (profile.hzMax || 0)) {
        profile.hzMax = window.__hz;
        saveProfile();
      }
    }
  }
  const playing = state === 'play' || state === 'pause';
  if (playing !== refPlay) setPlayRefresh(playing);
  const rawStep = fpsPrevTs ? ts - fpsPrevTs : 0;
  if (state === 'play' && !document.hidden && rawStep > 3 && rawStep < 40) {
    hzPlay.push(rawStep);
    if (hzPlay.length >= 90) {
      const sv = hzPlay.slice().sort((a, b) => a - b),
        m = sv[18];
      hzPlay = [];
      const hz = [30, 60, 90, 120, 144, 165].reduce(
          (b, h) => (Math.abs(1000 / h - m) < Math.abs(1000 / b - m) ? h : b),
          60
        ),
        c0 = fpsCap();
      window.__hzNow = hz;
      paceCap = 0;
      if (c0 > 0 && hz > c0) {
        const k = hz / c0;
        if (Math.abs(k - Math.round(k)) > 0.05) paceCap = hz / Math.ceil(k);
      }
      window.__paceCap = paceCap;
    }
  }
  const cap = paceCap || fpsCap(),
    step = fpsPrevTs ? Math.min(250, ts - fpsPrevTs) : 0;
  fpsPrevTs = ts;
  if (cap > 0) {
    const iv = 1000 / cap;
    fpsAcc += step;
    if (fpsAcc < iv - Math.min(1.5, iv * 0.08)) {
      requestAnimationFrame(frame);
      return;
    }
    fpsAcc = Math.min(fpsAcc - iv, iv);
    if (fpsAcc < 0) fpsAcc = 0;
  }
  const gap = ts - lastFrame,
    dt = Math.min(gap / 1000, 0.05);
  lastFrame = ts;
  skipMiss = gap > 80;
  const d0 = performance.now();
  if (state === 'play') update(dt);
  const d1 = performance.now();
  if (fxQ.length) {
    if (state === 'play') {
      try {
        fxQ.shift()();
      } catch (e) {}
    } else if (state !== 'pause') fxQ = [];
  }
  if (cinePendAt > 0) {
    if (state === 'play' && now() >= cinePendAt) {
      cinePendAt = -1;
      cineUntil = now() + cineLen;
      try {
        BG3D.cine(cineLen);
      } catch (e) {}
    } else if (state !== 'play' && state !== 'pause') cinePendAt = -1;
  }
  diag3d = 0;
  render(state === 'pause' ? 0 : dt);
  if (window.DIAG && DIAG.on && state === 'play')
    DIAG.frame(gap, d1 - d0, performance.now() - d1, diag3d);
  requestAnimationFrame(frame);
}
function render(dt) {
  ctx.clearRect(0, 0, W, H);
  const th = curTheme(),
    g = geo();
  const inGame = (state === 'play' || state === 'pause' || state === 'result') && song;
  const use3d = window.__booting ? false : BG3D.setTheme(th);
  {
    const br = inGame && th.three && use3d ? BG3D.boardRect() : null;
    const want = br ? br.bottom + 10 : 0;
    if (want && (state === 'play' || state === 'pause') && now() > 0.2) {
      if (!legLock) legLock = legTop || want;
      legTop = legLock;
    } else {
      legLock = 0;
      legTop = want ? (legTop ? legTop + (want - legTop) * 0.2 : want) : 0;
    }
  }
  const vm = profile.videoMode || 'board';
  let vidFull = !!(inGame && vidOn);
  if (use3d) {
    const vOn = !!(inGame && vidOn);
    BG3D.setVideo(vOn ? bgv : null, vm === 'full');
    if (vOn && vm !== 'full') vidFull = false;
  }
  bgv.style.opacity = inGame && vidOn && !vidFull ? '0' : '1';
  if (use3d) {
    let p3 = 0.3;
    if (inGame) {
      const t3 = now();
      if (song.spb > 0 && t3 > 0)
        p3 = Math.exp(
          -(((((t3 - (song.phase || 0)) % song.spb) + song.spb) % song.spb) / song.spb) * 5
        );
    } else {
      const mt3 = menuClock();
      p3 = Math.exp(-((((mt3 % MENU_SPB) + MENU_SPB) % MENU_SPB) / MENU_SPB) * 5);
    }
    const _d3 = performance.now();
    BG3D.frame({
      dt: dt || 0.016,
      pulse: p3,
      menu: !inGame,
      inGame,
      intro: inGame && state === 'play' && now() < 0 ? Math.min(1, -now() / 3) : 0,
      fever: inGame && fever(),
      od: inGame && odActive(),
      combo,
      eq: inGame && analyser ? (analyser.getByteFrequencyData(freqData), freqData) : null,
    });
    diag3d = performance.now() - _d3;
  }
  if (!inGame) {
    const gm = geoMenu();
    const mt = menuClock(),
      pulse = Math.exp(-((((mt % MENU_SPB) + MENU_SPB) % MENU_SPB) / MENU_SPB) * 5);
    lensK = 0;
    bendNow = 0;
    drawBackdrop(th, mt, pulse, dt, gm, false, 0);
    if (!use3d) drawTierDetail(th, mt, pulse, dt, gm, false);
    drawUltraGrade(th);
    if (typeof curScreen === 'undefined' || curScreen === 'menu' || curScreen === 'themeScr')
      drawMenuDemo(th, gm, dt);
    drawParticles(dt);
    if (th.backdrop === 'retro') drawScanlines();
    const logo = $('logo');
    if (logo) logo.style.setProperty('--pulse', pulse.toFixed(3));
    return;
  }
  const t = now(),
    L = lookNow();
  let pulse = 0.3;
  if (song.spb > 0 && t > 0) {
    const ph = ((((t - (song.phase || 0)) % song.spb) + song.spb) % song.spb) / song.spb;
    pulse = Math.exp(-ph * 5);
  }
  const vid = vidFull;
  if (vid) {
    drawVideoFx(th, t, pulse, dt, g);
  } else {
    drawBackdrop(th, t, pulse, dt, g, true, state === 'play' ? Math.min(combo, 60) * 0.004 : 0);
    if (!use3d) drawTierDetail(th, t, pulse, dt, g, false);
    drawEq(th, g);
  }
  const fv = fever(),
    od = odActive();
  lensK += ((od && th.fx && th.fx.od === 'blackhole' ? 1 : 0) - lensK) * Math.min(1, dt * 2.5);
  const leg3d = !!(th.three && use3d);
  bendK += ((leg3d && fv && profile.quality !== 'low' ? 1 : 0) - bendK) * Math.min(1, dt * 1.2);
  if (bendK < 0.002 && !(leg3d && fv)) bendK = 0;
  const wt = performance.now() / 1000;
  bendNow = bendK * Math.sin(wt * 0.7) * W * 0.2;
  const roll = bendK * Math.sin(wt * 0.55 + 1) * 0.035;
  const cineK =
    cineUntil > t ? 0.5 - 0.5 * Math.cos(Math.PI * 2 * clamp01(1 - (cineUntil - t) / cineLen)) : 0;
  ctx.save();
  if (roll) {
    ctx.translate(W / 2, g.hitY);
    ctx.rotate(roll);
    ctx.translate(-W / 2, -g.hitY);
  }
  if (cineK > 0) ctx.globalAlpha = 1 - cineK * 0.75;
  drawUltraGrade(th);
  try {
    drawOdExtras(th, od && state === 'play', pulse, dt);
  } catch (e) {}
  drawHighway(th, g, {
    vid,
    fever: fv,
    od,
    pressed,
    flash,
    spb: song.spb,
    ph: song.phase || 0,
    t,
    look: L,
    leg: leg3d,
  });
  const rr = drawReceptors(th, g, pressed, flash, dt);
  if (leg3d && typeof drawLegendReceptorDeco === 'function')
    drawLegendReceptorDeco(th, g, pressed, flash);
  drawFlames(th, g, rr, activeHolds);
  for (let i = song.notes.length - 1; i >= 0; i--) {
    const n = song.notes[i];
    if (n.len && !n.skip && !n.dormant) drawTrail(th, n, t, L, g, rr, od ? OD_COLOR : null);
  }
  for (let i = song.notes.length - 1; i >= 0; i--) {
    const n = song.notes[i];
    if (n.hit || n.skip || n.dormant) continue;
    const z = (n.t - t) / L;
    if (z > 1.02 || z < -0.25) continue;
    const p = proj(n.lane, z, g);
    drawNoteShape(
      th,
      p.x,
      p.y,
      rr * 0.95 * p.s * (has('besar') ? 1.28 : 1),
      od ? OD_COLOR : th.lanes[n.lane],
      n.judged ? 0.3 : Math.min(1, (1.02 - z) * 6)
    );
    if (n.extra && !n.judged) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#ffd34f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rr * 1.15 * p.s, rr * 0.72 * p.s, 0, 0, 6.283);
      ctx.stroke();
      ctx.restore();
    }
  }
  drawParticles(dt);
  ctx.restore();
  if (od) drawOdFx(th, g);
  drawLegendFx(th, g);
  if (th.backdrop === 'retro') drawScanlines();
  if (state === 'play' && diffIdx > 0 && health < CFG.health.low) {
    const a = 0.22 + 0.18 * Math.sin(performance.now() / 140);
    ctx.save();
    ctx.globalAlpha = a / 0.4;
    edgeGlow('255,0,40', 0.4, 0.3, 0.7);
    ctx.restore();
  }
  if (od && !(use3d && BG3D.bloomOn && BG3D.bloomOn()))
    edgeGlow(odEdgePair(th)[0], 0.22, 0.35, 0.75);
  drawHUD(th, g, t, dt);
  drawOdBtn();
}
let ODB = null,
  odbRect = null;
function odBtnSpr() {
  if (ODB && ODB.d === DPR) return ODB;
  const S = Math.ceil(130 * DPR),
    c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.scale(S / 130, S / 130);
  const m = 65;
  const g = x.createRadialGradient(m, m, 30, m, m, 64);
  g.addColorStop(0, 'rgba(111,227,255,0.6)');
  g.addColorStop(1, 'rgba(111,227,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 130, 130);
  const b = x.createRadialGradient(m, m, 0, m, m, 39);
  b.addColorStop(0, 'rgba(111,227,255,0.42)');
  b.addColorStop(1, 'rgba(0,0,0,0.8)');
  x.fillStyle = b;
  x.beginPath();
  x.arc(m, m, 37.5, 0, 6.283);
  x.fill();
  x.lineWidth = 3;
  x.strokeStyle = '#6fe3ff';
  x.stroke();
  x.font = '34px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#fff';
  x.fillText('⚡', m, m + 2);
  ODB = {
    c,
    d: DPR,
  };
  return ODB;
}
window.addEventListener('resize', () => {
  odbRect = null;
});
function drawOdBtn(force) {
  if (!force && (state !== 'play' || energy < 100 || odActive())) return;
  if (!odbRect) {
    const r = $('odBtn').getBoundingClientRect(),
      c = cv.getBoundingClientRect();
    if (!r.width) return;
    odbRect = {
      x: r.left - c.left + r.width / 2,
      y: r.top - c.top + r.height / 2,
    };
  }
  const s = 1.05 - 0.05 * Math.cos((performance.now() / 700) * 6.283),
    e = odBtnSpr(),
    w = 130 * s;
  ctx.globalAlpha = 1;
  ctx.drawImage(e.c, odbRect.x - w / 2, odbRect.y - w / 2, w, w);
}
function drawHUD(th, g, t, dt) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (t < 0) {
    const n = Math.ceil(-t);
    if (warming) {
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = '#fff';
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 180);
      ctx.fillText('SIAP-SIAP…', W / 2, H * 0.42);
      ctx.globalAlpha = 1;
    } else if (n <= 3) {
      ctx.font = `48px ${FONT}`;
      glowText(String(n), W / 2, H * 0.42, 48, '#fff', th.accent2, 20);
    }
  }
  if (banner && banner.life > 0 && banner.kind && drawThemeBanner(th, banner, dt))
    banner.life -= dt;
  else if (banner && banner.life > 0) {
    banner.life -= dt;
    const k = banner.life / banner.max,
      pop = 1 + Math.max(0, k - 0.8) * 2.5;
    ctx.save();
    ctx.globalAlpha = Math.min(1, banner.life * 2.5);
    {
      const e = plainBannerCached(banner.text, banner.color, 24);
      ctx.drawImage(
        e.c,
        W / 2 - (e.cw * pop) / 2,
        H * 0.24 - (e.ch * pop) / 2,
        e.cw * pop,
        e.ch * pop
      );
    }
    if (banner.sub) {
      ctx.font = `8px ${FONT}`;
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.fillText(banner.sub, W / 2, H * 0.24 + 30);
    }
    ctx.restore();
  }
  if (judgeText && judgeText.life > 0) {
    judgeText.life -= dt;
    const s = 1 + Math.max(0, judgeText.life - 0.45) * 2;
    const fs = Math.round((judgeText.text.length > 10 ? 13 : 18) * s),
      jy = g.hitY - (g.hitY - g.topY) * 0.32;
    ctx.font = `${fs}px ${FONT}`;
    ctx.globalAlpha = Math.min(1, judgeText.life * 3);
    const J = th.judge,
      styled = J && /PERFECT|GREAT/.test(judgeText.text);
    if (styled) styledText(J, judgeText.text, W / 2, jy, fs);
    else glowText(judgeText.text, W / 2, jy, fs, judgeText.color, judgeText.color, 14);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  if (combo >= 3) {
    const cy = g.hitY - (g.hitY - g.topY) * 0.48;
    ctx.font = `28px ${FONT}`;
    if (th.judge) styledText(th.judge, String(combo), W / 2, cy, 28);
    else {
      ctx.fillStyle = '#ffffffdd';
      ctx.fillText(combo, W / 2, cy);
    }
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = th.judge ? th.judge.fill[1] : '#cfc6ff';
    ctx.fillText('COMBO', W / 2, cy + 26);
  }
  if (tipText && tipText.life > 0) {
    tipText.life -= dt;
    ctx.save();
    ctx.globalAlpha = Math.min(1, tipText.life * 2);
    ctx.font = `8px ${FONT}`;
    const words = tipText.text.split(' '),
      lines = [];
    let cur = '';
    for (const w of words) {
      const tst = cur ? cur + ' ' + w : w;
      if (ctx.measureText(tst).width > W * 0.8) {
        lines.push(cur);
        cur = w;
      } else cur = tst;
    }
    lines.push(cur);
    const bh = lines.length * 16 + 16,
      by = H * 0.6;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(W * 0.07, by, W * 0.86, bh);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = th.accent;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, by + 16 + i * 16));
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, safeTop());
  if (th.three) drawLegendHudFrame(th);
  else placePause(null);
  if (profile.showFps) drawFps(dt);
  const pr = Math.max(0, Math.min(1, t / song.len));
  ctx.fillStyle = '#ffffff14';
  ctx.fillRect(0, 0, W, 3);
  ctx.fillStyle = th.accent2;
  ctx.fillRect(0, 0, W * pr, 3);
  ctx.textAlign = 'left';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = '#fff';
  glowText(fmtNum(score), 14, 24, 13, '#fff', th.accent2, 8);
  const bw = Math.min(W * 0.38, 170),
    hp = Math.max(0, health) / 100;
  ctx.font = `7px ${FONT}`;
  ctx.fillStyle = '#ffffffaa';
  ctx.fillText('HP', 14, 42);
  ctx.fillText('EN', 14, 56);
  ctx.fillStyle = '#ffffff18';
  ctx.fillRect(34, 38, bw, 7);
  ctx.fillRect(34, 52, bw, 7);
  const hc = health > 50 ? '#4fff9a' : health > CFG.health.low ? '#ffd34f' : '#ff4f6d';
  if (health <= CFG.health.low) glowBar(34, 38, bw * hp, 7, hc, 10, 1);
  ctx.fillStyle = hc;
  ctx.fillRect(34, 38, bw * hp, 7);
  const enFull = energy >= 100,
    od = odActive();
  const ec = od ? '#bff3ff' : '#4fd8ff';
  {
    const ew = bw * (od ? Math.max(0, (odUntil - t) / odDur()) : energy / 100);
    if (enFull || od)
      glowBar(34, 52, ew, 7, ec, 15, 0.78 + 0.22 * Math.sin(performance.now() / 120));
    ctx.fillStyle = ec;
    ctx.fillRect(34, 52, ew, 7);
  }
  let infoY = 72;
  ctx.fillStyle = '#9fd8ff';
  if (shieldLeft > 0) {
    ctx.fillText('PERISAI ×' + shieldLeft, 14, infoY);
    infoY += 13;
  }
  if (od) {
    ctx.fillStyle = '#bff3ff';
    ctx.fillText('OVERDRIVE ' + Math.max(0, odUntil - t).toFixed(1) + 's', 14, infoY);
    infoY += 13;
  }
  if (autoUntil > t) {
    ctx.fillStyle = '#7dffb0';
    ctx.fillText('AUTOPILOT ' + (autoUntil - t).toFixed(1) + 's', 14, infoY);
    infoY += 13;
  }
  const m = mult(),
    bm = baseMult(),
    fv = fever();
  ctx.textAlign = 'right';
  ctx.font = `16px ${FONT}`;
  {
    const mc = fv
        ? `hsl(${Math.round(((performance.now() / 5) % 360) / 15) * 15},100%,65%)`
        : od
          ? '#7fe3ff'
          : ['#fff', '#4fc3ff', '#4fff9a', '#ffd34f'][bm - 1],
      mt = '×' + (m % 1 ? m.toFixed(1) : m);
    if (m > 1) glowText(mt, W - 14, 24, 16, mc, mc, 14);
    else {
      ctx.fillStyle = mc;
      ctx.fillText(mt, W - 14, 24);
    }
    ctx.fillStyle = mc;
  }
  const pip = combo % 10;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle =
      bm === 4
        ? fv
          ? `hsl(${(performance.now() / 5 + i * 30) % 360},100%,60%)`
          : '#ffd34f'
        : i < pip
          ? th.accent2
          : '#ffffff22';
    ctx.fillRect(W - 14 - 10 * 9.5 + i * 9.5 - 6, 38, 7, 5);
  }
  ctx.font = `8px ${FONT}`;
  if (fv) {
    ctx.fillStyle = '#ffd34f';
    ctx.fillText('FEVER ×2', W - 14, 56);
  } else if (combo >= feverAt - 10) {
    ctx.fillStyle = '#cfc6ff';
    ctx.fillText('FEVER: ' + (feverAt - combo) + ' LAGI', W - 14, 56);
  }
  ctx.restore();
}
function press(lane, tIn) {
  if (state !== 'play' || pressed[lane]) return;
  pressed[lane] = true;
  judge(lane, tIn);
}
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (state === 'play') pause();
    else if (state === 'pause') resume();
    return;
  }
  if (k === ' ' && state === 'play') {
    e.preventDefault();
    activateOD();
    return;
  }
  if (k === 'shift') {
    shiftDown = true;
    return;
  }
  if (k in KEYMAP && state === 'play') {
    e.preventDefault();
    if (!e.repeat) press(KEYMAP[k], inTime(e));
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'shift') {
    shiftDown = false;
    return;
  }
  if (k in KEYMAP) {
    const l = KEYMAP[k];
    pressed[l] = false;
    onRelease(l, inTime(e));
  }
});
const ptrs = {};
cv.addEventListener('pointerdown', (e) => {
  if (state !== 'play') return;
  const r = cv.getBoundingClientRect(),
    x = e.clientX - r.left;
  const g = geo();
  let lane = Math.floor((x - (W / 2 - g.bw / 2)) / (g.bw / 4));
  lane = Math.max(0, Math.min(3, lane));
  ptrs[e.pointerId] = {
    lane,
    x: e.clientX,
  };
  press(lane, inTime(e));
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs[e.pointerId];
  if (!p) return;
  wob[p.lane] = Math.min(60, wob[p.lane] + Math.abs(e.clientX - p.x));
  p.x = e.clientX;
});
const release = (e) => {
  const p = ptrs[e.pointerId];
  if (p) {
    pressed[p.lane] = false;
    delete ptrs[e.pointerId];
    onRelease(p.lane, inTime(e));
  }
};
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    stopMenuMusic();
  } else if (state === 'menu') startMenuMusic();
});
function bench2D() {
  if (!song) return null;
  const th = curTheme(),
    real = ctx,
    g = geo(),
    t = now(),
    L = lookNow(),
    use3d = !!(th.three && typeof BG3D !== 'undefined' && BG3D.active());
  const tc = document.createElement('canvas');
  tc.width = cv.width;
  tc.height = cv.height;
  const tx = tc.getContext('2d');
  tx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const gc = document.createElement('canvas');
  gc.width = gc.height = 1;
  const gl = gc.getContext('webgl');
  if (!gl) return null;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(),
    px = new Uint8Array(4);
  const flush = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  };
  const run = (fn, n = 6) => {
    const s = [];
    for (let r = 0; r < n; r++) {
      flush();
      const t0 = performance.now();
      ctx.clearRect(0, 0, W, H);
      fn();
      flush();
      s.push(performance.now() - t0);
    }
    s.sort((a, b) => a - b);
    return (s[0] + s[1] + s[2]) / 3;
  };
  const P0 = [false, false, false, false],
    F0 = [0, 0, 0, 0],
    rr = (g.bw / 4) * 0.34;
  const hw = (fv, od) => () =>
    drawHighway(th, g, {
      vid: false,
      fever: fv,
      od,
      pressed: P0,
      flash: F0,
      spb: song.spb || 0.5,
      ph: song.phase || 0,
      t,
      look: L,
      leg: use3d,
    });
  const savedBanner = banner,
    savedParts = particles.slice(),
    savedBend = bendNow;
  const res = [];
  let base = 0;
  ctx = tx;
  try {
    base = run(() => {});
    const m = (name, fn, k) => {
      const v = Math.max(0, run(fn) - base);
      let row = res.find((r) => r[0] === name);
      if (!row) {
        row = [name, null, null, null];
        res.push(row);
      }
      row[1 + k] = v;
    };
    m(
      'Latar 2D',
      () => {
        drawBackdrop(th, t, 0.5, 0, g, true, 0);
        if (!use3d) drawTierDetail(th, t, 0.5, 0, g, false);
        drawEq(th, g);
      },
      0
    );
    bendNow = 0;
    m('Jalur', hw(false, false), 0);
    bendNow = use3d ? W * 0.14 : 0;
    m('Jalur', hw(true, false), 1);
    bendNow = 0;
    m('Jalur', hw(false, true), 2);
    m(
      'Tombol A/W/S/D',
      () => {
        drawReceptors(th, g, P0, F0, 0);
        if (use3d && typeof drawLegendReceptorDeco === 'function')
          drawLegendReceptorDeco(th, g, P0, F0);
      },
      0
    );
    const notes = (col) => () => {
      for (let i = 0; i < 16; i++) {
        const p = proj(i % 4, 0.04 + i * 0.058, g);
        drawNoteShape(th, p.x, p.y, rr * 0.95 * p.s, col || th.lanes[i % 4], 1);
      }
    };
    m('Not (16 di layar)', notes(null), 0);
    m('Not (16 di layar)', notes(OD_COLOR), 2);
    particles.length = 0;
    for (let l = 0; l < 4; l++) burst(l, 12);
    const P48 = particles.slice();
    m(
      'Partikel kena not (48)',
      () => {
        particles.length = 0;
        P48.forEach((p) => particles.push(Object.assign({}, p)));
        drawParticles(0);
      },
      0
    );
    banner = null;
    const hudT = run(() => drawHUD(th, g, t, 0));
    m('HUD (skor, combo, bar)', () => drawHUD(th, g, t, 0), 0);
    const bn = (text, sub, color, kind) => () => {
      banner = {
        text,
        sub,
        color,
        life: 1.2,
        max: 2.2,
        kind,
      };
      drawHUD(th, g, t, 0);
    };
    {
      const v = Math.max(
        0,
        run(bn('FEVER ×2!', 'SEMUA POIN DIKALI 2 · NOT MAKIN DERAS', '#ffd34f', 'fever')) - hudT
      );
      res.push(['Banner FEVER', null, v, null]);
    }
    {
      const v = Math.max(
        0,
        run(bn('OVERDRIVE!', 'POIN ×1.5 · KEBAL MISS', '#6fe3ff', 'od')) - hudT
      );
      res.push(['Banner OVERDRIVE', null, null, v]);
    }
    banner = null;
    m(
      'Efek OVERDRIVE',
      () => {
        try {
          drawOdExtras(th, true, 0.5, 0);
        } catch (e) {}
        drawOdFx(th, g);
      },
      2
    );
    m('Efek khas tema', () => drawLegendFx(th, g), 0);
  } catch (e) {
    res.push(['error: ' + e.message, 0, null, null]);
  } finally {
    ctx = real;
    banner = savedBanner;
    particles.length = 0;
    savedParts.forEach((p) => particles.push(p));
    bendNow = savedBend;
    try {
      gl.getExtension('WEBGL_lose_context') && gl.getExtension('WEBGL_lose_context').loseContext();
    } catch (e) {}
  }
  return {
    parts: res,
    w: tc.width,
    h: tc.height,
  };
}
const TXC = new Map();
function txtCached(key, draw, text, fs) {
  const k =
    key +
    '|' +
    text +
    '|' +
    fs +
    '|' +
    DPR +
    '|' +
    ctx.font +
    '|' +
    ctx.textAlign +
    '|' +
    ctx.textBaseline;
  let e = TXC.get(k);
  if (!e) {
    const w = ctx.measureText(text).width,
      pad = Math.ceil(fs * 0.4 + 24),
      cw = Math.ceil(w + pad * 2),
      ch = Math.ceil(fs * 1.4 + pad * 2);
    const c2 = document.createElement('canvas');
    c2.width = Math.ceil(cw * DPR);
    c2.height = Math.ceil(ch * DPR);
    const x = c2.getContext('2d');
    x.scale(DPR, DPR);
    x.font = ctx.font;
    x.textAlign = ctx.textAlign;
    x.textBaseline = ctx.textBaseline;
    const ax =
        ctx.textAlign === 'left' || ctx.textAlign === 'start'
          ? pad
          : ctx.textAlign === 'right' || ctx.textAlign === 'end'
            ? cw - pad
            : cw / 2,
      ay = ch / 2;
    draw(x, ax, ay);
    e = {
      c: c2,
      ax,
      ay,
      cw,
      ch,
    };
    TXC.set(k, e);
    if (TXC.size > 160) TXC.delete(TXC.keys().next().value);
  }
  return e;
}
function drawTxtCached(key, draw, text, x, y, fs) {
  const e = txtCached(key, draw, text, fs);
  ctx.drawImage(e.c, x - e.ax, y - e.ay, e.cw, e.ch);
}
function styledText(J, text, x, y, fs) {
  if (J.glitch && Math.random() < 0.25) {
    const dx = (Math.random() - 0.5) * 6;
    ctx.save();
    ctx.globalAlpha *= 0.7;
    ctx.fillStyle = '#ff2fd6';
    ctx.fillText(text, x + dx - 2, y);
    ctx.fillStyle = '#00ffd5';
    ctx.fillText(text, x + dx + 2, y);
    ctx.restore();
  }
  drawTxtCached(
    'J' + J.fill.join() + J.stroke + (J.shadow || '') + (J.blocky ? 'b' : ''),
    (c, ax, ay) => {
      const gy = c.createLinearGradient(0, ay - fs * 0.8, 0, ay + fs * 0.2);
      gy.addColorStop(0, J.fill[0]);
      gy.addColorStop(1, J.fill[1]);
      if (J.blocky) {
        c.fillStyle = J.shadow || '#000';
        c.fillText(text, ax + 3, ay + 3);
      } else if (J.shadow) {
        c.shadowColor = J.shadow;
        c.shadowBlur = 16;
      }
      c.lineJoin = 'round';
      c.lineWidth = Math.max(3, fs / 6);
      c.strokeStyle = J.stroke;
      c.strokeText(text, ax, ay);
      c.shadowBlur = 0;
      c.fillStyle = gy;
      c.fillText(text, ax, ay);
    },
    text,
    x,
    y,
    fs
  );
}
const GBAR = new Map();
function glowBar(x, y, w, h, color, blur, alpha) {
  if (w <= 0.5) return;
  const key = color + '|' + h + '|' + blur + '|' + DPR + '|' + window.__blurK;
  let e = GBAR.get(key);
  if (!e) {
    const pad = Math.ceil(blur * 2.2) + 2,
      cw = pad * 2 + 32,
      ch = h + pad * 2,
      c = document.createElement('canvas');
    c.width = Math.ceil(cw * DPR);
    c.height = Math.ceil(ch * DPR);
    const g = c.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.shadowColor = color;
    g.shadowBlur = blur;
    g.shadowOffsetX = 10000 * DPR;
    g.fillStyle = color;
    g.fillRect(pad - 10000, pad, 32, h);
    e = {
      c,
      pad,
      cw,
      ch,
    };
    GBAR.set(key, e);
  }
  const k = DPR,
    P = e.pad,
    a0 = ctx.globalAlpha;
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = a0 * alpha;
  const capW = P + Math.min(16, w / 2),
    sx = x - P,
    sy = y - P;
  ctx.drawImage(e.c, 0, 0, capW * k, e.ch * k, sx, sy, capW, e.ch);
  ctx.drawImage(
    e.c,
    capW * k,
    0,
    (e.cw - 2 * capW) * k || 1,
    e.ch * k,
    sx + capW,
    sy,
    Math.max(0, w + 2 * P - 2 * capW),
    e.ch
  );
  ctx.drawImage(
    e.c,
    (e.cw - capW) * k,
    0,
    capW * k,
    e.ch * k,
    sx + w + 2 * P - capW,
    sy,
    capW,
    e.ch
  );
  ctx.restore();
}
function glowText(text, x, y, fs, fill, glow, blur) {
  drawTxtCached(
    'G' + fill + glow + blur,
    (c, ax, ay) => {
      c.fillStyle = fill;
      c.shadowColor = glow;
      c.shadowBlur = blur;
      c.fillText(text, ax, ay);
    },
    text,
    x,
    y,
    fs
  );
}
