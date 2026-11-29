const MG_CAP = 100;
const MINIGAMES = [
  {
    id: 'simon',
    px: 'brain',
    col: '#ff6b8a',
    name: 'Ingat Nada',
    desc: 'Dengar urutan nada, ulangi persis. Makin lama makin panjang.',
  },
  {
    id: 'guess',
    px: 'ear',
    col: '#6fe3ff',
    name: 'Tebak Lagu',
    desc: 'Dengar potongan 4 detik, tebak judulnya. Butuh 4 lagu.',
  },
  {
    id: 'tempo',
    px: 'metro',
    col: '#ffd23f',
    name: 'Ketuk Tempo',
    desc: 'Ketuk pas di ketukan. Hasilnya bisa dipakai buat kalibrasi.',
  },
  {
    id: 'survival',
    px: 'skull',
    col: '#ff8a3d',
    name: 'Survival',
    desc: 'Lagu tanpa akhir. Makin lama makin cepat dan padat.',
  },
  {
    id: 'jam',
    px: 'pads',
    col: '#b56bff',
    name: 'Jam Bebas',
    desc: 'Main pad sesukamu, rekam, putar ulang. Santai, tanpa skor.',
  },
];
let mgCur = null,
  mgMode = null;
function mgState() {
  profile.mg = profile.mg || {
    day: '',
    coins: 0,
    best: {},
  };
  if (profile.mg.day !== today()) {
    profile.mg.day = today();
    profile.mg.coins = 0;
  }
  profile.mg.best = profile.mg.best || {};
  return profile.mg;
}
function mgLeft() {
  return Math.max(0, MG_CAP - mgState().coins);
}
function mgReward(id, coins, record) {
  const m = mgState(),
    give = Math.max(0, Math.min(Math.round(coins), MG_CAP - m.coins));
  m.coins += give;
  profile.coins += give;
  let item = null;
  if (coins >= 10 && Math.random() < 0.15) {
    const pool = ['besar', 'santai', 'coin2', 'energyStart', 'lem', 'shield'];
    item = ITEMS.find((i) => i.id === pool[Math.floor(Math.random() * pool.length)]);
    profile.items[item.id] = (profile.items[item.id] || 0) + 1;
  }
  let isBest = false;
  if (record != null && record > (m.best[id] || 0)) {
    m.best[id] = record;
    isBest = true;
  }
  saveProfile();
  updateCoinLabels();
  return {
    give,
    item,
    isBest,
    capped: give < Math.round(coins),
  };
}
function openMgHub() {
  const m = mgState(),
    n = songs.length;
  $('mgMeterTxt').textContent = `Koin minigame hari ini ${m.coins}/${MG_CAP}`;
  $('mgMeterBar').style.width = (m.coins / MG_CAP) * 100 + '%';
  const recTxt = (id) => {
    const b = m.best[id];
    if (!b) return 'Belum ada rekor';
    return id === 'tempo'
      ? `Rekor ${b}%`
      : id === 'survival'
        ? `Rekor ${fmtTime(b)}`
        : id === 'guess'
          ? `Rekor ${b}/5`
          : `Rekor ${b}`;
  };
  $('mgGrid').innerHTML = MINIGAMES.map((g) => {
    const lock = g.id === 'guess' && n < 4;
    return `<button class="mgCab${lock ? ' lock' : ''}" data-mg="${g.id}" style="--c:${g.col}">
      <div class="scr">${ic(g.px)}</div><div class="n">${g.name}</div><div class="s">${g.desc}</div>
      <div class="rec">${lock ? `Perlu ${4 - n} lagu lagi` : g.id === 'jam' ? 'Bebas' : recTxt(g.id)}</div></button>`;
  }).join('');
  paintIcons($('mgScr'));
  show('mgScr');
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
$('mgGrid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mg]');
  if (!b) return;
  if (b.classList.contains('lock')) {
    uiSound('no');
    toast('Tebak Lagu butuh minimal 4 lagu di daftar');
    return;
  }
  openMinigame(b.dataset.mg);
});
function openMinigame(id) {
  ensureAudio();
  if (ac.state !== 'running') ac.resume();
  mgStop();
  const g = MINIGAMES.find((x) => x.id === id);
  if (id === 'survival') {
    startSurvival();
    return;
  }
  $('mgpTitle').textContent = g.name;
  $('mgpScore').textContent = '';
  show('mgPlay');
  newMaster();
  mgCur = MG_IMPL[id];
  mgCur.start($('mgArea'));
}
function mgStop() {
  if (mgCur && mgCur.stop) mgCur.stop();
  mgCur = null;
}
$('mgpBack').onclick = () => {
  mgStop();
  openMgHub();
};
function mgResult(id, big, sub, coins, record, again) {
  const r = mgReward(id, coins, record);
  const area = $('mgArea');
  area.innerHTML = `<div class="mgRes">
    <div class="rw">${esc(sub)}</div><div class="big">${esc(big)}</div>
    ${r.isBest ? '<div style="color:var(--accent)">Rekor baru!</div>' : ''}
    <div class="rw">${r.give ? `+${r.give} koin` : mgLeft() ? 'Belum dapat koin, coba lagi' : 'Jatah koin minigame hari ini sudah habis'}${r.capped && r.give ? ' (jatah harian habis)' : ''}</div>
    ${r.item ? `<div class="rw">Bonus: dapat item <b style="color:var(--txt)">${titleCase(r.item.name)}</b>!</div>` : ''}
    <div class="row"><button class="btn dark" id="mgHub">Arcade</button><button class="btn primary" id="mgAgain">Main lagi</button></div></div>`;
  if (r.give) uiSound('coin');
  area.querySelector('#mgHub').onclick = () => {
    mgStop();
    openMgHub();
  };
  area.querySelector('#mgAgain').onclick = again;
}
const MG_IMPL = {};
const mgTimers = [];
function mgLater(fn, ms) {
  const t = setTimeout(fn, ms);
  mgTimers.push(t);
  return t;
}
function mgClear() {
  mgTimers.forEach(clearTimeout);
  mgTimers.length = 0;
}
MG_IMPL.simon = (() => {
  let seq = [],
    pos = 0,
    round = 0,
    busy = false,
    area;
  const notes = () => {
    const M = MOODS[curTheme().mood] || MOODS.minor;
    return [M.scale[0] + 12, M.scale[2] + 12, M.scale[4] + 12, M.scale[6] + 12];
  };
  function lit(i, ms) {
    const b = area.querySelectorAll('.simon button')[i];
    if (!b) return;
    b.classList.add('lit');
    mgLater(() => b.classList.remove('lit'), ms);
  }
  function play(i, ms) {
    tone(curTheme().sound, ac.currentTime, notes()[i], 0.6, 0.16, master);
    lit(i, ms || 260);
  }
  function next() {
    round = seq.length;
    $('mgpScore').textContent = 'SKOR ' + round;
    seq.push(Math.floor(Math.random() * 4));
    pos = 0;
    busy = true;
    area.querySelector('.simon').classList.add('wait');
    area.querySelector('.mgMsg').innerHTML = 'Dengarkan…';
    const gap = Math.max(260, 560 - seq.length * 22);
    seq.forEach((n, k) => mgLater(() => play(n, gap * 0.7), 600 + k * gap));
    mgLater(
      () => {
        busy = false;
        area.querySelector('.simon').classList.remove('wait');
        area.querySelector('.mgMsg').innerHTML = `Giliranmu<small>${seq.length} nada</small>`;
      },
      600 + seq.length * gap
    );
  }
  function press(i) {
    if (busy) return;
    play(i, 180);
    if (i !== seq[pos]) {
      busy = true;
      SFX.fail && osc('square', 140, ac.currentTime, 0.35, 0.08, 900, master);
      area.querySelectorAll('.simon button')[seq[pos]].classList.add('lit');
      mgLater(
        () =>
          mgResult('simon', String(round), 'Kamu ingat sampai', round * 2.5, round, () =>
            start(area)
          ),
        900
      );
      return;
    }
    pos++;
    if (pos >= seq.length) {
      busy = true;
      mgLater(next, 700);
    }
  }
  function start(a) {
    area = a;
    seq = [];
    round = 0;
    mgClear();
    const th = curTheme(),
      keys = ['A', 'W', 'S', 'D'];
    area.innerHTML = `<div class="mgMsg">Siap?</div><div class="simon wait">${th.lanes.map((c, i) => `<button style="--c:${c}" data-p="${i}">${keys[i]}</button>`).join('')}</div>`;
    area.querySelectorAll('[data-p]').forEach(
      (b) =>
        (b.onpointerdown = (e) => {
          e.preventDefault();
          press(+b.dataset.p);
        })
    );
    mgLater(next, 500);
  }
  return {
    start,
    stop: mgClear,
    key: (k) => {
      const i = 'awsd'.indexOf(k);
      if (i >= 0) press(i);
    },
  };
})();
MG_IMPL.guess = (() => {
  let area,
    round = 0,
    right = 0,
    answer = null,
    opts = [],
    clipStop = null,
    locked = false;
  const ROUNDS = 5;
  function stopClip() {
    if (clipStop) {
      try {
        clipStop();
      } catch (e) {}
      clipStop = null;
    }
  }
  async function playClip(s) {
    stopClip();
    const g = ac.createGain();
    g.gain.value = 0.9;
    g.connect(master);
    if (s.type === 'gen') {
      const so = buildGen(s, 0),
        t0 = Math.max(0, so.len * 0.25 + Math.random() * so.len * 0.3),
        t1 = t0 + 4,
        base = ac.currentTime + 0.1 - t0;
      for (const e of so.events) {
        if (e.t < t0 || e.t > t1) continue;
        const tt = base + e.t;
        if (e.type === 'pad') SFX.pad(tt, e.notes, Math.min(e.dur, t1 - e.t));
        else if (e.type === 'bass') SFX.bass(tt, e.midi, Math.min(e.dur, t1 - e.t));
        else if (e.type === 'hat') SFX.hat(tt, e.open);
        else if (e.type === 'ghost') SFX.ghost(tt, e.midi, e.dur);
        else if (SFX[e.type]) SFX[e.type](tt);
      }
      for (const n of so.notes) {
        if (n.t < t0 || n.t > t1) continue;
        tone(curTheme().sound, base + n.t, (n.midi || 72) + 12, 0.5, 0.06, master);
      }
      const dead = master;
      clipStop = () => {
        try {
          dead.gain.setValueAtTime(0, ac.currentTime);
        } catch (e) {}
        newMaster();
      };
    } else {
      const buf = await getBuffer(s),
        src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(g);
      const off = buf.duration * 0.3 + Math.random() * buf.duration * 0.3;
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.9, ac.currentTime + 0.15);
      g.gain.setValueAtTime(0.9, ac.currentTime + 3.7);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 4);
      src.start(ac.currentTime, Math.min(off, Math.max(0, buf.duration - 4)), 4);
      clipStop = () => src.stop();
    }
  }
  function ask() {
    locked = false;
    round++;
    $('mgpScore').textContent = `${right}/${ROUNDS}`;
    const pool = songs.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    opts = pool.slice(0, 4);
    answer = opts[Math.floor(Math.random() * 4)];
    area.innerHTML = `<div class="mgMsg">Lagu apa ini?<small>Soal ${round} dari ${ROUNDS}</small></div>
      <button class="btn dark sm" id="gRe">${ic('sound')} Putar lagi</button>
      <div class="opts">${opts.map((s, i) => `<button data-o="${i}">${esc(s.name)}</button>`).join('')}</div>`;
    paintIcons(area);
    area.querySelector('#gRe').onclick = () => playClip(answer);
    area.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => pick(+b.dataset.o, b)));
    playClip(answer).catch(() => {});
  }
  function pick(i, b) {
    if (locked) return;
    locked = true;
    stopClip();
    const ok = opts[i] === answer;
    if (ok) {
      right++;
      SFX.ding();
    } else uiSound('no');
    area.querySelectorAll('[data-o]').forEach((x, k) => {
      if (opts[k] === answer) x.classList.add('ok');
      else if (x === b) x.classList.add('bad');
    });
    $('mgpScore').textContent = `${right}/${ROUNDS}`;
    mgLater(
      () =>
        round >= ROUNDS
          ? mgResult(
              'guess',
              `${right}/${ROUNDS}`,
              'Tebakan benar',
              right * 4 + (right === ROUNDS ? 5 : 0),
              right,
              () => start(area)
            )
          : ask(),
      1100
    );
  }
  function start(a) {
    area = a;
    round = 0;
    right = 0;
    mgClear();
    ask();
  }
  return {
    start,
    stop() {
      mgClear();
      stopClip();
    },
  };
})();
MG_IMPL.tempo = (() => {
  const BPM = 100,
    SPB = 60 / BPM,
    COUNT = 4,
    N = 16;
  let area,
    t0 = 0,
    taps = [],
    done = false,
    beatShown = -1,
    raf = 0;
  function click(t, hi) {
    osc('square', hi ? 1760 : 1320, t, 0.05, hi ? 0.1 : 0.07, 5000, master);
  }
  function loop() {
    const b = Math.floor((ac.currentTime - t0) / SPB);
    if (b !== beatShown && b >= 0) {
      beatShown = b;
      const p = area.querySelector('.tapPad');
      if (p) {
        p.classList.add('beat');
        setTimeout(() => p.classList.remove('beat'), 90);
      }
      const m = area.querySelector('.mgMsg');
      if (m)
        m.innerHTML =
          b < COUNT
            ? `Siap… ${COUNT - b}`
            : `Ketuk!<small>${Math.min(N, b - COUNT + 1)}/${N}</small>`;
    }
    if (b >= COUNT + N + 1 && !done) finish();
    if (!done) raf = requestAnimationFrame(loop);
  }
  function tap() {
    if (done) return;
    const t = ac.currentTime - t0,
      b = Math.round(t / SPB);
    if (b < COUNT || b >= COUNT + N) return;
    const off = t - b * SPB;
    if (taps.some((x) => x.b === b)) return;
    taps.push({
      b,
      off,
    });
    const d = area.querySelectorAll('.dots16 i')[b - COUNT],
      a = Math.abs(off);
    if (d) d.className = a < 0.035 ? 'g' : a < 0.08 ? 'y' : 'r';
  }
  function finish() {
    done = true;
    cancelAnimationFrame(raf);
    if (taps.length < 6) {
      mgResult('tempo', '-', 'Ketukannya kurang banyak', 0, null, () => start(area));
      return;
    }
    const offs = taps.map((x) => x.off),
      mean = offs.reduce((a, b) => a + b, 0) / offs.length;
    const acc = Math.round(
      (taps.reduce((a, x) => a + Math.max(0, 1 - Math.abs(x.off) / 0.12), 0) / N) * 100
    );
    const spread = Math.sqrt(offs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / offs.length);
    mgResult('tempo', acc + '%', 'Ketepatan', Math.round(acc / 5), acc, () => start(area));
    const ms = Math.round(mean * 1000);
    const box = document.createElement('div');
    box.className = 'mgRes';
    box.innerHTML =
      `<div class="rw">Rata-rata ketukanmu ${ms === 0 ? 'pas banget' : Math.abs(ms) + ' ms ' + (ms > 0 ? 'telat' : 'kecepetan')}</div>` +
      (taps.length >= 10 && spread < 0.06 && Math.abs(mean) < 0.25
        ? `<button class="btn dark sm" id="tCal">Pakai buat kalibrasi (${ms > 0 ? '+' : ''}${ms} ms)</button>`
        : `<div class="rw" style="font-size:13px">Buat kalibrasi, ketuk lebih rata dulu ya</div>`);
    area.appendChild(box);
    const c = box.querySelector('#tCal');
    if (c)
      c.onclick = () => {
        profile.latency = Math.round(mean * 1000) / 1000;
        saveProfile();
        toast('Kalibrasi disimpan: ' + (ms > 0 ? '+' : '') + ms + ' ms');
        c.disabled = true;
        c.textContent = 'Tersimpan';
      };
  }
  function start(a) {
    area = a;
    taps = [];
    done = false;
    beatShown = -1;
    mgClear();
    cancelAnimationFrame(raf);
    area.innerHTML = `<div class="mgMsg">Dengar ketukannya…</div><button class="tapPad">KETUK</button><div class="dots16">${'<i></i>'.repeat(N)}</div>
      <div class="rw" style="font-size:13px;color:var(--mut);text-align:center">4 ketukan awal buat ancang-ancang, lalu ketuk 16 kali pas bunyi</div>`;
    area.querySelector('.tapPad').onpointerdown = (e) => {
      e.preventDefault();
      tap();
    };
    t0 = ac.currentTime + 0.4;
    for (let i = 0; i < COUNT + N; i++) click(t0 + i * SPB, i % 4 === 0);
    raf = requestAnimationFrame(loop);
    $('mgpScore').textContent = '';
  }
  return {
    start,
    stop() {
      done = true;
      mgClear();
      cancelAnimationFrame(raf);
      try {
        master.gain.setValueAtTime(0, ac.currentTime);
      } catch (e) {}
      newMaster();
    },
    key: (k) => {
      if (k === ' ' || 'awsd'.includes(k)) tap();
    },
  };
})();
MG_IMPL.jam = (() => {
  const BPM = 100,
    SPB = 60 / BPM,
    LOOP = SPB * 16;
  let area,
    drum = true,
    rec = false,
    take = [],
    loopStart = 0,
    timer = null,
    nextBeat = 0,
    playOn = false,
    lastLoop = -1;
  const scale = () => {
    const M = MOODS[curTheme().mood] || MOODS.minor;
    return M.scale.slice(0, 8).map((m) => m + 12);
  };
  function hit(i, t) {
    tone(curTheme().sound, t || ac.currentTime, scale()[i], 0.9, 0.13, master);
    const b = area && area.querySelectorAll('.pad')[i];
    if (b) {
      b.classList.add('lit');
      setTimeout(() => b.classList.remove('lit'), 140);
    }
  }
  function sched() {
    while (nextBeat < ac.currentTime + 0.2) {
      const k = Math.round((nextBeat - loopStart) / SPB) % 16;
      if (drum) {
        if (k % 4 === 0) SFX.kick(nextBeat, master);
        if (k % 2 === 1) noise(nextBeat, 0.04, 0.06, 7500, master);
        if (k % 8 === 4) noise(nextBeat, 0.15, 0.15, 1500, master);
        if (k % 4 === 0) {
          const M = MOODS[curTheme().mood] || MOODS.minor,
            ch = M.prog[Math.floor(k / 4) % 4];
          padNotes(nextBeat, ch.pad, SPB * 4, 0.018, master);
        }
      }
      const li = Math.floor((nextBeat - loopStart) / LOOP);
      if (playOn && take.length && k === 0 && li !== lastLoop) {
        lastLoop = li;
        const base = loopStart + li * LOOP;
        take.forEach((n) => {
          const tt = base + n.t;
          mgLater(() => hit(n.i, tt), Math.max(0, (tt - ac.currentTime) * 1000 - 30));
        });
      }
      nextBeat += SPB;
    }
    const pr = ((ac.currentTime - loopStart) % LOOP) / LOOP,
      bar = area && area.querySelector('#jProg');
    if (bar) bar.style.width = pr * 100 + '%';
  }
  function press(i) {
    hit(i);
    if (rec) {
      const t = (ac.currentTime - loopStart) % LOOP;
      take.push({
        i,
        t,
      });
      $('mgpScore').textContent = take.length + ' NADA';
    }
  }
  function render() {
    const th = curTheme(),
      names = ['DO', 'RE', 'MI', 'SO', 'LA', "DO'", "RE'", "MI'"];
    area.innerHTML = `<div class="mgMsg">Jam Bebas<small>Loop 4 bar · ${BPM} BPM</small></div>
      <div class="jam">${scale()
        .map(
          (_, i) =>
            `<button class="pad" style="--c:${th.lanes[i % 4]}" data-j="${i}">${names[i]}</button>`
        )
        .join('')}</div>
      <div class="mgMeter"><div class="bar"><i id="jProg"></i></div></div>
      <div class="jamBar"><button class="btn dark sm" id="jDrum">${drum ? 'Ketukan: nyala' : 'Ketukan: mati'}</button>
        <button class="btn dark sm ${rec ? 'on' : ''}" id="jRec">${ic(rec ? 'stop' : 'rec')} ${rec ? 'Stop rekam' : 'Rekam'}</button>
        <button class="btn dark sm" id="jPlay">${ic(playOn ? 'stop' : 'play')} ${playOn ? 'Stop putar' : 'Putar'}</button>
        <button class="btn dark sm" id="jClr">${ic('trash')} Hapus</button></div>`;
    paintIcons(area);
    area.querySelectorAll('[data-j]').forEach(
      (b) =>
        (b.onpointerdown = (e) => {
          e.preventDefault();
          press(+b.dataset.j);
        })
    );
    area.querySelector('#jDrum').onclick = () => {
      drum = !drum;
      render();
    };
    area.querySelector('#jRec').onclick = () => {
      rec = !rec;
      if (rec) {
        playOn = false;
        take = [];
      } else if (take.length) {
        playOn = true;
        lastLoop = -1;
      }
      render();
      $('mgpScore').textContent = take.length ? take.length + ' NADA' : '';
    };
    area.querySelector('#jPlay').onclick = () => {
      if (!take.length) {
        toast('Rekam dulu, baru bisa diputar');
        return;
      }
      playOn = !playOn;
      lastLoop = Math.floor((ac.currentTime - loopStart) / LOOP);
      render();
    };
    area.querySelector('#jClr').onclick = () => {
      take = [];
      playOn = false;
      rec = false;
      $('mgpScore').textContent = '';
      render();
    };
  }
  function start(a) {
    area = a;
    mgClear();
    clearInterval(timer);
    take = [];
    rec = false;
    playOn = false;
    lastLoop = -1;
    loopStart = ac.currentTime + 0.15;
    nextBeat = loopStart;
    timer = setInterval(sched, 40);
    render();
    $('mgpScore').textContent = '';
  }
  return {
    start,
    stop() {
      clearInterval(timer);
      timer = null;
      mgClear();
      try {
        master.gain.setValueAtTime(0, ac.currentTime);
      } catch (e) {}
    },
    key: (k) => {
      const i = 'asdfjkl;'.indexOf(k);
      if (i >= 0) press(i);
    },
  };
})();
function startSurvival() {
  const s = {
    id: 'mg-survival',
    type: 'gen',
    name: 'Survival',
    bpm: 128,
    mood: curTheme().mood || 'minor',
    bars: 360,
    seed: 1 + Math.floor(Math.random() * 9999),
    mg: true,
  };
  mgMode = 'survival';
  startGame(s, 1, []);
}
function survivalThin(song) {
  const rng = mulberry32(7);
  song.notes.forEach((n) => {
    const keep = Math.min(1, 0.35 + n.t / 150);
    if (rng() > keep) n.skip = true;
  });
}
function survivalSpeed(t) {
  return Math.max(0.55, 1 - Math.max(0, t) / 360);
}
function survivalEnd(failed) {
  const t = Math.max(0, now()),
    hit = counts.perfect + counts.great + counts.good;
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
  state = 'menu';
  mgMode = null;
  endTrial();
  $('mgpTitle').textContent = 'Survival';
  $('mgpScore').textContent = fmtNum(score);
  show('mgPlay');
  mgCur = {
    stop() {},
  };
  mgResult(
    'survival',
    fmtTime(t),
    `Bertahan selama · ${hit} not kena`,
    Math.min(40, Math.floor(t / 8)),
    Math.floor(t),
    () => startSurvival()
  );
}
document.addEventListener('keydown', (e) => {
  if (curScreen === 'mgPlay' && mgCur && mgCur.key && !e.repeat) mgCur.key(e.key.toLowerCase());
});
