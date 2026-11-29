const coverURLs = new Map();
function id3Cover(ab) {
  const b = new Uint8Array(ab);
  if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return null;
  const ver = b[3],
    flags = b[5];
  const size = ((b[6] & 127) << 21) | ((b[7] & 127) << 14) | ((b[8] & 127) << 7) | (b[9] & 127);
  let p = 10,
    end = Math.min(b.length, 10 + size);
  if (flags & 0x40) {
    const ext =
      ver === 4
        ? ((b[10] & 127) << 21) | ((b[11] & 127) << 14) | ((b[12] & 127) << 7) | (b[13] & 127)
        : ((b[10] << 24) | (b[11] << 16) | (b[12] << 8) | b[13]) + 4;
    p += ext;
  }
  const txt = (o, n) => String.fromCharCode(...b.subarray(o, o + n));
  while (p + (ver === 2 ? 6 : 10) < end) {
    let id, fs, hs;
    if (ver === 2) {
      id = txt(p, 3);
      fs = (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5];
      hs = 6;
    } else {
      id = txt(p, 4);
      fs =
        ver === 4
          ? ((b[p + 4] & 127) << 21) |
            ((b[p + 5] & 127) << 14) |
            ((b[p + 6] & 127) << 7) |
            (b[p + 7] & 127)
          : (b[p + 4] << 24) | (b[p + 5] << 16) | (b[p + 6] << 8) | b[p + 7];
      hs = 10;
    }
    if (!id.trim() || id.charCodeAt(0) === 0 || fs <= 0) break;
    const d = p + hs;
    if (id === 'APIC' || id === 'PIC') {
      const enc = b[d];
      let q = d + 1,
        mime = 'image/jpeg';
      if (id === 'PIC') {
        const fmt = txt(q, 3).toLowerCase();
        mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
        q += 3;
      } else {
        let m = q;
        while (m < d + fs && b[m] !== 0) m++;
        mime = txt(q, m - q) || 'image/jpeg';
        q = m + 1;
      }
      q += 1;
      if (enc === 1 || enc === 2) {
        while (q + 1 < d + fs && !(b[q] === 0 && b[q + 1] === 0)) q += 2;
        q += 2;
      } else {
        while (q < d + fs && b[q] !== 0) q++;
        q += 1;
      }
      if (mime.indexOf('/') < 0) mime = 'image/' + mime.toLowerCase();
      return new Blob([b.slice(q, d + fs)], {
        type: mime,
      });
    }
    p = d + fs;
  }
  return null;
}
function mp4Cover(ab) {
  const v = new DataView(ab),
    N = ab.byteLength;
  const name = (o) =>
    String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  function find(start, end, path) {
    let p = start;
    while (p + 8 <= end) {
      let sz = v.getUint32(p);
      const typ = name(p + 4);
      let hdr = 8;
      if (sz === 1) {
        sz = Number(v.getBigUint64 ? v.getBigUint64(p + 8) : 0);
        hdr = 16;
      } else if (sz === 0) sz = end - p;
      if (sz < 8 || p + sz > end) return null;
      if (typ === path[0]) {
        if (path.length === 1) return [p + hdr, p + sz];
        const inner = typ === 'meta' ? p + hdr + 4 : p + hdr;
        const r = find(inner, p + sz, path.slice(1));
        if (r) return r;
      }
      p += sz;
    }
    return null;
  }
  try {
    const r = find(0, N, ['moov', 'udta', 'meta', 'ilst', 'covr', 'data']);
    if (!r) return null;
    const type = v.getUint32(r[0]);
    const img = new Uint8Array(ab, r[0] + 8, r[1] - r[0] - 8);
    return new Blob([img.slice()], {
      type: type === 14 ? 'image/png' : 'image/jpeg',
    });
  } catch (e) {
    return null;
  }
}
function extractCover(ab) {
  try {
    return id3Cover(ab) || mp4Cover(ab);
  } catch (e) {
    return null;
  }
}
function loadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}
async function squareJpeg(source, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const w = source.videoWidth || source.naturalWidth || source.width,
    h = source.videoHeight || source.naturalHeight || source.height;
  const m = Math.min(w, h);
  x.drawImage(source, (w - m) / 2, (h - m) / 2, m, m, 0, 0, size, size);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.85));
}
async function blobToCover(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const im = await loadImg(url);
    return await squareJpeg(im);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function videoFrame(blob) {
  return new Promise((res) => {
    const v = document.createElement('video'),
      url = URL.createObjectURL(blob);
    let done = false;
    const fin = (b) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      res(b);
    };
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.src = url;
    v.onloadedmetadata = () => {
      try {
        v.currentTime = Math.min(v.duration * 0.25 || 1, 8);
      } catch (e) {
        fin(null);
      }
    };
    v.onseeked = async () => {
      try {
        fin(await squareJpeg(v));
      } catch (e) {
        fin(null);
      }
    };
    v.onerror = () => fin(null);
    setTimeout(() => fin(null), 6000);
  });
}
const COVER_PALETTES = [
  ['#ff3d7f', '#ffd23f', '#2b0846'],
  ['#3dc5ff', '#3dffa8', '#06173a'],
  ['#ff8a3d', '#ff3b6b', '#2a0a1a'],
  ['#b86bff', '#6bd0ff', '#120a2e'],
  ['#ffe36e', '#ff8ad8', '#3a1446'],
  ['#7affd4', '#5f7bff', '#031c22'],
  ['#ffffff', '#ff4d4d', '#111111'],
  ['#ffcc33', '#ff4040', '#2a0505'],
];
function genCover(song, size = 192) {
  const key = song.name + '|' + (song.type || '');
  const h = hashStr(key),
    r = mulberry32(h),
    pal = COVER_PALETTES[hashStr(key + '#p') % COVER_PALETTES.length],
    style = hashStr('s:' + key) % 5;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, pal[2]);
  g.addColorStop(1, shade(pal[2], 30));
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  if (style === 0) {
    for (let i = 7; i > 0; i--) {
      x.fillStyle = i % 2 ? pal[0] : pal[1];
      x.globalAlpha = 0.25 + i * 0.08;
      x.beginPath();
      x.arc(size * 0.62, size * 0.6, size * 0.07 * i, 0, 6.283);
      x.fill();
    }
  } else if (style === 1) {
    x.save();
    x.translate(size / 2, size / 2);
    x.rotate(-0.6 + r() * 0.4);
    for (let i = -8; i < 8; i++) {
      x.fillStyle = i % 2 ? pal[0] : pal[1];
      x.globalAlpha = 0.85;
      x.fillRect(i * size * 0.12, -size, size * 0.05 + r() * size * 0.04, size * 2);
    }
    x.restore();
  } else if (style === 2) {
    for (let k = 0; k < 6; k++) {
      x.strokeStyle = k % 2 ? pal[0] : pal[1];
      x.lineWidth = size * 0.04;
      x.globalAlpha = 0.9;
      x.beginPath();
      for (let px = 0; px <= size; px += 4) {
        const y =
          size * (0.25 + k * 0.12) +
          Math.sin((px / size) * 6.283 * (1 + r() * 0.01) + k + (h % 7)) * size * 0.05;
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      x.stroke();
    }
  } else if (style === 3) {
    const sg = x.createLinearGradient(0, size * 0.2, 0, size * 0.8);
    sg.addColorStop(0, pal[1]);
    sg.addColorStop(1, pal[0]);
    x.fillStyle = sg;
    x.beginPath();
    x.arc(size / 2, size * 0.62, size * 0.3, Math.PI, 0);
    x.fill();
    x.fillStyle = pal[2];
    for (let i = 0; i < 5; i++)
      x.fillRect(0, size * 0.42 + i * size * 0.04 + i * i * 0.6, size, 1.5 + i * 1.2);
    x.fillStyle = shade(pal[2], -10);
    x.fillRect(0, size * 0.62, size, size);
  } else {
    for (let yy = 0; yy < 8; yy++)
      for (let xx = 0; xx < 8; xx++) {
        const rr = r();
        if (rr < 0.35) continue;
        x.fillStyle = rr > 0.8 ? pal[0] : pal[1];
        x.globalAlpha = 0.5 + rr * 0.5;
        x.beginPath();
        x.arc(((xx + 0.5) * size) / 8, ((yy + 0.5) * size) / 8, (size / 8) * 0.3 * rr, 0, 6.283);
        x.fill();
      }
  }
  x.globalAlpha = 1;
  const ch = (song.name || '?').trim().charAt(0).toUpperCase();
  x.font = `${Math.round(size * 0.42)}px 'Do Hyeon', sans-serif`;
  x.textAlign = 'left';
  x.textBaseline = 'alphabetic';
  x.fillStyle = 'rgba(0,0,0,0.35)';
  x.fillText(ch, size * 0.1 + 3, size * 0.9 + 3);
  x.fillStyle = '#ffffff';
  x.fillText(ch, size * 0.1, size * 0.9);
  return c.toDataURL('image/png');
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, v + amt));
  return (
    '#' +
    [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}
async function coverURL(song) {
  if (coverURLs.has(song.id)) return coverURLs.get(song.id);
  let url = null;
  if (song.cover) {
    try {
      const b = await DB.getCover(song.id);
      if (b) url = URL.createObjectURL(b);
    } catch (e) {}
  }
  if (!url) url = genCover(song);
  coverURLs.set(song.id, url);
  return url;
}
function dropCoverURL(id) {
  const u = coverURLs.get(id);
  if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
  coverURLs.delete(id);
}
function paintCovers(root) {
  (root || document).querySelectorAll('img[data-cover]').forEach(async (img) => {
    const s = songs.find((x) => x.id === img.dataset.cover);
    if (!s) return;
    const u = await coverURL(s);
    if (img.dataset.cover === s.id) img.src = u;
  });
}
