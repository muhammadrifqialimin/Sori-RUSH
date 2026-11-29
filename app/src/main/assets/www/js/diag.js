window.DIAG = (function () {
  const D = {
    get on() {
      try {
        return !!profile.diag;
      } catch (e) {
        return false;
      }
    },
    frames: 0,
    sumGap: 0,
    spikes: [],
    marks: [],
    maxIn: 0,
    inN: 0,
    inSum: 0,
    t0: 0,
    gpu: {},
    skip: false,
  };
  D.start = function () {
    D.frames = 0;
    D.sumGap = 0;
    D.spikes = [];
    D.marks = [];
    D.maxIn = 0;
    D.inN = 0;
    D.inSum = 0;
    D.t0 = performance.now();
    D.gpu = {};
    D.skip = false;
  };
  D.gpuSample = function (ms, moment) {
    const g = (D.gpu[moment] = D.gpu[moment] || []);
    g.push(ms);
    D.skip = true;
  };
  D.mark = function (name) {
    if (!D.on) return;
    D.marks.push({
      at: performance.now(),
      name,
    });
  };
  D.input = function (ms) {
    D.inN++;
    D.inSum += ms;
    if (ms > D.maxIn) D.maxIn = ms;
  };
  D.frame = function (gap, logic, draw, d3) {
    if (D.skip) {
      D.skip = false;
      return;
    }
    if (gap > (1000 / 15) * 20) return;
    D.frames++;
    D.sumGap += gap;
    if (gap > 50) {
      const at = performance.now(),
        lm = D.marks[D.marks.length - 1],
        m = lm && at - lm.at < 2500 ? lm : null;
      D.spikes.push({
        gap,
        logic,
        d2: Math.max(0, draw - d3),
        d3,
        sys: Math.max(0, gap - logic - draw),
        at,
        moment: m ? m.name : 'main biasa',
      });
      if (D.spikes.length > 400) D.spikes.shift();
    }
  };
  const f = (v) => Math.round(v);
  D.report = function () {
    const old = document.getElementById('diagBox');
    if (old) old.remove();
    const fps = D.frames ? 1000 / (D.sumGap / D.frames) : 0;
    const big = D.spikes
      .slice()
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 5);
    const byMoment = {};
    D.spikes.forEach((s) => {
      const k = s.moment;
      byMoment[k] = byMoment[k] || {
        n: 0,
        max: 0,
      };
      byMoment[k].n++;
      byMoment[k].max = Math.max(byMoment[k].max, s.gap);
    });
    let th = '',
      q = '';
    try {
      th = curTheme().name || curTheme().id;
      q =
        {
          ultra: 'Sangat Tinggi',
          high: 'Tinggi',
          mid: 'Sedang',
          low: 'Rendah',
        }[profile.quality] || profile.quality;
    } catch (e) {}
    const worst = (s) => {
      const parts = [
        ['3D', s.d3],
        ['efek 2D', s.d2],
        ['logika', s.logic],
        ['GPU/sistem', s.sys],
      ];
      parts.sort((a, b) => b[1] - a[1]);
      return parts[0][0];
    };
    const box = document.createElement('div');
    box.id = 'diagBox';
    box.style.cssText =
      'position:absolute;left:4%;right:4%;top:calc(var(--top) + 8px);z-index:40;background:#0b0620f2;border:1px solid #ff4fb0;border-radius:14px;padding:12px 14px;font-family:var(--body);font-size:14px;line-height:1.35;color:#f3efff;text-align:left;box-shadow:0 6px 30px #000a;max-height:70%;overflow:auto';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:17px;color:#ffd23f">🔍 Laporan Kelancaran</b><button id="diagX" style="font-size:16px;color:#fff;padding:2px 8px">✕</button></div>
      <div>Tema: <b>${th}</b> · Kualitas: <b>${q}</b> · Layar: <b>${innerWidth}×${innerHeight}</b> @${(window.devicePixelRatio || 1).toFixed(2)}</div>
      <div>Batas FPS: <b>${(() => {
        try {
          const v = profile.fpsCap == null ? 60 : profile.fpsCap;
          return v ? v : 'Maks';
        } catch (e) {
          return '?';
        }
      })()}</b> · Layar: <b>${window.__hzNow || window.__hz || '?'} Hz</b>${window.__paceCap ? ` · jeda rata ${Math.round(window.__paceCap)} FPS` : ''}${(() => {
        const m = typeof maxHz === 'function' ? maxHz() : null;
        return m && m !== window.__hz ? ` (maks ${m} Hz)` : '';
      })()}</div>
      <div>FPS rata-rata: <b>${fps.toFixed(0)}</b> · Frame patah (&gt;50 ms): <b>${D.spikes.length}</b> · Terlama: <b>${big[0] ? f(big[0].gap) : 0} ms</b></div>
      ${
        Object.keys(D.gpu).length
          ? `<div>Waktu gambar nyata saat main (3D+2D, tunggu GPU): ${Object.entries(D.gpu)
              .map(([k, a]) => {
                const v = a.slice().sort((x, y) => x - y);
                return `${k} <b>${f(v[v.length >> 1])} ms</b>`;
              })
              .join(' · ')}</div>`
          : ''
      }
      <div>Jeda sentuhan: rata-rata <b>${D.inN ? f(D.inSum / D.inN) : 0} ms</b>, terlama <b>${f(D.maxIn)} ms</b></div>
      <div style="margin-top:6px;color:#ffd23f">Per momen</div>
      ${
        Object.keys(byMoment)
          .map(
            (k) => `<div>• ${k}: ${byMoment[k].n}× patah, terlama ${f(byMoment[k].max)} ms</div>`
          )
          .join('') || '<div>• Tidak ada patah 🎉</div>'
      }
      ${big.length ? `<div style="margin-top:6px;color:#ffd23f">5 patah terbesar</div>` + big.map((s) => `<div>• <b>${f(s.gap)} ms</b> — ${s.moment} <span style="color:#a9a2c8">(3D ${f(s.d3)} · 2D ${f(s.d2)} · logika ${f(s.logic)} · GPU/sistem ${f(s.sys)} → paling berat: ${worst(s)})</span></div>`).join('') : ''}
      ${typeof bench2D === 'function' ? `<button id="diagBench" style="margin-top:8px;width:100%;padding:8px;border-radius:10px;background:#ff4fb0;color:#fff;font-weight:700;font-size:14px">🧪 Uji per bagian (${typeof BG3D !== 'undefined' && BG3D._cur && BG3D._cur() ? '3D + 2D' : '2D'})</button><div id="diagBenchOut"></div>` : ''}
      <div style="margin-top:8px;color:#a9a2c8;font-size:12px">Screenshot laporan ini lalu kirim ke Claude.</div>`;
    const host = document.getElementById('result') || document.getElementById('wrap');
    host.appendChild(box);
    document.getElementById('diagX').onclick = (e) => {
      e.stopPropagation();
      box.remove();
    };
    const bb = document.getElementById('diagBench');
    if (bb)
      bb.onclick = (e) => {
        e.stopPropagation();
        const o = document.getElementById('diagBenchOut');
        bb.disabled = true;
        bb.textContent = '⏳ Menguji… layar bisa diam ±25 detik';
        setTimeout(() => {
          const f1 = (v) => (v == null ? '–' : Math.max(0, v).toFixed(1));
          let html = '';
          let r = null;
          try {
            r = typeof BG3D !== 'undefined' && BG3D._cur && BG3D._cur() ? BG3D.bench() : null;
          } catch (er) {
            html += `<div>Uji 3D gagal: ${er.message}</div>`;
          }
          if (r) {
            const rows = Object.entries(r.parts).sort(
              (a, b) => Math.max(b[1][0] || 0, b[1][1] || 0) - Math.max(a[1][0] || 0, a[1][1] || 0)
            );
            html += `<div style="margin-top:8px;color:#ffd23f">Uji 3D per bagian (${r.w}×${r.h} piksel${r.bloom ? ', bloom nyala' : ''})</div>
          <div>Satu frame 3D penuh: <b>${f1(r.base)} ms</b> (akhir uji ${f1(r.baseEnd)} ms)${r.fever != null ? ` · saat kamera FEVER: <b>${f1(r.fever)} ms</b>` : ''} <span style="color:#a9a2c8">(jatah 16,7 ms)</span></div>
          ${r.unstable ? `<div style="color:#ffb35a">⚠ Kecepatan GPU berubah selama uji — angka per bagian kurang bisa dipercaya, coba uji sekali lagi</div>` : `<div style="color:#7dffb0">✓ GPU stabil selama uji</div>`}
          ${r.near != null ? `<div>Tokoh utama tepat di depan kamera: <b>+${f1(r.near)} ms</b></div>` : ''}
          <div style="color:#a9a2c8">bagian: biasa · <span style="color:#ffd23f">FEVER</span></div>
          ${rows.map((x, i) => `<div>• ${x[0]}: <b style="color:${i < 3 ? '#ff7a9a' : '#f3efff'}">${f1(x[1][0])}</b> · <b style="color:#ffd23f">${f1(x[1][1])}</b> ms</div>`).join('')}`;
          }
          let r2 = null;
          try {
            r2 = bench2D();
          } catch (er) {
            html += `<div>Uji 2D gagal: ${er.message}</div>`;
          }
          if (r2) {
            const mx = (x) => Math.max(x[1] || 0, x[2] || 0, x[3] || 0),
              rows = r2.parts.slice().sort((a, b) => mx(b) - mx(a));
            html += `<div style="margin-top:8px;color:#ffd23f">Uji 2D per bagian (${r2.w}×${r2.h} piksel)</div>
          <div style="color:#a9a2c8">bagian: biasa · <span style="color:#ffd23f">FEVER</span> · <span style="color:#6fe3ff">OD</span></div>
          ${rows.map((x, i) => `<div>• ${x[0]}: <b style="color:${i < 3 ? '#ff7a9a' : '#f3efff'}">${f1(x[1])}</b> · <b style="color:#ffd23f">${f1(x[2])}</b> · <b style="color:#6fe3ff">${f1(x[3])}</b> ms</div>`).join('')}`;
          }
          bb.remove();
          o.innerHTML = html;
        }, 60);
      };
  };
  return D;
})();
