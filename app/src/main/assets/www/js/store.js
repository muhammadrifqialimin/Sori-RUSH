const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c]
  );
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtDur = (d) => {
  d = Math.round(d || 0);
  return Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0');
};
const fmtNum = (n) => Math.round(n).toLocaleString('id-ID');
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.style.opacity = 0), ms);
}
const lsGet = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch (e) {
    return d;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};
const DB = (() => {
  let dbp = null,
    mem = null;
  function open() {
    if (!dbp)
      dbp = new Promise((res, rej) => {
        try {
          const r = indexedDB.open('wasdHero', 3);
          r.onupgradeneeded = () => {
            const d = r.result;
            if (!d.objectStoreNames.contains('songs'))
              d.createObjectStore('songs', {
                keyPath: 'id',
              });
            if (!d.objectStoreNames.contains('audio')) d.createObjectStore('audio');
            if (!d.objectStoreNames.contains('video')) d.createObjectStore('video');
            if (!d.objectStoreNames.contains('cover')) d.createObjectStore('cover');
          };
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        } catch (e) {
          rej(e);
        }
      }).catch((e) => {
        mem = {
          songs: new Map(),
          audio: new Map(),
          video: new Map(),
          cover: new Map(),
        };
        return null;
      });
    return dbp;
  }
  async function run(store, mode, fn, memFn) {
    const d = await open();
    if (!d) return memFn(mem[store]);
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode),
        r = fn(t.objectStore(store));
      t.oncomplete = () => res(r ? r.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  return {
    all: () =>
      run(
        'songs',
        'readonly',
        (s) => s.getAll(),
        (m) => [...m.values()]
      ),
    put: (x) =>
      run(
        'songs',
        'readwrite',
        (s) => s.put(x),
        (m) => {
          m.set(x.id, x);
        }
      ),
    del: (id) =>
      run(
        'songs',
        'readwrite',
        (s) => s.delete(id),
        (m) => {
          m.delete(id);
        }
      ),
    putAudio: (id, v) =>
      run(
        'audio',
        'readwrite',
        (s) => s.put(v, id),
        (m) => {
          m.set(id, v);
        }
      ),
    getAudio: (id) =>
      run(
        'audio',
        'readonly',
        (s) => s.get(id),
        (m) => m.get(id)
      ),
    delAudio: (id) =>
      run(
        'audio',
        'readwrite',
        (s) => s.delete(id),
        (m) => {
          m.delete(id);
        }
      ),
    putVideo: (id, v) =>
      run(
        'video',
        'readwrite',
        (s) => s.put(v, id),
        (m) => {
          m.set(id, v);
        }
      ),
    getVideo: (id) =>
      run(
        'video',
        'readonly',
        (s) => s.get(id),
        (m) => m.get(id)
      ),
    delVideo: (id) =>
      run(
        'video',
        'readwrite',
        (s) => s.delete(id),
        (m) => {
          m.delete(id);
        }
      ),
    putCover: (id, v) =>
      run(
        'cover',
        'readwrite',
        (s) => s.put(v, id),
        (m) => {
          m.set(id, v);
        }
      ),
    getCover: (id) =>
      run(
        'cover',
        'readonly',
        (s) => s.get(id),
        (m) => m.get(id)
      ),
    delCover: (id) =>
      run(
        'cover',
        'readwrite',
        (s) => s.delete(id),
        (m) => {
          m.delete(id);
        }
      ),
  };
})();
const profile = Object.assign(
  {
    coins: 0,
    items: {},
    perma: {},
    themes: ['neon'],
    theme: 'neon',
    lastDaily: '',
    trial: null,
    tried: {},
    tips: {},
    music: true,
    playlists: [],
    fav: [],
    lastPlayed: {},
    bestGrade: {},
    lastSong: null,
    quality: 'high',
    videoMode: 'board',
    burstSkin: null,
    skins: [],
    mg: {
      day: '',
      coins: 0,
      best: {},
    },
    latency: 0,
  },
  lsGet('wasdProfile', {})
);
function saveProfile() {
  lsSet('wasdProfile', profile);
}
const today = () => new Date().toDateString();
let best = lsGet('wasdHeroBest2', {});
let bestFlag = lsGet('wasdHeroBestFlag', {});
const bestOf = (id, d) => best[id + ':' + d] || 0;
function saveBest() {
  lsSet('wasdHeroBest2', best);
  lsSet('wasdHeroBestFlag', bestFlag);
}
const BUILTIN = [
  {
    id: 'b-neon',
    type: 'gen',
    name: 'Neon Pulse',
    bpm: 120,
    mood: 'minor',
    bars: 32,
    seed: 22,
    order: 1,
  },
  {
    id: 'b-sunny',
    type: 'gen',
    name: 'Sunny Arcade',
    bpm: 105,
    mood: 'major',
    bars: 32,
    seed: 7,
    order: 2,
  },
  {
    id: 'b-blues',
    type: 'gen',
    name: 'Midnight Blues',
    bpm: 95,
    mood: 'blues',
    bars: 32,
    seed: 41,
    order: 3,
  },
  {
    id: 'b-turbo',
    type: 'gen',
    name: 'Turbo Night',
    bpm: 145,
    mood: 'minor',
    bars: 32,
    seed: 33,
    order: 4,
  },
];
let songs = [];
async function loadSongs() {
  try {
    songs = await DB.all();
    let seeded = false;
    try {
      seeded = localStorage.getItem('wasdSeeded') === '1';
    } catch (e) {}
    if (!songs.length && !seeded) {
      for (const s of BUILTIN)
        await DB.put({
          ...s,
          created: Date.now() - 1e6 + s.order,
        });
      try {
        localStorage.setItem('wasdSeeded', '1');
      } catch (e) {}
      songs = await DB.all();
    }
  } catch (e) {
    songs = BUILTIN.map((s) => ({
      ...s,
    }));
  }
  songs.sort((a, b) => (a.created || 0) - (b.created || 0));
}
