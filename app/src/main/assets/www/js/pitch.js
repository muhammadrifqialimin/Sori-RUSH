const PITCH = (() => {
  const BASE = 'js/lib/bp/';
  let libP = null,
    modelP = null;
  const loadScript = (src) =>
    new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = () => rej(new Error('pustaka AI gagal dimuat'));
      document.head.appendChild(s);
    });
  const xhr = (url, type) =>
    new Promise((res, rej) => {
      const x = new XMLHttpRequest();
      x.open('GET', url);
      x.responseType = type;
      x.onload = () =>
        (x.status === 200 || x.status === 0) && x.response
          ? res(x.response)
          : rej(new Error('file AI ' + x.status));
      x.onerror = () => rej(new Error('file AI tidak terbaca'));
      x.send();
    });
  async function ensure() {
    if (!libP) libP = loadScript(BASE + 'bp.min.js');
    await libP;
    if (!modelP)
      modelP = (async () => {
        const tf = BPLIB.tf;
        const ok = await tf.setBackend('webgl').catch(() => false);
        await tf.ready();
        if (!ok || tf.getBackend() !== 'webgl') throw new Error('GPU tidak tersedia');
        const mj = await xhr(BASE + 'model.json', 'json'),
          bin = await xhr(BASE + 'model.bin', 'arraybuffer');
        return tf.loadGraphModel(
          tf.io.fromMemory({
            modelTopology: mj.modelTopology,
            weightSpecs: mj.weightsManifest[0].weights,
            weightData: bin,
            format: mj.format,
            generatedBy: mj.generatedBy,
            convertedBy: mj.convertedBy,
          })
        );
      })();
    try {
      return await modelP;
    } catch (e) {
      modelP = null;
      throw e;
    }
  }
  async function transcribe(buf, onProg) {
    const model = await ensure(),
      L = BPLIB;
    const len = Math.ceil(buf.duration * 22050),
      off = new OfflineAudioContext(1, len, 22050);
    const src = off.createBufferSource();
    src.buffer = buf;
    src.connect(off.destination);
    src.start();
    const mono = (await off.startRendering()).getChannelData(0);
    const bp = new L.BasicPitch(model),
      frames = [],
      onsets = [];
    await bp.evaluateModel(
      mono,
      (f, o) => {
        for (const r of f) frames.push(Float32Array.from(r));
        for (const r of o) onsets.push(Float32Array.from(r));
      },
      (p) => onProg && onProg(p)
    );
    const ev = L.noteFramesToTime(L.outputToNotesPoly(frames, onsets, 0.45, 0.28, 5));
    try {
      model.dispose();
      modelP = null;
      L.tf.disposeVariables();
      L.tf.engine().reset();
    } catch (e) {}
    return ev
      .map((n) => [
        Math.round(n.startTimeSeconds * 1000) / 1000,
        Math.round(n.durationSeconds * 1000) / 1000,
        n.pitchMidi,
        Math.round(n.amplitude * 100) / 100,
      ])
      .sort((a, b) => a[0] - b[0]);
  }
  const KMAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
    KMIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function keyOf(h) {
    let best = {
      tonic: 9,
      minor: true,
      r: -9,
    };
    const corr = (prof, rot) => {
      let mx = 0,
        my = 0;
      for (let i = 0; i < 12; i++) {
        mx += h[(i + rot) % 12];
        my += prof[i];
      }
      mx /= 12;
      my /= 12;
      let n = 0,
        dx = 0,
        dy = 0;
      for (let i = 0; i < 12; i++) {
        const a = h[(i + rot) % 12] - mx,
          b = prof[i] - my;
        n += a * b;
        dx += a * a;
        dy += b * b;
      }
      return n / Math.sqrt(dx * dy || 1);
    };
    for (let r = 0; r < 12; r++) {
      const a = corr(KMAJ, r),
        b = corr(KMIN, r);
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
    return best;
  }
  const scaleOf = (key) =>
    (key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((d) => (key.tonic + d) % 12);
  const tonesOf = (ch) => [ch.r, (ch.r + (ch.m ? 3 : 4)) % 12, (ch.r + 7) % 12];
  function bestChord(h, bass, scale, prev) {
    let tot = 0;
    for (let i = 0; i < 12; i++) tot += h[i];
    if (tot < 1e-6) return prev;
    let best = null,
      bs = -1e9;
    for (let r = 0; r < 12; r++)
      for (const m of [0, 1]) {
        const T = [r, (r + (m ? 3 : 4)) % 12, (r + 7) % 12];
        let s = h[T[0]] * 1.15 + h[T[1]] + h[T[2]] * 0.9;
        for (let i = 0; i < 12; i++) if (!T.includes(i)) s -= h[i] * 0.45;
        if (bass === r) s += tot * 0.18;
        else if (bass != null && T.includes(bass)) s += tot * 0.05;
        if (T.every((x) => scale.includes(x))) s += tot * 0.12;
        if (prev && prev.r === r && prev.m === m) s += tot * 0.1;
        if (s > bs) {
          bs = s;
          best = {
            r,
            m,
          };
        }
      }
    return best;
  }
  function harmonize(onsets, notes, opts) {
    const dur = opts.duration,
      spb = opts.bpm ? 60 / opts.bpm : 0.5,
      ph = opts.phase || 0;
    const gh = new Float64Array(12);
    if (notes.length) {
      for (const [, d, m, a] of notes) gh[m % 12] += a * Math.min(d, 1.5);
    } else for (const o of onsets) if (o[4] != null) gh[o[4]] += o[1];
    const key = notes.length ? keyOf(gh) : opts.key || keyOf(gh),
      scale = scaleOf(key);
    const win = spb,
      t0 = ph - Math.ceil(ph / win) * win,
      nW = Math.ceil((dur - t0) / win) + 1;
    const hs = Array.from(
        {
          length: nW,
        },
        () => new Float64Array(12)
      ),
      bassM = new Array(nW).fill(99),
      bassPc = new Array(nW).fill(null);
    if (notes.length) {
      for (const [t, d, m, a] of notes) {
        if (m < 55 && d < 0.12) continue;
        const e = t + d;
        let i0 = Math.max(0, Math.floor((t - t0) / win)),
          i1 = Math.min(nW - 1, Math.floor((e - t0) / win));
        for (let i = i0; i <= i1; i++) {
          const ws = t0 + i * win,
            ov = Math.min(e, ws + win) - Math.max(t, ws);
          if (ov <= 0) continue;
          hs[i][m % 12] += a * ov * (m < 55 ? 1.4 : 1);
          if (m < bassM[i] && a > 0.3) {
            bassM[i] = m;
            bassPc[i] = m % 12;
          }
        }
      }
    } else
      for (const o of onsets) {
        if (o[4] == null) continue;
        const i = Math.floor((o[0] - t0) / win);
        if (i >= 0 && i < nW) hs[i][o[4]] += o[1];
      }
    const chords = [];
    let prev = {
      r: key.tonic,
      m: key.minor ? 1 : 0,
    };
    for (let i = 0; i < nW; i++) {
      prev = bestChord(hs[i], bassPc[i], scale, prev) || prev;
      chords.push([Math.round((t0 + i * win) * 1000) / 1000, prev.r, prev.m]);
    }
    const chordAt = (t) => {
      const i = Math.max(0, Math.min(nW - 1, Math.floor((t - t0) / win)));
      return {
        r: chords[i][1],
        m: chords[i][2],
      };
    };
    const starts = notes.map((n) => n[0]);
    const lb = (x) => {
      let lo = 0,
        hi = starts.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (starts[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };
    let prevM = 72;
    const fit = (m, ref) => {
      while (m < ref - 6) m += 12;
      while (m > ref + 6) m -= 12;
      while (m < 60) m += 12;
      while (m > 86) m -= 12;
      return m;
    };
    const nearestTone = (m, T) => {
      let best = m,
        bd = 99;
      for (let d = -6; d <= 6; d++) {
        const pc = (((m + d) % 12) + 12) % 12;
        if (T.includes(pc) && Math.abs(d) < bd) {
          bd = Math.abs(d);
          best = m + d;
        }
      }
      return best;
    };
    const info = onsets.map((o) => {
      const t = o[0];
      let mel = null,
        maxA = 0,
        sounding = false;
      if (notes.length) {
        for (let j = lb(t - 0.07); j < notes.length && notes[j][0] <= t + 0.1; j++) {
          const n = notes[j];
          if (n[2] >= 48 && n[2] <= 92) maxA = Math.max(maxA, n[3]);
        }
        for (let j = lb(t - 0.07); j < notes.length && notes[j][0] <= t + 0.1; j++) {
          const n = notes[j];
          if (n[2] < 48 || n[2] > 92 || n[3] < maxA * 0.55) continue;
          if (!mel || n[2] > mel[2]) mel = n;
        }
        if (!mel) {
          for (let j = lb(t - 3); j < notes.length && notes[j][0] <= t; j++) {
            const n = notes[j];
            if (n[0] + n[1] >= t - 0.02) {
              sounding = true;
              break;
            }
          }
        }
      }
      return {
        mel,
        sounding,
      };
    });
    const rapAt = (t) => {
      if (!notes.length) return false;
      let n = 0,
        sh = 0,
        jump = 0,
        pm = null;
      for (let j = lb(t - 1.2); j < notes.length && notes[j][0] <= t + 1.2; j++) {
        const x = notes[j];
        if (x[2] < 52 || x[2] > 84) continue;
        n++;
        if (x[1] < 0.17) sh++;
        if (pm != null && Math.abs(x[2] - pm) >= 3) jump++;
        pm = x[2];
      }
      return n >= 7 && sh / n > 0.6 && jump / n > 0.35;
    };
    const rap = onsets.map((o) => rapAt(o[0]));
    const mp = info
      .filter((x) => x.mel)
      .map((x) => x.mel[2])
      .sort((a, b) => a - b);
    const shift = mp.length ? 12 * Math.round((72 - mp[Math.floor(mp.length / 2)]) / 12) : 0;
    const clampR = (m) => {
      while (m < 57) m += 12;
      while (m > 89) m -= 12;
      return m;
    };
    const out = onsets.map((o, k) => {
      const t = o[0],
        ch = chordAt(t),
        T = tonesOf(ch),
        { mel, sounding } = info[k];
      let m;
      if (rap[k]) {
        if (o[2] >= 2) return -1;
        m = fit(60 + ch.r, prevM);
        prevM = m;
        return m;
      }
      if (mel) {
        const pc = mel[2] % 12;
        m = clampR(mel[2] + shift);
        if (!T.includes(pc)) {
          const clash = T.some((x) => {
            const d = (((pc - x) % 12) + 12) % 12;
            return d === 1 || d === 11;
          });
          if (mel[3] < 0.33 || (!scale.includes(pc) && mel[3] < 0.6) || (clash && mel[3] < 0.42))
            m = nearestTone(m, T);
        }
      } else if (notes.length && !sounding && o[2] >= 2) {
        return -1;
      } else {
        const cand = o[4] != null && T.includes(o[4]) ? o[4] : null;
        m = cand != null ? fit(60 + cand, prevM) : nearestTone(prevM, T);
      }
      prevM = m;
      return m;
    });
    return {
      pitches: out,
      rap,
      raw: info.map((x) => (x.mel ? x.mel[2] : null)),
      chords,
      key: {
        tonic: key.tonic,
        minor: !!key.minor,
      },
    };
  }
  return {
    ensure,
    transcribe,
    harmonize,
    tonesOf,
  };
})();
async function pitchAnalyze(buf, an, onProg, onStage, pre) {
  let notes = [],
    ai = false,
    skip = false;
  if (pre && pre.length) {
    const h = PITCH.harmonize(an.onsets, pre, {
      duration: buf.duration,
      bpm: an.bpm,
      phase: an.phase,
      key: an.key,
    });
    an.onsets.forEach((o, i) => {
      o[5] = h.pitches[i];
      o[6] = h.rap[i] ? 1 : 0;
    });
    return {
      chords: h.chords,
      key: h.key,
      ai: true,
      notes: pre,
    };
  }
  const sk = typeof $ === 'function' && $('lSkip');
  if (sk) {
    sk.classList.remove('hidden');
    sk.onclick = () => {
      skip = true;
      sk.textContent = 'Oke, pakai nada cepat…';
    };
  }
  try {
    onStage && onStage('ai');
    notes = await PITCH.transcribe(buf, (p) => {
      if (skip) throw new Error('dilewati');
      onProg && onProg(p);
    });
    ai = true;
  } catch (e) {
    console.warn('AI nada tidak jalan, pakai cadangan', e);
    onStage && onStage('fallback');
  }
  if (sk) {
    sk.classList.add('hidden');
    sk.textContent = 'Lewati AI (pakai nada cepat)';
  }
  const h = PITCH.harmonize(an.onsets, notes, {
    duration: buf.duration,
    bpm: an.bpm,
    phase: an.phase,
    key: an.key,
  });
  an.onsets.forEach((o, i) => {
    o[5] = h.pitches[i];
    o[6] = h.rap[i] ? 1 : 0;
  });
  if (window.__pitchDbg) window.__pitchDbg = h.raw;
  return {
    chords: h.chords,
    key: h.key,
    ai,
    notes: notes.length ? notes : null,
  };
}
