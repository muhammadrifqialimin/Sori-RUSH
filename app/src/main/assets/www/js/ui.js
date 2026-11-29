const ICONS = {
  joy: [
    '.........',
    '..#####..',
    '.#######.',
    '##.###.##',
    '#...#.#.#',
    '##.####.#',
    '#########',
    '###...###',
    '.#.....#.',
  ],
  brain: [
    '..##.##..',
    '.#######.',
    '###.#.###',
    '#.#####.#',
    '###.#.###',
    '#.#####.#',
    '.#######.',
    '..#####..',
    '...#.#...',
  ],
  ear: [
    '..####...',
    '.#....#..',
    '#..##..#.',
    '#.#..#.#.',
    '#....#.#.',
    '.#..#..#.',
    '...#..#..',
    '...#.#...',
    '....#....',
  ],
  metro: [
    '....#....',
    '....#....',
    '...#.#...',
    '...#.#...',
    '..#.#.#..',
    '..#..##..',
    '.#....##.',
    '.#######.',
    '#########',
  ],
  skull: [
    '..#####..',
    '.#######.',
    '##.###.##',
    '#...#...#',
    '##.###.##',
    '.#######.',
    '..#.#.#..',
    '..#####..',
    '.........',
  ],
  pads: [
    '####.####',
    '####.####',
    '####.####',
    '####.####',
    '.........',
    '####.####',
    '####.####',
    '####.####',
    '####.####',
  ],
  rec: [
    '.........',
    '..#####..',
    '.#######.',
    '#########',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '.........',
  ],
  stop: [
    '.........',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.........',
  ],
  gear: [
    '....#....',
    '.#.###.#.',
    '..#####..',
    '.##...##.',
    '###...###',
    '.##...##.',
    '..#####..',
    '.#.###.#.',
    '....#....',
  ],
  turtle: [
    '.........',
    '...###...',
    '..#####..',
    '.#######.',
    '#########',
    '#.#####.#',
    '..#...#..',
    '.........',
    '.........',
  ],
  big: [
    '..#####..',
    '.#.....#.',
    '#..###..#',
    '#.#####.#',
    '#.#####.#',
    '#.#####.#',
    '#..###..#',
    '.#.....#.',
    '..#####..',
  ],
  link: [
    '.###.....',
    '#...#....',
    '#...#....',
    '#..###...',
    '.####.#..',
    '...#..##.',
    '....#...#',
    '....#...#',
    '.....###.',
  ],
  battHalf: [
    '...###...',
    '.#######.',
    '.#.....#.',
    '.#.....#.',
    '.#.....#.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
  ],
  battFull: [
    '...###...',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.#######.',
  ],
  shield: [
    '#########',
    '#########',
    '##.###.##',
    '##.###.##',
    '##.....##',
    '.##.#.##.',
    '.#######.',
    '..#####..',
    '....#....',
  ],
  regen: [
    '.........',
    '.##...##.',
    '####.####',
    '####.####',
    '##.....##',
    '####.####',
    '.###.###.',
    '..#####..',
    '....#....',
  ],
  target: [
    '..#####..',
    '.#.....#.',
    '#..###..#',
    '#.#...#.#',
    '#.#.#.#.#',
    '#.#...#.#',
    '#..###..#',
    '.#.....#.',
    '..#####..',
  ],
  revive: [
    '.........',
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ],
  robot: [
    '....#....',
    '.#######.',
    '.#.###.#.',
    '.#.#.#.#.',
    '.#.###.#.',
    '.#######.',
    '..#.#.#..',
    '.#######.',
    '.##...##.',
  ],
  bomb: [
    '......#.#',
    '.....#...',
    '...###...',
    '..#####..',
    '.##.####.',
    '.#.#####.',
    '.#######.',
    '..#####..',
    '...###...',
  ],
  coins: [
    '..####...',
    '.#....#..',
    '.#.##.#..',
    '.#....#.#',
    '..####.##',
    '....#...#',
    '...#.##.#',
    '...#....#',
    '....####.',
  ],
  grade: [
    '.#######.',
    '##.....##',
    '##.......',
    '.######..',
    '.......##',
    '##.....##',
    '.#######.',
    '.........',
    '.........',
  ],
  bolt: [
    '.....###.',
    '....###..',
    '...###...',
    '..#######',
    '.....###.',
    '....###..',
    '...##....',
    '..##.....',
    '.#.......',
  ],
  combo: [
    '.........',
    '#...#....',
    '##..##...',
    '###.###..',
    '#########',
    '###.###..',
    '##..##...',
    '#...#....',
    '.........',
  ],
  flame: [
    '....#....',
    '...##....',
    '...###.#.',
    '..#####..',
    '.###.###.',
    '.##...##.',
    '.##...##.',
    '..##.##..',
    '...###...',
  ],
  star: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '..##.##..',
    '.##...##.',
    '.#.....#.',
  ],
  calendar: [
    '.#.....#.',
    '#########',
    '#########',
    '#.......#',
    '#.##.##.#',
    '#.......#',
    '#.##.##.#',
    '#.......#',
    '#########',
  ],
  heartBig: [
    '.........',
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ],
  sack: [
    '...###...',
    '....#....',
    '..#####..',
    '.#######.',
    '##.###.##',
    '#.##.##.#',
    '##.###.##',
    '#########',
    '.#######.',
  ],
  wallet: [
    '.........',
    '.######..',
    '#########',
    '#.......#',
    '#....####',
    '#....#.##',
    '#....####',
    '#.......#',
    '#########',
  ],
  bag: [
    '...###...',
    '..#...#..',
    '.#######.',
    '#########',
    '##.....##',
    '##.###.##',
    '##.....##',
    '#########',
    '#########',
  ],
  firework: [
    '....#....',
    '.#..#..#.',
    '..#.#.#..',
    '...###...',
    '#########',
    '...###...',
    '..#.#.#..',
    '.#..#..#.',
    '....#....',
  ],
  rainbow: [
    '.........',
    '..#####..',
    '.#.....#.',
    '#..###..#',
    '#.#...#.#',
    '#.#...#.#',
    '.........',
    '.........',
    '.........',
  ],
  home: [
    '....#....',
    '...###...',
    '..#####..',
    '.#######.',
    '#########',
    '.##...##.',
    '.##.#.##.',
    '.##.#.##.',
    '.#######.',
  ],
  music: [
    '...######',
    '...######',
    '...#....#',
    '...#....#',
    '...#....#',
    '.###..###',
    '####.####',
    '####.####',
    '.##...##.',
  ],
  shop: [
    '..#####..',
    '.#.....#.',
    '.#.....#.',
    '#########',
    '#########',
    '###...###',
    '#########',
    '#########',
    '.#######.',
  ],
  palette: [
    '..#####..',
    '.#######.',
    '##.###.##',
    '#########',
    '#.#######',
    '#######..',
    '######...',
    '.#####.##',
    '..####.##',
  ],
  plus: [
    '.........',
    '....#....',
    '....#....',
    '....#....',
    '.#######.',
    '....#....',
    '....#....',
    '....#....',
    '.........',
  ],
  dots: [
    '.........',
    '.........',
    '.........',
    '.........',
    '##.##.##.',
    '##.##.##.',
    '.........',
    '.........',
    '.........',
  ],
  heart: [
    '.........',
    '.##...##.',
    '#..#.#..#',
    '#...#...#',
    '#.......#',
    '.#.....#.',
    '..#...#..',
    '...#.#...',
    '....#....',
  ],
  heartF: [
    '.........',
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ],
  play: [
    '.#.......',
    '.##......',
    '.###.....',
    '.####....',
    '.#####...',
    '.####....',
    '.###.....',
    '.##......',
    '.#.......',
  ],
  coin: [
    '..#####..',
    '.#######.',
    '##.....##',
    '##.###.##',
    '##.#####.',
    '##.###.##',
    '##.....##',
    '.#######.',
    '..#####..',
  ],
  gift: [
    '.##...##.',
    '#..#.#..#',
    '.#######.',
    '#########',
    '#########',
    '.###.###.',
    '.###.###.',
    '.###.###.',
    '.#######.',
  ],
  sound: [
    '....#....',
    '...##..#.',
    '#####...#',
    '#####.#.#',
    '#####.#.#',
    '#####.#.#',
    '#####...#',
    '...##..#.',
    '....#....',
  ],
  mute: [
    '....#....',
    '...##....',
    '#####.#.#',
    '#####..#.',
    '#####.#.#',
    '#####....',
    '#####....',
    '...##....',
    '....#....',
  ],
  back: [
    '.........',
    '...#.....',
    '..##.....',
    '.#######.',
    '#########',
    '.#######.',
    '..##.....',
    '...#.....',
    '.........',
  ],
  edit: [
    '......##.',
    '.....####',
    '....####.',
    '...####..',
    '..####...',
    '.####....',
    '####.....',
    '###......',
    '##.......',
  ],
  list: [
    '.........',
    '##.######',
    '.........',
    '##.######',
    '.........',
    '##.######',
    '.........',
    '##.######',
    '.........',
  ],
  check: [
    '.........',
    '.......##',
    '......##.',
    '.....##..',
    '##..##...',
    '.####....',
    '..##.....',
    '.........',
    '.........',
  ],
  trash: [
    '...###...',
    '#########',
    '.........',
    '.#######.',
    '.#.#.#.#.',
    '.#.#.#.#.',
    '.#.#.#.#.',
    '.#.#.#.#.',
    '..#####..',
  ],
  film: [
    '#########',
    '#.#####.#',
    '#########',
    '#.......#',
    '#.......#',
    '#.......#',
    '#########',
    '#.#####.#',
    '#########',
  ],
};
function iconSvg(name) {
  const b = ICONS[name];
  if (!b) return '';
  let r = '';
  b.forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] === '#') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
  });
  return `<svg viewBox="0 0 9 9" fill="currentColor" shape-rendering="crispEdges">${r}</svg>`;
}
function paintIcons(root) {
  (root || document).querySelectorAll('i[data-ic]').forEach((i) => {
    if (i.dataset.done !== i.dataset.ic) {
      i.innerHTML = iconSvg(i.dataset.ic);
      i.dataset.done = i.dataset.ic;
    }
  });
}
const ic = (n) => `<i data-ic="${n}"></i>`;
const SCREENS = [
  'menu',
  'songs',
  'diffScr',
  'loScr',
  'editScr',
  'loadScr',
  'shopScr',
  'themeScr',
  'pauseScr',
  'result',
  'mgScr',
  'mgPlay',
];
const NAV_SCREENS = ['menu', 'songs', 'mgScr', 'shopScr', 'themeScr'];
let curScreen = 'menu';
function show(id) {
  SCREENS.forEach((s) => {
    const el = $(s),
      on = s === id;
    if (on && el.classList.contains('hidden')) {
      el.classList.remove('hidden');
      el.classList.remove('enter');
      void el.offsetWidth;
      el.classList.add('enter');
    } else if (!on) el.classList.add('hidden');
  });
  curScreen = id;
  const inGame = id === null,
    navOn = NAV_SCREENS.includes(id);
  $('nav').classList.toggle('hidden', !navOn);
  NAV_SCREENS.forEach((s) => $(s).classList.toggle('withNav', true));
  document
    .querySelectorAll('#nav button')
    .forEach((b) => b.classList.toggle('on', b.dataset.nav === id));
  $('pauseBtn').classList.toggle('hidden', !inGame);
  $('itemBtns').classList.toggle('hidden', !inGame);
  $('grain').classList.toggle('hidden', inGame);
  if (!inGame) $('odBtn').classList.add('hidden');
  if (id !== 'themeScr' && previewThemeId) {
    previewThemeId = null;
    applyThemeCss();
  }
  if (!inGame && id !== 'loadScr' && id !== 'mgPlay' && state !== 'play' && state !== 'pause')
    startMenuMusic();
  if (id === 'mgPlay') stopMenuMusic();
  if (id === 'menu') refreshHome();
  updateCoinLabels();
}
document.querySelectorAll('#nav button').forEach(
  (b) =>
    (b.onclick = () => {
      const to = b.dataset.nav;
      if (to === 'songs') renderList();
      if (to === 'shopScr') {
        openShop('item');
        return;
      }
      if (to === 'themeScr') {
        openThemes();
        return;
      }
      if (to === 'mgScr') {
        ensureAudio();
        openMgHub();
        return;
      }
      show(to);
    })
);
function updateCoinLabels() {
  document.querySelectorAll('.coinTxt').forEach((e) => (e.textContent = fmtNum(profile.coins)));
}
function countUp(el, from, to, ms, fmt, done) {
  if (!el) return;
  const t0 = performance.now();
  (function step() {
    const k = Math.min(1, (performance.now() - t0) / ms),
      v = from + (to - from) * (1 - Math.pow(1 - k, 3));
    el.textContent = fmt(v);
    if (k < 1) requestAnimationFrame(step);
    else done && done();
  })();
}
function coinsTo(from) {
  document
    .querySelectorAll('.coinTxt')
    .forEach((el) => countUp(el, from, profile.coins, 600, fmtNum));
}
function unlockAudio() {
  ensureAudio();
  if (window.__booting) {
    if (ac.state !== 'running') ac.resume();
    return;
  }
  if (ac.state === 'running') startMenuMusic();
  else ac.resume().then(() => startMenuMusic());
}
document.addEventListener('pointerdown', unlockAudio, {
  once: true,
});
document.addEventListener('keydown', unlockAudio, {
  once: true,
});
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) uiSound('tap');
});
const titleCase = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
let sheetOpen = false;
function openSheet(html, mount) {
  const box = $('sheetBox');
  box.innerHTML = '<div class="grab"></div>' + html;
  $('sheet').classList.remove('hidden');
  sheetOpen = true;
  paintIcons(box);
  mount && mount(box);
}
function closeSheet() {
  $('sheet').classList.add('hidden');
  sheetOpen = false;
}
$('sheet').addEventListener('click', (e) => {
  if (e.target.id === 'sheet') closeSheet();
});
function optionSheet(title, opts) {
  openSheet(
    `<h3>${esc(title)}</h3>` +
      opts
        .map(
          (o, i) =>
            `<button class="opt ${o.danger ? 'danger' : ''}" data-i="${i}">${ic(o.icon)}<span>${esc(o.label)}</span></button>`
        )
        .join(''),
    (box) =>
      box.querySelectorAll('.opt').forEach(
        (b) =>
          (b.onclick = () => {
            closeSheet();
            opts[+b.dataset.i].run();
          })
      )
  );
}
function promptSheet(title, value, onOk) {
  openSheet(
    `<h3>${esc(title)}</h3><input type="text" id="shIn" maxlength="24" autocomplete="off" value="${esc(value || '')}">
    <div class="sheetRow"><button class="btn dark" id="shNo">Batal</button><button class="btn primary" id="shOk">Simpan</button></div>`,
    (box) => {
      const inp = box.querySelector('#shIn');
      setTimeout(() => inp.focus(), 60);
      box.querySelector('#shNo').onclick = closeSheet;
      box.querySelector('#shOk').onclick = () => {
        const v = inp.value.trim();
        if (!v) {
          inp.focus();
          return;
        }
        closeSheet();
        onOk(v);
      };
    }
  );
}
function confirmSheet(title, msg, okLabel, onOk, okCls) {
  openSheet(
    `<h3>${esc(title)}</h3><p style="margin:0 4px 6px">${esc(msg)}</p>
    <div class="sheetRow"><button class="btn dark" id="shNo">Nggak jadi</button><button class="btn ${okCls || 'danger'}" id="shOk">${esc(okLabel)}</button></div>`,
    (box) => {
      box.querySelector('#shNo').onclick = closeSheet;
      box.querySelector('#shOk').onclick = () => {
        closeSheet();
        onOk();
      };
    }
  );
}
function refreshHome() {
  $('dailyBtn').classList.toggle('hidden', profile.lastDaily === today());
  $('dailyBtn').querySelector('span').textContent = 'Ambil +' + dailyAmt();
  const mb = $('musicBtn');
  mb.innerHTML = ic(profile.music ? 'sound' : 'mute');
  paintIcons(mb);
  const last = songs.find((s) => s.id === profile.lastSong);
  const s = last || songs[0];
  $('contCard').classList.toggle('hidden', !s);
  if (s) {
    $('contLabel').textContent = last ? 'Terakhir dimainkan' : 'Mulai dari sini aja';
    $('contName').textContent = s.name;
    const b = Math.max(bestOf(s.id, 0), bestOf(s.id, 1), bestOf(s.id, 2));
    $('contInfo').textContent = b ? 'Rekor ' + fmtNum(b) : 'Belum pernah main, cobain yuk';
    coverURL(s).then((u) => ($('contCover').src = u));
    $('contBtn').onclick = () => openDiff(s);
  }
  $('homeThemeName').textContent = titleCase(curTheme().name);
}
$('homeSongs').onclick = () => {
  renderList();
  show('songs');
};
$('homeTheme').onclick = () => openThemes();
const VMODES = [
  [
    'board',
    'Di papan tema',
    'Tema Legendary: video tampil di papan dalam dunia 3D. Tema lain tetap layar penuh',
  ],
  ['full', 'Layar penuh', 'Video memenuhi layar, efek tema tetap muncul di atasnya'],
  ['off', 'Mati', 'Video tidak diputar, hanya tema yang tampil'],
];
const HITS = [
  [
    'pitch',
    'Nada lagu',
    'Bunyi ketukan ikut nada & akor lagu (dibaca AI), dikunci tepat di ketukan',
  ],
  ['perc', 'Perkusi', 'Cuma bunyi ketuk kayu, tanpa nada'],
  ['off', 'Mati', 'Ketukan tanpa bunyi, cuma lagu'],
];
const LANEM = [
  ['on', 'Nyala', 'Nada naik → not geser ke kanan, nada turun → ke kiri (lagu yang dibaca AI)'],
  ['off', 'Mati', 'Posisi not diacak seperti biasa'],
];
const EQM = [
  [
    'auto',
    'Otomatis',
    'Mati di tema Legend (biar video & dunia 3D tidak tertutup), nyala di tema lain',
  ],
  ['on', 'Nyala', 'Batang equalizer tampil di semua tema'],
  ['off', 'Mati', 'Tidak ada batang equalizer di layar'],
];
const QUAL = [
  [
    'ultra',
    'Sangat Tinggi',
    'Grading sinematik, gambar lebih tajam & halus, tekstur detail, sinar cahaya. Disarankan untuk HP kencang',
  ],
  ['high', 'Tinggi', 'Latar 3D penuh, efek lengkap'],
  ['mid', 'Sedang', 'Latar 3D lebih ringan'],
  ['low', 'Rendah', 'Tanpa 3D, efek dikurangi. Paling hemat baterai'],
];
function weakDevice() {
  try {
    const cores = navigator.hardwareConcurrency || 8,
      mem = navigator.deviceMemory || 8;
    let gpu = '';
    const r = window.BG3D_R;
    if (r) {
      const gl = r.getContext(),
        e = gl.getExtension('WEBGL_debug_renderer_info');
      if (e) gpu = String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL) || '');
    }
    const weakGpu =
      /Mali-(T|G5[0-9]|G3|4)|Adreno \(TM\) [1-5][0-9]{2}\b|PowerVR|SwiftShader|llvmpipe/i.test(gpu);
    return cores <= 4 || mem <= 3 || weakGpu;
  } catch (e) {
    return false;
  }
}
function qNoteText(q) {
  const base = QUAL.find((x) => x[0] === q)[2];
  return q === 'ultra' && weakDevice()
    ? base +
        ' <b style="color:#ffb04f">· HP kamu terdeteksi kurang kencang, mungkin terasa patah. Kalau berat, pakai Tinggi.</b>'
    : base;
}
function openSettings() {
  const q = profile.quality || 'high',
    lat = profile.latency || 0;
  openSheet(
    `<h3>Pengaturan</h3>
    <div class="setTabs"><button data-st="g">🎨 Grafis</button><button data-st="k">⚡ Kelancaran</button><button data-st="m">🎵 Main & Suara</button><button data-st="l">ℹ️ Lainnya</button></div>
    <div class="setPane" data-sp="g">
    <div class="setLbl">Kualitas grafis</div>
    <div class="seg q4" id="qSeg">${QUAL.map(([id, n]) => `<button data-q="${id}" class="${q === id ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="setNote" id="qNote">${qNoteText(q)}</p>
    <div class="setLbl">Nyaman di mata</div>
    <div class="seg" id="cSeg"><button data-cf="1" class="${profile.comfort !== false ? 'on' : ''}">Nyala</button><button data-cf="0" class="${profile.comfort === false ? 'on' : ''}">Mati</button></div>
    <p class="setNote">Efek tetap mewah, tapi cahaya & kilat sedikit diredam dan layar tidak banyak bergetar. Enak buat main lama</p>
    <div class="setLbl">Video latar (lagu yang punya video)</div>
    <div class="seg" id="vSeg">${VMODES.map(([id, n]) => `<button data-v="${id}" class="${(profile.videoMode || 'board') === id ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="setNote" id="vNote">${VMODES.find((x) => x[0] === (profile.videoMode || 'board'))[2]}</p>
    <div class="setLbl">Equalizer di layar</div>
    <div class="seg" id="eSeg">${EQM.map(([id, n]) => `<button data-eq="${id}" class="${(profile.eqMode || 'auto') === id ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="setNote" id="eNote">${EQM.find((x) => x[0] === (profile.eqMode || 'auto'))[2]}</p>
    </div>
    <div class="setPane" data-sp="k">
    <div class="setLbl">Batas FPS</div>
    <div class="seg" id="fcSeg">${[
      [30, '30'],
      [60, '60'],
      [90, '90'],
      [120, '120'],
      [0, 'Maks'],
    ]
      .map(
        ([v, l]) =>
          `<button data-fc="${v}" class="${(profile.fpsCap == null ? 60 : profile.fpsCap) === v ? 'on' : ''}">${l}</button>`
      )
      .join('')}</div>
    <p class="setNote">60 = bawaan, paling stabil saat FEVER/OVERDRIVE. 30 = hemat baterai. Angka lebih tinggi = lebih halus, tapi GPU lebih berat. Grafik tidak berubah${(() => {
      const mx = typeof maxHz === 'function' ? maxHz() : null,
        now = window.__hz;
      if (!mx && !now) return '';
      return ` · layar HP kamu: ${now ? `sekarang <b>${now} Hz</b>` : ''}${mx && (!now || mx > now) ? `${now ? ', ' : ''}hingga <b>${mx} Hz</b> (adaptif — naik otomatis kalau Batas FPS di atas 60)` : ''}${mx && mx < 120 ? ` · pilihan di atas ${mx} sama saja dengan ${mx}` : ''}`;
    })()}</p>
    <div class="setLbl">Tampilkan FPS (kelancaran game)</div>
    <div class="seg" id="fSeg"><button data-fps="1" class="${profile.showFps ? 'on' : ''}">Nyala</button><button data-fps="0" class="${profile.showFps ? '' : 'on'}">Mati</button></div>
    <p class="setNote">Angka kecil di pojok kiri bawah saat main. Hijau = lancar (50+), kuning = cukup, merah = berat</p>
    <div class="setLbl">Mode Diagnosa</div>
    <div class="seg" id="dgSeg"><button data-dg="1" class="${profile.diag ? 'on' : ''}">Nyala</button><button data-dg="0" class="${!profile.diag ? 'on' : ''}">Mati</button></div>
    <p class="setNote">Mencatat bagian yang patah saat main, lalu menampilkan laporan di layar hasil. Screenshot laporannya untuk perbaikan</p>
    </div>
    <div class="setPane" data-sp="m">
    <div class="setLbl">Suara ketukan</div>
    <div class="seg" id="hSeg">${HITS.map(([id, n]) => `<button data-h="${id}" class="${(profile.hitSound || 'pitch') === id ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="setNote" id="hNote">${HITS.find((x) => x[0] === (profile.hitSound || 'pitch'))[2]}</p>
    <div class="setLbl">Jalur not ikut melodi</div>
    <div class="seg" id="mSeg">${LANEM.map(([id, n]) => `<button data-lm="${id}" class="${(profile.laneMelody === false ? 'off' : 'on') === id ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="setNote" id="mNote">${LANEM.find((x) => x[0] === (profile.laneMelody === false ? 'off' : 'on'))[2]}</p>
    <div class="setLbl">Kalibrasi ketukan</div>
    <div class="setRow"><span>${lat ? (lat > 0 ? '+' : '') + Math.round(lat * 1000) + ' ms' : 'Belum diatur'}</span>
      ${lat ? '<button class="btn dark sm" id="latReset">Reset</button>' : ''}<button class="btn dark sm" id="latGo">Atur lewat Ketuk Tempo</button></div>
    </div>
    <div class="setPane" data-sp="l">
    <div class="setLbl">Versi game</div>
    <div class="setRow"><span><b>소리RUSH ${
      (() => {
        try {
          return window.SoriNative && SoriNative.version ? 'v' + SoriNative.version() : '';
        } catch (e) {
          return '';
        }
      })() || '(versi tidak terbaca)'
    }</b></span></div>
    <p class="setNote">Kalau ada yang aneh setelah update, cek dulu versinya di sini. Tutup aplikasi sepenuhnya lalu buka lagi supaya file terbaru terpakai</p>
    </div>
    <div class="sheetRow"><button class="btn primary" id="shOk">Selesai</button></div>`,
    (box) => {
      box.querySelectorAll('[data-q]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.quality = b.dataset.q;
            saveProfile();
            uiSound('tap');
            resize();
            box.querySelectorAll('[data-q]').forEach((x) => x.classList.toggle('on', x === b));
            box.querySelector('#qNote').innerHTML = qNoteText(b.dataset.q);
          })
      );
      box.querySelectorAll('[data-v]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.videoMode = b.dataset.v;
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('on', x === b));
            box.querySelector('#vNote').textContent = VMODES.find((x) => x[0] === b.dataset.v)[2];
          })
      );
      box.querySelectorAll('[data-dg]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.diag = b.dataset.dg === '1';
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-dg]').forEach((x) => x.classList.toggle('on', x === b));
          })
      );
      box.querySelectorAll('[data-cf]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.comfort = b.dataset.cf === '1';
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-cf]').forEach((x) => x.classList.toggle('on', x === b));
          })
      );
      box.querySelectorAll('[data-fc]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.fpsCap = +b.dataset.fc;
            saveProfile();
            if (typeof applyRefresh === 'function') applyRefresh();
            uiSound('tap');
            box.querySelectorAll('[data-fc]').forEach((x) => x.classList.toggle('on', x === b));
          })
      );
      box.querySelectorAll('[data-fps]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.showFps = b.dataset.fps === '1';
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-fps]').forEach((x) => x.classList.toggle('on', x === b));
          })
      );
      box.querySelectorAll('[data-eq]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.eqMode = b.dataset.eq;
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-eq]').forEach((x) => x.classList.toggle('on', x === b));
            box.querySelector('#eNote').textContent = EQM.find((x) => x[0] === b.dataset.eq)[2];
          })
      );
      box.querySelectorAll('[data-h]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.hitSound = b.dataset.h;
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-h]').forEach((x) => x.classList.toggle('on', x === b));
            box.querySelector('#hNote').textContent = HITS.find((x) => x[0] === b.dataset.h)[2];
          })
      );
      box.querySelectorAll('[data-lm]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.laneMelody = b.dataset.lm === 'on';
            saveProfile();
            uiSound('tap');
            box.querySelectorAll('[data-lm]').forEach((x) => x.classList.toggle('on', x === b));
            box.querySelector('#mNote').textContent = LANEM.find((x) => x[0] === b.dataset.lm)[2];
          })
      );
      const showTab = (k) => {
        box
          .querySelectorAll('[data-st]')
          .forEach((x) => x.classList.toggle('on', x.dataset.st === k));
        box
          .querySelectorAll('[data-sp]')
          .forEach((x) => (x.style.display = x.dataset.sp === k ? '' : 'none'));
      };
      box.querySelectorAll('[data-st]').forEach(
        (b) =>
          (b.onclick = () => {
            profile.setTab = b.dataset.st;
            saveProfile();
            uiSound('tap');
            showTab(b.dataset.st);
          })
      );
      showTab(profile.setTab || 'g');
      box.querySelector('#shOk').onclick = closeSheet;
      const r = box.querySelector('#latReset');
      if (r)
        r.onclick = () => {
          profile.latency = 0;
          saveProfile();
          closeSheet();
          toast('Kalibrasi direset');
        };
      box.querySelector('#latGo').onclick = () => {
        closeSheet();
        if (typeof openMinigame === 'function') openMinigame('tempo');
      };
    }
  );
}
$('setBtn').onclick = openSettings;
$('musicBtn').onclick = () => {
  profile.music = !profile.music;
  saveProfile();
  refreshHome();
  if (profile.music) startMenuMusic();
  else stopMenuMusic();
};
$('dailyBtn').onclick = () => {
  if (profile.lastDaily === today()) return;
  const from = profile.coins;
  profile.lastDaily = today();
  profile.coins += dailyAmt();
  saveProfile();
  uiSound('coin');
  coinRain();
  refreshHome();
  coinsTo(from);
  toast('+' + dailyAmt() + ' koin! Besok datang lagi ya');
};
function coinRain() {
  const box = $('wrap');
  for (let i = 0; i < 16; i++) {
    const c = document.createElement('div');
    c.className = 'coinFx';
    c.innerHTML = iconSvg('coin');
    c.style.cssText = `position:absolute;z-index:9;top:-30px;width:20px;height:20px;color:#ffd23f;left:${10 + Math.random() * 80}%;transition:transform 1.4s cubic-bezier(.4,.1,.8,.6),opacity 1.4s;pointer-events:none`;
    box.appendChild(c);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        c.style.transform = `translateY(${H + 60}px) rotate(${Math.random() * 720}deg)`;
        c.style.opacity = 0.3;
      })
    );
    setTimeout(() => c.remove(), 1600);
  }
}
let songTab = 'all';
const isFav = (id) => profile.fav.includes(id);
function toggleFav(id) {
  const i = profile.fav.indexOf(id);
  if (i >= 0) profile.fav.splice(i, 1);
  else profile.fav.push(id);
  saveProfile();
  toast(i >= 0 ? 'Dikeluarin dari favorit' : 'Masuk favorit!');
}
function createPlaylist(name) {
  const p = {
    id: 'p-' + uid(),
    name,
    songs: [],
  };
  profile.playlists.push(p);
  saveProfile();
  return p;
}
function purgeSong(id) {
  profile.fav = profile.fav.filter((x) => x !== id);
  profile.playlists.forEach((p) => (p.songs = p.songs.filter((x) => x !== id)));
  if (profile.lastSong === id) profile.lastSong = null;
  saveProfile();
}
function tabSongs() {
  if (songTab === 'fav')
    return profile.fav.map((id) => songs.find((s) => s.id === id)).filter(Boolean);
  const pl = profile.playlists.find((p) => p.id === songTab);
  if (pl) return pl.songs.map((id) => songs.find((s) => s.id === id)).filter(Boolean);
  songTab = 'all';
  return songs
    .slice()
    .sort(
      (a, b) =>
        (profile.lastPlayed[b.id] || 0) - (profile.lastPlayed[a.id] || 0) ||
        (a.created || 0) - (b.created || 0)
    );
}
function renderTabs() {
  const tabs = [
    {
      id: 'all',
      name: 'Semua',
    },
    {
      id: 'fav',
      name: '♥ Favorit',
    },
    ...profile.playlists.map((p) => ({
      id: p.id,
      name: p.name,
    })),
  ];
  $('plTabs').innerHTML =
    tabs
      .map(
        (t) =>
          `<button class="${songTab === t.id ? 'on' : ''}" data-tab="${esc(t.id)}">${esc(t.name)}</button>`
      )
      .join('') + `<button class="add" data-tab="+">+ Playlist</button>`;
}
$('plTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  if (b.dataset.tab === '+') {
    promptSheet('Nama playlist baru', '', (name) => {
      const p = createPlaylist(name);
      songTab = p.id;
      renderList();
      toast('Playlist "' + name + '" jadi! Tekan lama lagu buat masukin');
    });
    return;
  }
  songTab = b.dataset.tab;
  renderList();
});
function songMeta(s) {
  const kind =
    s.type === 'gen'
      ? `Synth · ${s.bpm} BPM`
      : `${s.video === 'self' ? 'Video' : 'MP3'} · ${fmtDur(s.duration)}`;
  return kind + (s.video ? ' · ada video' : '');
}
function badges(s) {
  return ['G', 'S', 'H']
    .map((l, i) => {
      const g = profile.bestGrade[s.id + ':' + i],
        b = bestOf(s.id, i);
      return `<span class="${b ? 'got' : ''}" style="--c:var(--l${[2, 1, 0][i]})">${l}${g ? ' ' + g : ''}</span>`;
    })
    .join('');
}
function renderList() {
  renderTabs();
  const list = tabSongs(),
    L = $('list');
  const userPl = profile.playlists.find((p) => p.id === songTab);
  $('plBar').classList.toggle('hidden', !list.length);
  $('plMore').classList.toggle('hidden', !userPl);
  $('plCount').textContent = list.length + ' lagu';
  if (!list.length) {
    L.innerHTML = `<div class="empty">${songTab === 'fav' ? 'Belum ada favorit. Tap ♥ di lagu yang kamu suka.' : songTab === 'all' ? 'Belum ada lagu. Tekan + buat nambah.' : 'Playlist ini masih kosong.<br>Tekan lama sebuah lagu di tab Semua, lalu pilih "Masukin ke playlist".'}</div>`;
    return;
  }
  L.innerHTML = list
    .map(
      (
        s,
        i
      ) => `<div class="card" data-id="${esc(s.id)}" style="animation-delay:${Math.min(i, 10) * 0.03}s">
      <img class="cov" data-cover="${esc(s.id)}" alt="">
      <div class="t"><div class="n">${esc(s.name)}</div><div class="s">${songMeta(s)}</div><div class="badges">${badges(s)}</div></div>
      <div class="act"><button class="fav" data-fav="${esc(s.id)}">${ic(isFav(s.id) ? 'heartF' : 'heart')}</button><button data-more="${esc(s.id)}">${ic('dots')}</button></div></div>`
    )
    .join('');
  paintIcons(L);
  paintCovers(L);
}
let lpTimer = 0,
  lpFired = false;
$('list').addEventListener('pointerdown', (e) => {
  const c = e.target.closest('.card');
  if (!c || e.target.closest('button')) return;
  lpFired = false;
  clearTimeout(lpTimer);
  lpTimer = setTimeout(() => {
    lpFired = true;
    if (navigator.vibrate) navigator.vibrate(15);
    songSheet(songs.find((s) => s.id === c.dataset.id));
  }, 480);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
  $('list').addEventListener(ev, () => clearTimeout(lpTimer))
);
$('list').addEventListener('scroll', () => clearTimeout(lpTimer), {
  passive: true,
});
$('list').addEventListener('click', (e) => {
  const f = e.target.closest('[data-fav]');
  if (f) {
    e.stopPropagation();
    toggleFav(f.dataset.fav);
    renderList();
    return;
  }
  const m = e.target.closest('[data-more]');
  if (m) {
    e.stopPropagation();
    songSheet(songs.find((s) => s.id === m.dataset.more));
    return;
  }
  if (lpFired) {
    lpFired = false;
    return;
  }
  const c = e.target.closest('.card');
  if (c) openDiff(songs.find((s) => s.id === c.dataset.id));
});
function songSheet(s) {
  if (!s) return;
  const pl = profile.playlists.find((p) => p.id === songTab);
  const opts = [
    {
      icon: 'play',
      label: 'Main',
      run: () => openDiff(s),
    },
    {
      icon: isFav(s.id) ? 'heart' : 'heartF',
      label: isFav(s.id) ? 'Keluarin dari favorit' : 'Masukin favorit',
      run: () => {
        toggleFav(s.id);
        renderList();
      },
    },
    {
      icon: 'list',
      label: 'Masukin ke playlist',
      run: () => playlistPick(s),
    },
    {
      icon: 'edit',
      label: 'Ubah lagu',
      run: () => openEdit(s),
    },
  ];
  if (pl)
    opts.push({
      icon: 'trash',
      label: 'Keluarin dari "' + pl.name + '"',
      danger: true,
      run: () => {
        pl.songs = pl.songs.filter((x) => x !== s.id);
        saveProfile();
        renderList();
      },
    });
  optionSheet(s.name, opts);
}
function playlistPick(s) {
  const html =
    `<h3>Masukin "${esc(s.name)}" ke…</h3>` +
    profile.playlists
      .map(
        (p) =>
          `<button class="opt" data-p="${esc(p.id)}">${ic('list')}<span>${esc(p.name)}</span><span class="chk ${p.songs.includes(s.id) ? 'on' : ''}">${p.songs.includes(s.id) ? '✓' : ''}</span></button>`
      )
      .join('') +
    `<button class="opt" data-p="+">${ic('plus')}<span>Playlist baru</span></button>`;
  openSheet(html, (box) =>
    box.querySelectorAll('[data-p]').forEach(
      (b) =>
        (b.onclick = () => {
          if (b.dataset.p === '+') {
            closeSheet();
            promptSheet('Nama playlist baru', '', (name) => {
              const p = createPlaylist(name);
              p.songs.push(s.id);
              saveProfile();
              renderList();
              toast('Masuk ke "' + name + '"');
            });
            return;
          }
          const p = profile.playlists.find((x) => x.id === b.dataset.p),
            i = p.songs.indexOf(s.id);
          if (i >= 0) p.songs.splice(i, 1);
          else p.songs.push(s.id);
          saveProfile();
          const k = b.querySelector('.chk');
          k.classList.toggle('on', i < 0);
          k.textContent = i < 0 ? '✓' : '';
          renderList();
        })
    )
  );
}
$('plMore').onclick = () => {
  const pl = profile.playlists.find((p) => p.id === songTab);
  if (!pl) return;
  optionSheet(pl.name, [
    {
      icon: 'edit',
      label: 'Ganti nama',
      run: () =>
        promptSheet('Ganti nama playlist', pl.name, (n) => {
          pl.name = n;
          saveProfile();
          renderList();
        }),
    },
    {
      icon: 'trash',
      label: 'Hapus playlist',
      danger: true,
      run: () =>
        confirmSheet(
          'Hapus "' + pl.name + '"?',
          'Lagunya nggak ikut kehapus kok, cuma playlist-nya.',
          'Hapus',
          () => {
            profile.playlists = profile.playlists.filter((p) => p.id !== pl.id);
            songTab = 'all';
            saveProfile();
            renderList();
            toast('Playlist dihapus');
          }
        ),
    },
  ]);
};
$('plPlay').onclick = () => {
  const list = tabSongs();
  startQueue(
    list.map((s) => s.id),
    songTab === 'all'
      ? 'Semua lagu'
      : songTab === 'fav'
        ? 'Favorit'
        : (profile.playlists.find((p) => p.id === songTab) || {}).name
  );
};
$('fabAdd').onclick = () =>
  optionSheet('Tambah lagu', [
    {
      icon: 'music',
      label: 'Dari MP3 / video di HP',
      run: () => {
        $('file').value = '';
        $('file').click();
      },
    },
    {
      icon: 'plus',
      label: 'Bikin lagu synth',
      run: () =>
        openEdit(
          {
            id: 'g-' + uid(),
            type: 'gen',
            name: 'Lagu Synth ' + (songs.filter((s) => s.type === 'gen').length + 1),
            bpm: 120,
            mood: 'minor',
            bars: 32,
            seed: 1 + Math.floor(Math.random() * 9999),
            created: Date.now(),
          },
          true
        ),
    },
  ]);
let cur = null;
function openDiff(s) {
  if (!s) return;
  cur = s;
  queue = null;
  $('dName').textContent = s.name;
  $('dInfo').textContent =
    s.type === 'gen'
      ? `Synth · ${s.bpm} BPM · ${
          {
            minor: 'gelap',
            major: 'ceria',
            blues: 'blues',
          }[s.mood] || ''
        }`
      : `${s.video === 'self' ? 'Video' : 'MP3'} · ${fmtDur(s.duration)}${s.bpm ? ' · ±' + Math.round(s.bpm) + ' BPM' : ''}`;
  for (let i = 0; i < 3; i++) {
    const b = bestOf(s.id, i),
      f = bestFlag[s.id + ':' + i] || '',
      g = profile.bestGrade[s.id + ':' + i];
    $('best' + i).textContent = b
      ? `Rekor ${fmtNum(b)}${g ? ' · ' + g : ''}${f ? ' ' + f : ''}`
      : 'Belum pernah main';
  }
  $('dEdit').classList.remove('hidden');
  coverURL(s).then((u) => ($('dCover').src = u));
  show('diffScr');
}
$('dBack').onclick = () => {
  queue = null;
  renderList();
  show('songs');
};
$('dEdit').onclick = () => openEdit(cur);
document.querySelectorAll('[data-d]').forEach((b) =>
  b.addEventListener('click', () => {
    const d = +b.dataset.d;
    if (queue) {
      const s = songs.find((x) => x.id === queue.ids[0]);
      openLoadout(s, d);
    } else openLoadout(cur, d);
  })
);
let loSong = null,
  loDiff = 0,
  loSel = [];
const slotCount = () => CFG.slots + (profile.perma.slot3 ? 1 : 0) + (profile.perma.slot4 ? 1 : 0);
const dailyAmt = () => CFG.coin.daily * (profile.perma.daily2 ? 2 : 1);
function openLoadout(s, d, keep) {
  loSong = s;
  loDiff = d;
  if (!keep) loSel = [];
  loSel = loSel.filter((id) => (profile.items[id] || 0) > 0);
  $('loTitle').textContent = queue ? `${queue.name} · ${queue.ids.length} lagu berurutan` : s.name;
  $('loDiff').textContent =
    `${titleCase(DIFF_NAMES[d])} · koin ×${CFG.coin.mult[d]} (maks ${CFG.coin.cap[d]} per lagu)`;
  renderLoadout();
  show('loScr');
}
function renderLoadout() {
  const owned = ITEMS.filter((it) => (profile.items[it.id] || 0) > 0);
  $('loSlots').textContent = `Bawa item: ${loSel.length}/${slotCount()}`;
  $('loGrid').innerHTML = owned.length
    ? owned
        .map(
          (it) => `<button class="chip ${loSel.includes(it.id) ? 'on' : ''}" data-it="${it.id}">
      ${pxIcon(it, 'pxi sm')}<span class="nm">${titleCase(it.name)}</span><span class="ct">×${profile.items[it.id]}</span></button>`
        )
        .join('')
    : '<div class="empty">Belum punya item nih.<br>Mampir ke toko dulu, atau langsung gas aja.</div>';
  paintIcons($('loGrid'));
  const santaiHard = loSel.includes('santai') && loDiff === 2;
  $('loNote').textContent = queue
    ? 'Item dipakai lagi di tiap lagu selama stoknya masih ada'
    : santaiHard
      ? 'Mode Santai di Susah: koinnya dihitung kayak Sedang'
      : loSel.some((id) => id !== 'coin2')
        ? 'Rekor yang pakai item dikasih tanda 🧪'
        : 'Item langsung kepakai pas lagu mulai';
}
$('loGrid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-it]');
  if (!b) return;
  const id = b.dataset.it,
    i = loSel.indexOf(id);
  if (i >= 0) loSel.splice(i, 1);
  else if (loSel.length < slotCount()) loSel.push(id);
  else {
    uiSound('no');
    toast('Tasnya penuh, maksimal ' + slotCount() + ' item');
  }
  renderLoadout();
});
$('loStart').onclick = () => {
  if (queue) {
    queue.diff = loDiff;
    queue.items = loSel.slice();
    playQueueCurrent();
  } else startGame(loSong, loDiff, loSel.slice());
};
$('loShop').onclick = () => openShop('item', true);
$('loBack').onclick = () => {
  if (queue) openQueueDiff();
  else openDiff(loSong);
};
let shopTab = 'item',
  shopFromLoadout = false;
function openShop(tab, fromLo) {
  shopTab = tab || 'item';
  shopFromLoadout = !!fromLo;
  $('shopBack').classList.toggle('hidden', !shopFromLoadout);
  renderShop();
  show('shopScr');
}
const pxIcon = (it, cls) =>
  `<span class="${cls || 'pxi'}" style="--c:${it.col}">${ic(it.px)}</span>`;
function shopList() {
  return shopTab === 'item' ? ITEMS : shopTab === 'perma' ? PERMA : SKINS;
}
function shopCard(it) {
  const isItem = shopTab === 'item',
    isSkin = shopTab === 'skin';
  const own = isItem
    ? profile.items[it.id] || 0
    : isSkin
      ? (profile.skins || []).includes(it.id)
      : !!profile.perma[it.id];
  const locked = it.needs && !profile.perma[it.needs];
  let btn;
  if (isSkin && own) {
    const on = profile.burstSkin === it.id;
    btn = `<button class="buy ${on ? 'on' : 'ghost'}" data-equip="${it.id}">${on ? 'Dipakai' : 'Pakai'}</button>`;
  } else if (!isItem && own)
    btn = `<button class="buy done" disabled>${ic('check')} Punya</button>`;
  else if (locked) btn = `<button class="buy dim" data-buy="${it.id}">Perlu Slot 3</button>`;
  else
    btn = `<button class="buy ${profile.coins >= it.price ? '' : 'dim'}" data-buy="${it.id}">${ic('coin')} ${fmtNum(it.price)}</button>`;
  return `<div class="sCard${own && !isItem ? ' owned' : ''}">
    <div class="sTop">${pxIcon(it)}${isItem && own ? `<span class="cnt">×${own}</span>` : ''}${it.active ? '<span class="tag">aktif</span>' : ''}</div>
    <div class="sN">${titleCase(it.name)}</div><div class="sD">${it.desc}</div>${btn}</div>`;
}
function renderShop() {
  document
    .querySelectorAll('#shopTabs button')
    .forEach((b) => b.classList.toggle('on', b.dataset.tab === shopTab));
  let html = '';
  if (shopTab === 'item')
    ITEM_CATS.forEach(([c, label]) => {
      html +=
        `<div class="sec">${label}</div>` +
        ITEMS.filter((it) => it.cat === c)
          .map(shopCard)
          .join('');
    });
  else if (shopTab === 'perma')
    html = `<div class="sec">Sekali beli, berlaku selamanya</div>` + PERMA.map(shopCard).join('');
  else
    html =
      `<div class="sec">Ledakan saat not kena · berlaku di semua tema</div>
    <div class="sCard${!profile.burstSkin ? ' owned' : ''}"><div class="sTop">${pxIcon({
      px: 'palette',
      col: 'var(--accent)',
    })}</div><div class="sN">Bawaan Tema</div><div class="sD">Pakai ledakan khas dari tema yang aktif.</div>
    <button class="buy ${!profile.burstSkin ? 'on' : 'ghost'}" data-equip="">${!profile.burstSkin ? 'Dipakai' : 'Pakai'}</button></div>` +
      SKINS.map(shopCard).join('');
  $('shopGrid').innerHTML = html;
  paintIcons($('shopGrid'));
}
$('shopTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  shopTab = b.dataset.tab;
  renderShop();
  $('shopGrid').scrollTop = 0;
});
$('shopGrid').addEventListener('click', (e) => {
  const eq = e.target.closest('[data-equip]');
  if (eq) {
    profile.burstSkin = eq.dataset.equip || null;
    saveProfile();
    uiSound('tap');
    for (let l = 0; l < 4; l++) burst(l, 10);
    renderShop();
    return;
  }
  const b = e.target.closest('[data-buy]');
  if (!b) return;
  const it = shopList().find((x) => x.id === b.dataset.buy);
  if (it.needs && !profile.perma[it.needs]) {
    uiSound('no');
    toast('Beli Slot Item ke-3 dulu ya');
    return;
  }
  if (profile.coins < it.price) {
    uiSound('no');
    toast('Koinmu kurang ' + fmtNum(it.price - profile.coins) + ' lagi nih');
    return;
  }
  const go = () => {
    const from = profile.coins;
    profile.coins -= it.price;
    if (shopTab === 'item') profile.items[it.id] = (profile.items[it.id] || 0) + 1;
    else if (shopTab === 'skin') {
      profile.skins = profile.skins || [];
      profile.skins.push(it.id);
      profile.burstSkin = it.id;
    } else profile.perma[it.id] = true;
    saveProfile();
    uiSound('buy');
    toast(
      shopTab === 'skin'
        ? 'Skin ' + titleCase(it.name) + ' langsung dipakai!'
        : 'Sip, ' + titleCase(it.name) + ' masuk tas!'
    );
    coinsTo(from);
    renderShop();
  };
  if (shopTab === 'item') go();
  else
    confirmSheet(
      'Beli ' + titleCase(it.name) + '?',
      fmtNum(it.price) + ' koin, sekali beli buat selamanya.',
      'Beli',
      go,
      'go'
    );
});
$('shopBack').onclick = () => {
  if (shopFromLoadout && loSong) openLoadout(loSong, loDiff, true);
  else show('menu');
};
function openThemes() {
  previewThemeId = null;
  renderThemes();
  show('themeScr');
}
function renderThemes() {
  const order = ['base', 'common', 'rare', 'epic', 'legendary'];
  let html = '';
  order.forEach((tier) => {
    const T = TIERS[tier],
      list = THEMES.filter((t) => t.tier === tier);
    if (!list.length) return;
    html += `<div class="tierHead" style="--tc:${T.color}">${T.name}</div>`;
    html += list
      .map((th) => {
        const owned = profile.themes.includes(th.id),
          using = profile.theme === th.id,
          prev = previewThemeId === th.id;
        const dots = th.lanes.map((c) => `<i style="background:${c}"></i>`).join('');
        let btns;
        if (using) btns = `<button class="buy dim" disabled>Dipakai</button>`;
        else if (owned) btns = `<button class="buy" data-use="${th.id}">Pakai</button>`;
        else
          btns = `${!profile.tried[th.id] ? `<button class="buy ghost" data-try="${th.id}">Coba 1 lagu</button>` : ''}<button class="buy ${profile.coins >= th.price ? '' : 'dim'}" data-tbuy="${th.id}">${ic('coin')} ${fmtNum(th.price)}</button>`;
        const perks = {
          base: 'Tema bawaan',
          common: 'Warna & detail khas',
          rare: 'Latar, partikel & tulisan khusus',
          epic: 'Huruf, efek & sentuhan video khusus',
          legendary: 'Dunia 3D, video di papan & efek khusus',
        }[tier];
        return `<div class="themeCard ${tier} ${prev ? 'prev' : ''}" data-prev="${th.id}" style="--tc:${T.color}">
        <div class="sw" style="background:linear-gradient(160deg, ${th.bg[0]}, ${th.bg[1]})"><img src="img/th/${th.id}.jpg" alt="" onerror="this.remove()"><div class="dots">${dots}</div></div>
        <div class="t"><div class="tierTag">${T.name}</div><div class="n">${titleCase(th.name)}</div><div class="s">${owned ? 'Udah punya' : perks}</div></div>
        <div class="bt">${btns}</div></div>`;
      })
      .join('');
  });
  $('themeGrid').innerHTML = html;
  paintIcons($('themeGrid'));
}
$('themeGrid').addEventListener('click', (e) => {
  const use = e.target.closest('[data-use]'),
    tb = e.target.closest('[data-tbuy]'),
    tr = e.target.closest('[data-try]'),
    pv = e.target.closest('[data-prev]');
  if (use) {
    profile.theme = use.dataset.use;
    saveProfile();
    previewThemeId = null;
    applyThemeCss();
    toast('Tema baru kepasang!');
    renderThemes();
    return;
  }
  if (tb) {
    const th = THEMES.find((x) => x.id === tb.dataset.tbuy);
    if (profile.coins < th.price) {
      uiSound('no');
      toast('Koinmu kurang ' + fmtNum(th.price - profile.coins) + ' lagi nih');
      return;
    }
    const from = profile.coins;
    profile.coins -= th.price;
    profile.themes.push(th.id);
    profile.theme = th.id;
    saveProfile();
    previewThemeId = null;
    applyThemeCss();
    coinsTo(from);
    renderThemes();
    if (th.tier === 'legendary') showUnbox(th);
    else {
      uiSound('buy');
      coinRain();
      toast(titleCase(th.name) + ' kepasang. Cakep!');
    }
    return;
  }
  if (tr) {
    profile.trial = tr.dataset.try;
    saveProfile();
    gameThemeId = profile.trial;
    applyThemeCss();
    toast('Tema ini kepakai buat 1 lagu berikutnya. Pilih lagunya!');
    previewThemeId = null;
    renderList();
    show('songs');
    return;
  }
  if (pv) {
    previewThemeId = pv.dataset.prev === profile.theme ? null : pv.dataset.prev;
    applyThemeCss();
    renderThemes();
  }
});
function showUnbox(th) {
  $('ubCard').innerHTML =
    `<div class="big">${th.icon}</div><div class="tt">LEGENDARY</div><div class="nm">${titleCase(th.name)}</div>
    <div class="ss">Tema legendaris kepasang. Tunggu FEVER-nya, ada kejutan!</div><button class="btn primary" id="ubOk" style="margin-top:16px">Mantap!</button>`;
  $('unbox').classList.remove('hidden');
  uiSound('buy');
  setTimeout(() => {
    if (ac) SFX.gong();
    coinRain();
  }, 700);
  $('ubOk').onclick = () => $('unbox').classList.add('hidden');
}
let draft = null,
  isNew = false,
  confirmDel = false;
function segSet(id, v) {
  document
    .querySelectorAll('#' + id + ' button')
    .forEach((b) => b.classList.toggle('on', b.dataset.v == String(v)));
}
function segBind(id, key, num) {
  document.querySelectorAll('#' + id + ' button').forEach(
    (b) =>
      (b.onclick = () => {
        draft[key] = num ? +b.dataset.v : b.dataset.v;
        segSet(id, draft[key]);
      })
  );
}
segBind('segMood', 'mood');
segBind('segBars', 'bars', true);
segBind('segDens', 'density', true);
function openEdit(s, fresh = false) {
  if (!s) return;
  draft = {
    ...s,
  };
  isNew = fresh;
  $('eTitle').textContent = fresh ? 'Lagu baru' : 'Ubah lagu';
  $('fName').value = draft.name;
  const gen = draft.type === 'gen';
  $('genFields').classList.toggle('hidden', !gen);
  $('audFields').classList.toggle('hidden', gen);
  if (gen) {
    $('fBpm').value = draft.bpm;
    $('vBpm').textContent = draft.bpm + ' BPM';
    segSet('segMood', draft.mood);
    segSet('segBars', draft.bars);
    $('vSeed').textContent = '#' + draft.seed;
  } else {
    draft.offset = draft.offset || 0;
    draft.density = draft.density || 1;
    $('fOff').value = draft.offset;
    $('vOff').textContent = (draft.offset > 0 ? '+' : '') + draft.offset + ' ms';
    segSet('segDens', draft.density);
    $('audInfo').textContent =
      `Durasi ${fmtDur(draft.duration)} · ${draft.onsets.length} ketukan ketemu${draft.bpm ? ' · tempo ±' + Math.round(draft.bpm) + ' BPM' : ''}`;
  }
  $('eDel').classList.toggle('hidden', fresh);
  $('eDel').textContent = 'Hapus lagu';
  confirmDel = false;
  draft._vid = null;
  draft._vidDel = false;
  draft.vOff = draft.vOff || 0;
  draft._cov = null;
  draft._covDel = false;
  if (fresh) $('coverPrev').src = genCover(draft);
  else coverURL(draft).then((u) => ($('coverPrev').src = u));
  updVidUI();
  show('editScr');
}
function updVidUI() {
  const has = !!draft._vid || (!draft._vidDel && !!draft.video);
  $('vVid').textContent = draft._vid
    ? 'Baru: ' + draft._vidName
    : has
      ? draft.video === 'self'
        ? 'Dari file lagu'
        : 'Ada'
      : 'Nggak ada';
  $('fVidDel').classList.toggle('hidden', !has);
  $('vOffWrap').classList.toggle('hidden', !has);
  $('fVOff').value = draft.vOff;
  $('vVOff').textContent = (draft.vOff > 0 ? '+' : '') + (+draft.vOff).toFixed(1) + ' s';
}
$('fCovAdd').onclick = () => {
  $('cfile').value = '';
  $('cfile').click();
};
$('cfile').onchange = async (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  try {
    const b = await blobToCover(f);
    draft._cov = b;
    draft._covDel = false;
    $('coverPrev').src = URL.createObjectURL(b);
    toast('Sampul dipilih, jangan lupa Simpan');
  } catch (err) {
    toast('Gambar ini nggak bisa dibuka');
  }
};
$('fCovDel').onclick = () => {
  draft._cov = null;
  draft._covDel = true;
  $('coverPrev').src = genCover({
    ...draft,
    name: $('fName').value || draft.name,
  });
};
$('fVidAdd').onclick = () => {
  $('vfile').value = '';
  $('vfile').click();
};
$('vfile').onchange = (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  draft._vid = f;
  draft._vidMime = f.type || 'video/mp4';
  draft._vidName = f.name.slice(0, 16);
  draft._vidDel = false;
  updVidUI();
  toast('Video dipilih, jangan lupa Simpan');
};
$('fVidDel').onclick = () => {
  draft._vid = null;
  draft._vidDel = true;
  updVidUI();
};
$('fVOff').oninput = (e) => {
  draft.vOff = +e.target.value;
  $('vVOff').textContent = (draft.vOff > 0 ? '+' : '') + draft.vOff.toFixed(1) + ' s';
};
$('fBpm').oninput = (e) => {
  draft.bpm = +e.target.value;
  $('vBpm').textContent = draft.bpm + ' BPM';
};
$('fOff').oninput = (e) => {
  draft.offset = +e.target.value;
  $('vOff').textContent = (draft.offset > 0 ? '+' : '') + draft.offset + ' ms';
};
$('fReroll').onclick = () => {
  draft.seed = 1 + Math.floor(Math.random() * 9999);
  $('vSeed').textContent = '#' + draft.seed;
};
$('eCancel').onclick = () => {
  if (isNew || !cur || cur.id !== draft.id) {
    renderList();
    show('songs');
  } else openDiff(cur);
};
$('eSave').onclick = async () => {
  draft.name = ($('fName').value.trim() || 'Tanpa Judul').slice(0, 28);
  const vid = draft._vid,
    vdel = draft._vidDel,
    vmime = draft._vidMime,
    cov = draft._cov,
    cdel = draft._covDel;
  ['_vid', '_vidDel', '_vidMime', '_vidName', '_cov', '_covDel'].forEach((k) => delete draft[k]);
  try {
    $('eSave').textContent = 'Nyimpen…';
    if (vid) {
      await DB.putVideo(draft.id, vid);
      draft.video = 'sep';
      draft.videoMime = vmime;
      if (!draft.cover && !cov) {
        const fr = await videoFrame(vid);
        if (fr) {
          await DB.putCover(draft.id, fr);
          draft.cover = true;
        }
      }
    } else if (vdel) {
      if (draft.video === 'sep') await DB.delVideo(draft.id);
      draft.video = null;
    }
    if (cov) {
      await DB.putCover(draft.id, cov);
      draft.cover = true;
    } else if (cdel) {
      await DB.delCover(draft.id);
      draft.cover = false;
    }
    await DB.put(draft);
  } catch (e) {
    $('eSave').textContent = 'Simpan';
    toast('Waduh, gagal nyimpen (' + e.message + ')');
    return;
  }
  $('eSave').textContent = 'Simpan';
  dropCoverURL(draft.id);
  if (vidCache.id === draft.id) dropVidCache();
  const i = songs.findIndex((s) => s.id === draft.id);
  if (i >= 0) songs[i] = draft;
  else songs.push(draft);
  if (bufCache.id === draft.id) bufCache.song = draft;
  toast('Sip, lagunya kesimpen!');
  renderList();
  openDiff(draft);
};
$('eDel').onclick = async () => {
  if (!confirmDel) {
    confirmDel = true;
    $('eDel').textContent = 'Yakin? Tap lagi';
    setTimeout(() => {
      confirmDel = false;
      $('eDel').textContent = 'Hapus lagu';
    }, 2500);
    return;
  }
  confirmDel = false;
  $('eDel').textContent = 'Hapus lagu';
  try {
    await DB.del(draft.id);
    if (draft.type === 'audio') await DB.delAudio(draft.id);
    await DB.delVideo(draft.id);
    await DB.delCover(draft.id);
  } catch (e) {}
  if (vidCache.id === draft.id) dropVidCache();
  dropCoverURL(draft.id);
  purgeSong(draft.id);
  songs = songs.filter((s) => s.id !== draft.id);
  Object.keys(best).forEach((k) => {
    if (k.startsWith(draft.id + ':')) delete best[k];
  });
  saveBest();
  toast('Lagunya udah dihapus');
  renderList();
  show('songs');
};
$('file').onchange = async (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  show('loadScr');
  $('lTitle').textContent = 'Lagi baca lagunya…';
  $('lBar').style.width = '0%';
  $('lInfo').textContent = f.name;
  try {
    ensureAudio();
    const ab = await f.arrayBuffer();
    let buf;
    try {
      buf = await ac.decodeAudioData(ab.slice(0));
    } catch (e) {
      throw new Error('suaranya nggak bisa dibaca');
    }
    $('lTitle').textContent = 'Lagi nyari ketukannya…';
    const chans = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chans.push(buf.getChannelData(c));
    const an = await analyzeAudio(chans, buf.sampleRate, (p) => {
      $('lBar').style.width = Math.round(p * 30) + '%';
    });
    if (an.onsets.length < 8) throw new Error('ketukannya terlalu sedikit');
    $('lTitle').textContent = 'AI lagi dengerin nada lagunya…';
    $('lInfo').textContent = 'Biar bunyi ketukannya pas sama lagu (cuma sekali)';
    const pa = await pitchAnalyze(
      buf,
      an,
      (p) => {
        $('lBar').style.width = Math.round(30 + p * 68) + '%';
      },
      (st) => {
        if (st === 'fallback') $('lTitle').textContent = 'Nyetel nada lagunya…';
      }
    );
    const id = 'a-' + uid();
    const name =
      f.name
        .replace(/\.[^.]+$/, '')
        .replace(/[_]+/g, ' ')
        .trim()
        .slice(0, 28) || 'Lagu MP3';
    const isVid = /^video\//.test(f.type) || /\.(mp4|m4v|mkv|webm|mov|3gp)$/i.test(f.name);
    const song = {
      id,
      type: 'audio',
      ver: 5,
      name,
      duration: buf.duration,
      bpm: an.bpm,
      phase: an.phase,
      onsets: an.onsets,
      key: pa.key,
      chords: pa.chords,
      ai: pa.ai,
      notesAI: pa.notes,
      offset: 0,
      density: 1,
      mime: f.type || 'audio/mpeg',
      video: isVid ? 'self' : null,
      videoMime: isVid ? f.type || 'video/mp4' : null,
      vOff: 0,
      created: Date.now(),
    };
    try {
      let cv = null;
      if (isVid) cv = await videoFrame(f);
      if (!cv) {
        const raw = extractCover(ab);
        if (raw) cv = await blobToCover(raw);
      }
      if (cv) {
        await DB.putCover(id, cv);
        song.cover = true;
      }
    } catch (e) {}
    await DB.putAudio(id, ab);
    await DB.put(song);
    songs.push(song);
    bufCache = {
      id,
      buf,
      song,
    };
    renderList();
    toast(
      song.cover
        ? 'Lagu masuk, lengkap sama sampulnya!'
        : 'Lagu masuk! Sampulnya bisa diganti lewat ⋯'
    );
    openDiff(song);
  } catch (err) {
    console.error(err);
    toast(
      'Waduh, file ini nggak bisa dipakai (' +
        ((err && err.message) || 'format nggak didukung') +
        ')'
    );
    renderList();
    show('songs');
  }
};
let queue = null,
  qTimer = 0;
function startQueue(ids, name) {
  if (!ids.length) return;
  queue = {
    name: name || 'Playlist',
    ids: ids.slice(),
    idx: 0,
    diff: 1,
    items: [],
    tot: {
      score: 0,
      coins: 0,
      best: null,
      played: 0,
    },
  };
  openQueueDiff();
}
function openQueueDiff() {
  const first = songs.find((s) => s.id === queue.ids[0]);
  $('dName').textContent = queue.name;
  $('dInfo').textContent = `Main berurutan · ${queue.ids.length} lagu`;
  for (let i = 0; i < 3; i++) $('best' + i).textContent = '';
  $('dEdit').classList.add('hidden');
  if (first) coverURL(first).then((u) => ($('dCover').src = u));
  show('diffScr');
}
function playQueueCurrent() {
  const s = songs.find((x) => x.id === queue.ids[queue.idx]);
  if (!s) {
    nextQueue();
    return;
  }
  const items = queue.items.filter((id) => (profile.items[id] || 0) > 0);
  if (queue.idx > 0 && items.length < queue.items.length)
    toast('Ada item yang habis, lanjut tanpa item itu ya');
  startGame(s, queue.diff, items);
}
function nextQueue() {
  clearInterval(qTimer);
  queue.idx++;
  if (queue.idx >= queue.ids.length) {
    endQueue();
    return;
  }
  state = 'menu';
  endTrial();
  playQueueCurrent();
}
function endQueue() {
  clearInterval(qTimer);
  queue = null;
  state = 'menu';
  endTrial();
  renderList();
  show('songs');
}
function onRunEnd(info) {
  coverURL(info.song).then((u) => ($('resBg').style.backgroundImage = `url("${u}")`));
  const qp = $('qPanel');
  if (!queue) {
    qp.classList.add('hidden');
    $('resBtns').classList.remove('hidden');
    return;
  }
  const GO = 'SABCDF';
  queue.tot.score += info.score;
  queue.tot.coins += info.coins;
  queue.tot.played++;
  if (
    !info.failed &&
    (!queue.tot.best || GO.indexOf(info.grade) < GO.indexOf(queue.tot.best.grade))
  )
    queue.tot.best = {
      name: info.song.name,
      grade: info.grade,
    };
  $('resBtns').classList.add('hidden');
  qp.classList.remove('hidden');
  const last = queue.idx >= queue.ids.length - 1;
  const nextSong = !last && songs.find((s) => s.id === queue.ids[queue.idx + 1]);
  if (last) {
    const b = queue.tot.best;
    qp.innerHTML = `<div class="qn">${esc(queue.name)} beres!</div>
      <div class="stats">Total skor <b>${fmtNum(queue.tot.score)}</b><br>Total koin <b>+${fmtNum(queue.tot.coins)}</b><br>${b ? `Paling jago: <b>${esc(b.name)}</b> (${b.grade})` : ''}</div>
      <div class="row"><button class="btn primary" id="qDone">Selesai</button></div>`;
    $('qDone').onclick = endQueue;
  } else if (info.failed) {
    qp.innerHTML = `<div class="qn">Lanjut ke lagu berikutnya?</div><div class="sub">${esc(nextSong ? nextSong.name : '')}</div>
      <div class="row"><button class="btn dark" id="qStop">Keluar</button><button class="btn primary" id="qNext">Lanjut</button></div>`;
    $('qStop').onclick = endQueue;
    $('qNext').onclick = nextQueue;
  } else {
    let n = 5;
    qp.innerHTML = `<div class="sub">Lagu berikutnya</div><div class="qn">${esc(nextSong ? nextSong.name : '')}</div><div class="qc" id="qCount">5</div>
      <div class="row"><button class="btn dark" id="qStop">Berhenti</button><button class="btn primary" id="qNext">Lanjut sekarang</button></div>`;
    $('qStop').onclick = endQueue;
    $('qNext').onclick = nextQueue;
    clearInterval(qTimer);
    qTimer = setInterval(() => {
      n--;
      const el = $('qCount');
      if (el) el.textContent = n;
      if (n <= 0) nextQueue();
    }, 1000);
  }
}
function quitSilently() {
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
}
$('pResume').onclick = resume;
$('pRetry').onclick = () => {
  if (mgMode === 'survival') {
    quitSilently();
    state = 'menu';
    endTrial();
    startSurvival();
    return;
  }
  quitSilently();
  state = 'menu';
  endTrial();
  if (queue) {
    playQueueCurrent();
  } else openLoadout(curSong, diffIdx, true);
};
$('pQuit').onclick = () => {
  if (mgMode === 'survival') {
    state = 'play';
    survivalEnd(false);
    return;
  }
  if (queue) {
    quitSilently();
    endQueue();
  } else quit();
};
$('retry').onclick = () => {
  state = 'menu';
  endTrial();
  openLoadout(curSong, diffIdx, true);
};
$('toMenu').onclick = () => {
  state = 'menu';
  endTrial();
  renderList();
  show('songs');
};
function instant(el, fn) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  });
  el.addEventListener('click', (e) => e.preventDefault());
}
instant($('odBtn'), () => activateOD());
instant($('pauseBtn'), () => pause());
instant($('itemBtns'), (e) => {
  const b = e.target.closest('[data-act]');
  if (b) useActive(b.dataset.act);
});
function renderItemBtns() {
  const act = loadout.filter((id) => ITEMS.find((i) => i.id === id).active);
  $('itemBtns').innerHTML = act
    .map((id) => {
      const it = ITEMS.find((i) => i.id === id);
      return `<button class="ib ${usedActive[id] ? 'used' : ''}" data-act="${id}" ${usedActive[id] ? 'disabled' : ''} style="--c:${it.col}">${ic(it.px)}</button>`;
    })
    .join('');
  paintIcons($('itemBtns'));
}
window.onAndroidBack = function () {
  if (!$('unbox').classList.contains('hidden')) {
    $('unbox').classList.add('hidden');
    return 'ok';
  }
  if (sheetOpen) {
    closeSheet();
    return 'ok';
  }
  if (state === 'play') {
    pause();
    return 'ok';
  }
  if (state === 'pause') {
    resume();
    return 'ok';
  }
  if (curScreen === 'menu') return 'exit';
  if (curScreen === 'loadScr') return 'ok';
  if (curScreen === 'editScr') {
    $('eCancel').click();
    return 'ok';
  }
  if (curScreen === 'shopScr' && shopFromLoadout) {
    $('shopBack').click();
    return 'ok';
  }
  if (curScreen === 'mgPlay') {
    $('mgpBack').click();
    return 'ok';
  }
  if (curScreen === 'mgScr') {
    show('menu');
    return 'ok';
  }
  if (curScreen === 'loScr') {
    $('loBack').click();
    return 'ok';
  }
  if (curScreen === 'diffScr') {
    $('dBack').click();
    return 'ok';
  }
  if (curScreen === 'result') {
    if (queue) endQueue();
    else $('toMenu').click();
    return 'ok';
  }
  show('menu');
  return 'ok';
};
paintIcons(document);
applyThemeCss();
requestAnimationFrame(frame);
updateCoinLabels();
loadSongs().then(() => {
  renderList();
  refreshHome();
  updateCoinLabels();
});
try {
  ensureAudio();
  if (ac.state === 'running' && !window.__booting) startMenuMusic();
} catch (e) {}
window.__wasd = {
  analyzeAudio,
  buildAudio,
  buildGen,
  songs: () => songs,
  profile,
  CFG,
};
window.__wasdGame = () => ({
  song,
  now,
  score: () => score,
  health: () => health,
  energy: () => energy,
  combo: () => combo,
  state: () => state,
});
