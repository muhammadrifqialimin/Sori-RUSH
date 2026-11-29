const INTRO_CSS = `
#intro{position:absolute;inset:0;z-index:60;overflow:hidden;background:radial-gradient(120% 70% at 50% 42%,#3a1660 0%,#1a0838 50%,#12052a 100%);transition:opacity .45s ease;touch-action:none}
#intro.out{opacity:0;pointer-events:none}
#introC{position:absolute;inset:0;width:100%;height:100%}
#intro .inBg{position:absolute;inset:0;background:radial-gradient(40% 25% at 50% 45%,rgba(255,80,180,.18),transparent 70%),radial-gradient(35% 22% at 50% 55%,rgba(60,240,255,.12),transparent 70%);animation:inBg 4s ease-in-out infinite alternate;will-change:opacity}
@keyframes inBg{from{opacity:.55}to{opacity:1}}
#intro .inLogo{position:absolute;left:0;right:0;top:calc(var(--top) + 6%);text-align:center;font-family:var(--body);font-size:56px;line-height:1;letter-spacing:1px;animation:inLogo 2.4s ease-in-out infinite;will-change:transform}
#intro .inLogo .k{background:linear-gradient(180deg,#fff 0%,#ffb0dc 45%,#ff3fa4 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(255,63,164,.7))}
#intro .inLogo .r{background:linear-gradient(180deg,#fff 0%,#a8fbff 45%,#18d8ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(24,216,255,.7))}
#intro .inLogo small{display:block;font-size:14px;letter-spacing:6px;color:#ffe9fb;opacity:.75;margin-top:8px}
@keyframes inLogo{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-4px) scale(1.03)}}
#intro .inSpin{position:absolute;left:50%;top:46%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:5px solid rgba(255,255,255,.12);border-top-color:#ff4fb0;border-right-color:#3fe9ff;animation:inSpin .8s linear infinite;will-change:transform}
#intro .inSpin.hide{display:none}
@keyframes inSpin{to{transform:rotate(360deg)}}
#intro .inFlash{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(60% 45% at 50% 47%,#fff 0%,#ffd1ef 30%,rgba(255,90,190,.65) 60%,rgba(40,10,80,.85) 100%)}
#intro .inFlash.on{animation:inFlash .55s ease-out forwards}
@keyframes inFlash{0%{opacity:1}100%{opacity:.88}}
#intro .inBusy{position:absolute;left:50%;top:46%;width:110px;height:110px;margin:-55px 0 0 -55px;display:none;pointer-events:none}
#intro .inFlash.on + .inBusy{display:block}
#intro .inBusy i{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;border-radius:50%;background:#fff;box-shadow:0 0 14px #ff5fc0,0 0 26px #3fe9ff;animation:inOrb 1.1s linear infinite;will-change:transform}
#intro .inBusy i:nth-child(2){animation-delay:-.275s;background:#ffd23f}#intro .inBusy i:nth-child(3){animation-delay:-.55s;background:#3dffa8}#intro .inBusy i:nth-child(4){animation-delay:-.825s;background:#3dc5ff}
@keyframes inOrb{from{transform:rotate(0deg) translateX(42px) scale(1)}50%{transform:rotate(180deg) translateX(42px) scale(.6)}to{transform:rotate(360deg) translateX(42px) scale(1)}}
#intro .inBottom{position:absolute;left:0;right:0;bottom:calc(var(--bot) + 5%);padding:0 9%;text-align:center}
#intro .inLanes{display:flex;justify-content:center;gap:10px;margin-bottom:12px}
#intro .inLanes i{width:46px;height:8px;border-radius:5px;opacity:.35;animation:inLane 2s ease-in-out infinite;will-change:opacity,transform}
#intro .inLanes i:nth-child(1){background:var(--l0);animation-delay:0s}#intro .inLanes i:nth-child(2){background:var(--l1);animation-delay:.25s}
#intro .inLanes i:nth-child(3){background:var(--l2);animation-delay:.5s}#intro .inLanes i:nth-child(4){background:var(--l3);animation-delay:.75s}
@keyframes inLane{0%,60%,100%{opacity:.3;transform:scaleY(1)}20%{opacity:1;transform:scaleY(1.8)}}
#intro .inBar{height:12px;border-radius:8px;background:rgba(255,255,255,.1);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
#intro .inBar b{display:block;height:100%;width:0;border-radius:8px;background:linear-gradient(90deg,var(--l0),var(--l1),var(--l2),var(--l3));box-shadow:0 0 12px rgba(255,120,220,.8);transition:width .25s ease}
#intro .inStep{margin-top:10px;font-family:var(--body);font-size:17px;color:#fff}
#intro .inStep span{color:var(--accent)}
#intro .inTip{margin-top:6px;font-family:var(--body);font-size:14px;color:var(--mut);min-height:36px;transition:opacity .3s}
#intro .inTap{margin-top:8px;font-family:var(--body);font-size:24px;color:#fff;text-shadow:0 0 12px #ff4fb0,0 0 22px #3fe9ff;animation:inTap 1.1s ease-in-out infinite}
#intro .inTap.hidden{display:none}
@keyframes inTap{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}`;
const INTRO_HTML = `<div class="inBg"></div><canvas id="introC"></canvas>
    <div class="inLogo"><span class="k">소리</span><span class="r">RUSH</span><small>RHYTHM · GAME</small></div>
    <div class="inSpin" id="inSpin"></div>
    <div class="inFlash" id="inFlash"></div><div class="inBusy"><i></i><i></i><i></i><i></i></div>
    <div class="inBottom"><div class="inLanes"><i></i><i></i><i></i><i></i></div>
      <div class="inBar"><b id="inFill"></b></div>
      <div class="inStep" id="inStep">Membuka panggung…</div>
      <div class="inTip" id="inTip"></div>
      <div class="inTap hidden" id="inTap">Ketuk untuk mulai</div></div>`;
(function () {
  const wrap = document.getElementById('wrap');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const raf1 = () => new Promise((r) => requestAnimationFrame(() => r()));
  const raf2 = () =>
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const elastic = (t) => {
    t = clamp01(t);
    return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * 2.0944) + 1;
  };
  const lerp = (a, b, k) => a + (b - a) * k;
  let css = document.getElementById('introCss'),
    el = document.getElementById('intro');
  if (!css) {
    css = document.createElement('style');
    css.id = 'introCss';
    css.textContent = INTRO_CSS;
    document.head.appendChild(css);
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'intro';
    el.innerHTML = INTRO_HTML;
    wrap.appendChild(el);
  }
  window.__introAlive = true;
  const $i = (id) => document.getElementById(id);
  let prog = 0;
  function setStep(txt, p) {
    $i('inStep').innerHTML = txt;
    if (p != null) setProg(p);
  }
  function setProg(p) {
    prog = Math.max(prog, p);
    $i('inFill').style.width = Math.round(prog * 100) + '%';
  }
  const TIPS = [
    'Tips: Isi energi ⚡ lalu tap OVERDRIVE — poin ×1.5 dan kebal MISS!',
    'Tips: Saat FEVER, semua poin dikali 2. Jaga combo kamu!',
    'Tips: Kamu bisa impor lagu sendiri, AI akan menyusun not sesuai nadanya.',
    'Tips: Not panjang? Tahan jari sampai ujungnya.',
    'Tips: Tema Legend punya dunia 3D. Kualitas grafis bisa diatur di Pengaturan.',
    'Tips: Mode "Nyaman di mata" bikin cahaya lebih lembut untuk main lama.',
  ];
  let tipI = Math.floor(Math.random() * TIPS.length);
  const showTip = () => {
    const t = $i('inTip');
    if (!t) return;
    t.style.opacity = 0;
    setTimeout(() => {
      t.textContent = TIPS[tipI++ % TIPS.length];
      t.style.opacity = 1;
    }, 300);
  };
  showTip();
  const tipTimer = setInterval(showTip, 3600);
  let iOut = null;
  const aOK = () => {
    try {
      return typeof ac !== 'undefined' && ac && ac.state === 'running';
    } catch (e) {
      return false;
    }
  };
  function out() {
    if (!iOut) {
      iOut = ac.createGain();
      iOut.gain.value = 0.5;
      iOut.connect(ac.destination);
    }
    return iOut;
  }
  function blip(type, f0, f1, dur, vol, delay) {
    if (!aOK()) return;
    const t = ac.currentTime + (delay || 0),
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out());
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function puff(dur, vol, hp) {
    if (!aOK() || typeof noiseBuf === 'undefined' || !noiseBuf) return;
    const t = ac.currentTime,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = 'highpass';
    f.frequency.value = hp || 1500;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out());
    s.start(t);
    s.stop(t + dur + 0.05);
  }
  const sndAppear = () => {
    blip('sine', 320, 760, 0.18, 0.18);
    blip('triangle', 760, 1200, 0.12, 0.08, 0.1);
  };
  const sndBeat = (acc) => blip('sine', acc ? 140 : 110, 50, 0.12, acc ? 0.16 : 0.09);
  const sndInflate = () => {
    blip('sine', 260, 1500, 2.3, 0.05);
    blip('triangle', 300, 1700, 2.3, 0.025);
  };
  const sndPop = (big) => {
    puff(0.25, big ? 0.5 : 0.35, 900);
    blip('sine', 900, 70, 0.3, big ? 0.35 : 0.25);
    [0, 4, 7, 12].forEach((s, i) =>
      blip(
        'triangle',
        880 * Math.pow(2, s / 12),
        880 * Math.pow(2, s / 12),
        0.25,
        0.05,
        0.06 + i * 0.05
      )
    );
  };
  const C = $i('introC');
  let R = null,
    scene,
    cam,
    ch = null,
    ok3d = false;
  const lowQ = () => {
    try {
      return profile.quality === 'low';
    } catch (e) {
      return false;
    }
  };
  function size() {
    if (!R) return;
    const w = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowQ() ? 1.25 : 1.75));
    R.setSize(w, h, false);
    cam.aspect = w / h;
    const vh = Math.max(7.4, 4.3 / cam.aspect);
    cam.position.set(0, 0.95 - 0.045 * vh, vh / 2 / Math.tan((cam.fov * Math.PI) / 360));
    cam.lookAt(0, 0.95 - 0.045 * vh, 0);
    cam.updateProjectionMatrix();
    cam.userData.base = null;
  }
  function faceTex(eyes, mouth, blushK) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');
    x.setTransform(512 / 1.8, 0, 0, 512 / 1.5, 256, 256);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    const ink = '#2a0f30';
    [-1, 1].forEach((s) => {
      x.fillStyle = `rgba(255,105,150,${0.5 * blushK})`;
      x.beginPath();
      x.ellipse(s * 0.5, 0.27, 0.12 * blushK, 0.06 * blushK, 0, 0, 6.283);
      x.fill();
      x.strokeStyle = `rgba(230,60,110,${0.6 * blushK})`;
      x.lineWidth = 0.012;
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.moveTo(s * 0.5 - 0.06 + i * 0.045, 0.3);
        x.lineTo(s * 0.5 - 0.035 + i * 0.045, 0.245);
        x.stroke();
      }
    });
    [-1, 1].forEach((s) => {
      const ex = s * 0.33,
        ey = 0.06;
      if (eyes === 'open') {
        const g = x.createLinearGradient(0, ey - 0.2, 0, ey + 0.2);
        g.addColorStop(0, '#2c0b45');
        g.addColorStop(0.45, '#8f2390');
        g.addColorStop(0.8, '#ff6cc8');
        g.addColorStop(1, '#8ff8ff');
        x.fillStyle = g;
        x.beginPath();
        x.ellipse(ex, ey, 0.15, 0.2, 0, 0, 6.283);
        x.fill();
        x.strokeStyle = ink;
        x.lineWidth = 0.02;
        x.stroke();
        x.fillStyle = '#16041f';
        x.beginPath();
        x.ellipse(ex, ey - 0.01, 0.07, 0.1, 0, 0, 6.283);
        x.fill();
        const rg = x.createRadialGradient(ex, ey + 0.13, 0, ex, ey + 0.13, 0.12);
        rg.addColorStop(0, 'rgba(160,255,255,0.85)');
        rg.addColorStop(1, 'rgba(160,255,255,0)');
        x.fillStyle = rg;
        x.beginPath();
        x.ellipse(ex, ey, 0.15, 0.2, 0, 0, 6.283);
        x.fill();
        x.fillStyle = '#fff';
        x.beginPath();
        x.ellipse(ex - s * 0.045, ey - 0.08, 0.05, 0.065, -0.3 * s, 0, 6.283);
        x.fill();
        x.beginPath();
        x.arc(ex + s * 0.05, ey + 0.085, 0.024, 0, 6.283);
        x.fill();
        x.beginPath();
        x.arc(ex - s * 0.075, ey + 0.03, 0.012, 0, 6.283);
        x.fill();
        x.strokeStyle = ink;
        x.lineWidth = 0.045;
        x.beginPath();
        x.moveTo(ex - s * 0.17, ey - 0.02);
        x.quadraticCurveTo(ex, ey - 0.29, ex + s * 0.17, ey - 0.06);
        x.stroke();
        x.lineWidth = 0.03;
        x.beginPath();
        x.moveTo(ex + s * 0.16, ey - 0.07);
        x.lineTo(ex + s * 0.23, ey - 0.12);
        x.stroke();
        x.lineWidth = 0.015;
        x.beginPath();
        x.moveTo(ex - s * 0.08, ey + 0.21);
        x.quadraticCurveTo(ex, ey + 0.23, ex + s * 0.09, ey + 0.2);
        x.stroke();
      } else if (eyes === 'happy') {
        x.strokeStyle = ink;
        x.lineWidth = 0.05;
        x.beginPath();
        x.moveTo(ex - 0.13, ey + 0.06);
        x.quadraticCurveTo(ex, ey - 0.14, ex + 0.13, ey + 0.06);
        x.stroke();
      } else if (eyes === 'closed') {
        x.strokeStyle = ink;
        x.lineWidth = 0.04;
        x.beginPath();
        x.moveTo(ex - 0.14, ey);
        x.quadraticCurveTo(ex, ey + 0.08, ex + 0.14, ey);
        x.stroke();
        x.lineWidth = 0.025;
        x.beginPath();
        x.moveTo(ex + s * 0.13, ey);
        x.lineTo(ex + s * 0.19, ey - 0.04);
        x.stroke();
      } else if (eyes === 'shock') {
        x.fillStyle = '#fff';
        x.beginPath();
        x.ellipse(ex, ey, 0.15, 0.19, 0, 0, 6.283);
        x.fill();
        x.strokeStyle = ink;
        x.lineWidth = 0.028;
        x.stroke();
        x.fillStyle = '#5a1470';
        x.beginPath();
        x.arc(ex, ey + 0.01, 0.055, 0, 6.283);
        x.fill();
        x.fillStyle = '#fff';
        x.beginPath();
        x.arc(ex - 0.018, ey - 0.012, 0.016, 0, 6.283);
        x.fill();
      } else if (eyes === 'xx') {
        x.strokeStyle = ink;
        x.lineWidth = 0.05;
        x.beginPath();
        x.moveTo(ex - s * 0.1, ey - 0.11);
        x.lineTo(ex + s * 0.08, ey);
        x.lineTo(ex - s * 0.1, ey + 0.11);
        x.stroke();
      }
      x.strokeStyle = ink;
      x.lineWidth = 0.02;
      x.beginPath();
      if (eyes === 'shock' || eyes === 'xx') {
        x.moveTo(ex - 0.1, ey - 0.33 - (s > 0 ? -0.03 : 0.03));
        x.lineTo(ex + 0.1, ey - 0.33 + (s > 0 ? -0.03 : 0.03));
      } else {
        x.moveTo(ex - 0.1, ey - 0.31);
        x.quadraticCurveTo(ex, ey - 0.36, ex + 0.1, ey - 0.31);
      }
      x.stroke();
    });
    x.strokeStyle = ink;
    x.fillStyle = '#7a1032';
    x.lineWidth = 0.022;
    if (mouth === 'w') {
      x.beginPath();
      x.moveTo(-0.08, 0.34);
      x.quadraticCurveTo(-0.04, 0.41, 0, 0.35);
      x.quadraticCurveTo(0.04, 0.41, 0.08, 0.34);
      x.stroke();
    } else if (mouth === 'open') {
      x.beginPath();
      x.moveTo(-0.09, 0.33);
      x.quadraticCurveTo(0, 0.48, 0.09, 0.33);
      x.closePath();
      x.fill();
      x.stroke();
      x.fillStyle = '#ff7aa0';
      x.beginPath();
      x.ellipse(0, 0.405, 0.045, 0.025, 0, 0, 6.283);
      x.fill();
    } else if (mouth === 'o') {
      x.beginPath();
      x.ellipse(0, 0.38, 0.04, 0.055, 0, 0, 6.283);
      x.fill();
      x.stroke();
    } else if (mouth === 'wavy') {
      x.beginPath();
      for (let i = 0; i <= 16; i++) {
        const u = -0.1 + i * 0.0125;
        x[i ? 'lineTo' : 'moveTo'](u, 0.37 + Math.sin(i * 1.6) * 0.018);
      }
      x.stroke();
    } else if (mouth === 'puff') {
      x.beginPath();
      x.moveTo(-0.035, 0.37);
      x.lineTo(0.035, 0.37);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 2;
    return t;
  }
  function noteTex() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.shadowColor = '#fff';
    x.shadowBlur = 14;
    x.fillStyle = '#fff';
    x.strokeStyle = '#fff';
    x.lineWidth = 9;
    x.lineCap = 'round';
    x.beginPath();
    x.ellipse(46, 90, 22, 16, -0.4, 0, 6.283);
    x.fill();
    x.beginPath();
    x.moveTo(64, 86);
    x.lineTo(64, 22);
    x.stroke();
    x.beginPath();
    x.moveTo(64, 24);
    x.quadraticCurveTo(92, 36, 96, 62);
    x.stroke();
    return new THREE.CanvasTexture(c);
  }
  function radTex(stops) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  function popTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d');
    x.font = 'bold 92px "Do Hyeon", system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 16;
    x.strokeStyle = '#3a0a4a';
    x.strokeText('POP!', 128, 66);
    const g = x.createLinearGradient(0, 20, 0, 110);
    g.addColorStop(0, '#fff7b0');
    g.addColorStop(1, '#ff4fb0');
    x.fillStyle = g;
    x.fillText('POP!', 128, 66);
    return new THREE.CanvasTexture(c);
  }
  function dropTex() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#9fe8ff';
    x.strokeStyle = '#2a4a8a';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(32, 6);
    x.quadraticCurveTo(54, 36, 46, 48);
    x.arc(32, 44, 15, 0.3, Math.PI - 0.3);
    x.quadraticCurveTo(10, 36, 32, 6);
    x.fill();
    x.stroke();
    x.fillStyle = '#fff';
    x.beginPath();
    x.ellipse(26, 40, 4, 7, -0.4, 0, 6.283);
    x.fill();
    return new THREE.CanvasTexture(c);
  }
  function buildMascot() {
    R = new THREE.WebGLRenderer({
      canvas: C,
      antialias: !lowQ(),
      alpha: true,
      powerPreference: 'high-performance',
    });
    R.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 0.62);
    key.position.set(-2, 4, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ff6ff, 0.32);
    rim.position.set(3, 2, -4);
    scene.add(rim);
    const grad = new THREE.DataTexture(
      new Uint8Array([115, 115, 115, 255, 196, 196, 196, 255, 255, 255, 255, 255]),
      3,
      1,
      THREE.RGBAFormat
    );
    grad.minFilter = grad.magFilter = THREE.NearestFilter;
    grad.generateMipmaps = false;
    grad.needsUpdate = true;
    const toonMats = [];
    const toon = (c, o) => {
      const m = new THREE.MeshToonMaterial(
        Object.assign(
          {
            color: c,
            gradientMap: grad,
          },
          o || {}
        )
      );
      toonMats.push(m);
      return m;
    };
    const olMat = new THREE.ShaderMaterial({
      uniforms: {
        w: {
          value: 0.032,
        },
        c: {
          value: new THREE.Color(0x2a0f30),
        },
      },
      side: THREE.BackSide,
      vertexShader:
        'uniform float w; void main(){ vec3 p = position + normal*w; gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0); }',
      fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }',
    });
    const mesh = (geo, mat, parent, outline) => {
      const m = new THREE.Mesh(geo, mat);
      if (outline !== false) m.add(new THREE.Mesh(geo, olMat));
      if (parent) parent.add(m);
      return m;
    };
    const M = {
      skin: toon(0xffe4d6),
      hair: toon(0xff6fb5),
      body: toon(0xfff3fa),
      trim: toon(0xff5fae),
      leg: toon(0x3b2a5e),
      shoe: toon(0xff5fae),
      dark: toon(0x31264b),
      gold: toon(0xffcf3a, {
        emissive: 0x332200,
      }),
      tail: toon(0xffffff, {
        vertexColors: true,
      }),
      glow: new THREE.MeshBasicMaterial({
        color: 0x3fe9ff,
      }),
      visor: new THREE.MeshBasicMaterial({
        color: 0x3fe9ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      helmet: new THREE.MeshBasicMaterial({
        color: 0xbfe6ff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    };
    const root = new THREE.Group();
    scene.add(root);
    const hips = new THREE.Group();
    root.add(hips);
    const prof = [
      [0, 0],
      [0.56, 0],
      [0.55, 0.07],
      [0.45, 0.33],
      [0.4, 0.55],
      [0.3, 0.7],
      [0.16, 0.78],
      [0, 0.8],
    ].map((p) => new THREE.Vector2(p[0], p[1]));
    const body = mesh(new THREE.LatheGeometry(prof, 28), M.body, hips);
    const hem = mesh(new THREE.TorusGeometry(0.55, 0.045, 6, 32), M.trim, body);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.035;
    const collar = mesh(new THREE.TorusGeometry(0.19, 0.05, 6, 24), M.trim, body);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.74;
    const emb = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.24),
      new THREE.MeshBasicMaterial({
        map: noteTex(),
        color: 0x3fe9ff,
        transparent: true,
        depthWrite: false,
      })
    );
    emb.position.set(0, 0.44, 0.432);
    emb.rotation.x = -0.2;
    body.add(emb);
    mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.22, 12), M.skin, hips).position.y = 0.82;
    const arm = (s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.36, 0.64, 0);
      hips.add(p);
      const g = new THREE.CapsuleGeometry(0.1, 0.3, 4, 10);
      g.translate(0, -0.25, 0);
      mesh(g, M.body, p);
      const cuff = mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 16), M.trim, p);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.44;
      mesh(new THREE.SphereGeometry(0.12, 14, 10), M.skin, p).position.y = -0.55;
      return p;
    };
    const leg = (s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.17, 0.06, 0);
      hips.add(p);
      const g = new THREE.CapsuleGeometry(0.11, 0.2, 4, 10);
      g.translate(0, -0.2, 0);
      mesh(g, M.leg, p);
      const sh = mesh(new THREE.SphereGeometry(0.15, 14, 10), M.shoe, p);
      sh.scale.set(1, 0.75, 1.35);
      sh.position.set(0, -0.43, 0.06);
      return p;
    };
    const armL = arm(-1),
      armR = arm(1),
      legL = leg(-1),
      legR = leg(1);
    const head = new THREE.Group();
    head.position.y = 1.5;
    hips.add(head);
    const skull = mesh(new THREE.SphereGeometry(1, 48, 32), M.skin, head);
    skull.scale.set(1, 0.94, 0.96);
    const faces = {
      normal: faceTex('open', 'w', 1),
      blink: faceTex('closed', 'w', 1),
      happy: faceTex('happy', 'open', 1),
      shock: faceTex('shock', 'o', 1),
      puff: faceTex('shock', 'puff', 1.35),
      panic: faceTex('xx', 'wavy', 1.2),
    };
    const faceMat = new THREE.MeshBasicMaterial({
      map: faces.normal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const face = new THREE.Mesh(
      new THREE.SphereGeometry(1.004, 36, 28, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.75, 1.5),
      faceMat
    );
    skull.add(face);
    const hairRoot = new THREE.Group();
    skull.add(hairRoot);
    mesh(new THREE.SphereGeometry(1.06, 40, 20, 0, Math.PI * 2, 0, 1.22), M.hair, hairRoot);
    const back = mesh(
      new THREE.SphereGeometry(1.07, 36, 22, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0.8, 1.72),
      M.hair,
      hairRoot
    );
    back.material.side = THREE.DoubleSide;
    const sph = (r, th, ph) =>
      new THREE.Vector3(
        -r * Math.cos(ph) * Math.sin(th),
        r * Math.cos(th),
        r * Math.sin(ph) * Math.sin(th)
      );
    const spike = (ph, th, len, rad) => {
      const g = new THREE.ConeGeometry(rad, len, 7);
      g.rotateX(Math.PI);
      g.translate(0, -len / 2, 0);
      g.scale(1, 1, 0.55);
      const n = sph(1, th, ph).normalize(),
        t = new THREE.Vector3(
          -Math.cos(ph) * Math.cos(th),
          -Math.sin(th),
          Math.sin(ph) * Math.cos(th)
        ).normalize();
      const a = len * 0.42,
        dir = t.clone().multiplyScalar(Math.cos(a)).addScaledVector(n, -Math.sin(a)).normalize();
      const yA = dir.clone().negate(),
        zA = n
          .clone()
          .sub(dir.clone().multiplyScalar(n.dot(dir)))
          .normalize(),
        xA = new THREE.Vector3().crossVectors(yA, zA);
      const m = mesh(g, M.hair, hairRoot);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
      m.position.copy(sph(1.02, th, ph));
      return m;
    };
    [
      [-3, 0.38],
      [-2, 0.44],
      [-1, 0.36],
      [0, 0.46],
      [1, 0.36],
      [2, 0.44],
      [3, 0.38],
    ].forEach(([k, l]) => spike(Math.PI / 2 + k * 0.21, 1.1, l, 0.17));
    spike(Math.PI / 2 - 1.08, 1.25, 0.95, 0.16);
    spike(Math.PI / 2 + 1.08, 1.25, 0.95, 0.16);
    const aho = mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 20, Math.PI * 1.35), M.hair, hairRoot);
    aho.position.set(0.06, 1.1, 0.05);
    aho.rotation.z = 0.5;
    const tailGeo = (bend) => {
      const pts = [];
      for (let i = 14; i >= 0; i--) {
        const s = i / 14;
        pts.push(
          new THREE.Vector2(
            Math.max(0.001, 0.3 * Math.pow(Math.sin(Math.PI * s), 0.8) + 0.12 * (1 - s)),
            -s * 1.55
          )
        );
      }
      const g = new THREE.LatheGeometry(pts, 16),
        p = g.attributes.position,
        col = [];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          s = -y / 1.55,
          a = bend * s * s;
        p.setXYZ(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z);
        const k = clamp01((s - 0.62) / 0.3);
        col.push(lerp(1, 0.25, k), lerp(0.44, 0.92, k), lerp(0.71, 1, k));
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    };
    const tails = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.88, 0.52, -0.38);
      hairRoot.add(p);
      mesh(tailGeo(s * 0.55), M.tail, p);
      const tie = mesh(new THREE.TorusGeometry(0.12, 0.05, 8, 16), M.glow, p, false);
      tie.rotation.x = Math.PI / 2;
      return p;
    });
    const band = mesh(new THREE.TorusGeometry(1.13, 0.07, 8, 36, Math.PI), M.dark, head);
    band.rotation.x = -0.12;
    [-1, 1].forEach((s) => {
      const cup = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 24), M.dark, head);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 1.1, 0, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 24), M.glow);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 1.21, 0, 0);
      head.add(ring);
    });
    const cos = {
      naga: new THREE.Group(),
      siber: new THREE.Group(),
      galaksi: new THREE.Group(),
    };
    Object.values(cos).forEach((g) => head.add(g));
    [-1, 1].forEach((s) => {
      const h = mesh(new THREE.ConeGeometry(0.1, 0.42, 10), M.gold, cos.naga);
      h.position.set(s * 0.44, 0.93, 0.12);
      h.rotation.set(-0.25, 0, -s * 0.45);
    });
    const vis = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 0.24, 32, 1, true, -1.05, 2.1),
      M.visor
    );
    vis.position.y = 0.5;
    vis.rotation.x = -0.18;
    cos.siber.add(vis);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(1.36, 32, 24), M.helmet);
    helm.position.y = 0.05;
    cos.galaksi.add(helm);
    const hr = mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 32), M.dark, cos.galaksi);
    hr.rotation.x = Math.PI / 2;
    hr.position.y = -0.98;
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6), M.dark, cos.galaksi).position.set(
      0.5,
      1.45,
      0
    );
    const ant = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffd23f,
      })
    );
    ant.position.set(0.5, 1.7, 0);
    cos.galaksi.add(ant);
    const COST = [
      {
        body: 0xfff3fa,
        trim: 0xff5fae,
        leg: 0x3b2a5e,
        shoe: 0xff5fae,
        glow: 0x3fe9ff,
        g: null,
      },
      {
        body: 0xd8261c,
        trim: 0xffcf3a,
        leg: 0x4a1208,
        shoe: 0xffcf3a,
        glow: 0xffcf3a,
        g: cos.naga,
      },
      {
        body: 0x1d1733,
        trim: 0x29f4ff,
        leg: 0x120d22,
        shoe: 0x29f4ff,
        glow: 0xff3fd0,
        g: cos.siber,
        neon: true,
      },
      {
        body: 0xeef3ff,
        trim: 0x5a8cff,
        leg: 0x8fa2c8,
        shoe: 0x5a8cff,
        glow: 0x8fe0ff,
        g: cos.galaksi,
      },
    ];
    function wear(i) {
      const c = COST[i % COST.length];
      M.body.color.setHex(c.body);
      M.trim.color.setHex(c.trim);
      M.leg.color.setHex(c.leg);
      M.shoe.color.setHex(c.shoe);
      M.glow.color.setHex(c.glow);
      M.trim.emissive.setHex(c.neon ? 0x0a6a70 : 0x000000);
      Object.values(cos).forEach((g) => (g.visible = g === c.g));
      toonMats.forEach((m) => {
        m.userData.e0 = m.emissive.clone();
      });
    }
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.7),
      new THREE.MeshBasicMaterial({
        map: radTex([
          [0, 'rgba(10,0,30,0.55)'],
          [1, 'rgba(10,0,30,0)'],
        ]),
        transparent: true,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.56;
    scene.add(shadow);
    const strG = new THREE.BufferGeometry();
    strG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(10 * 3), 3));
    const str = new THREE.Line(
      strG,
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.8,
      })
    );
    str.frustumCulled = false;
    scene.add(str);
    const drop = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dropTex(),
        transparent: true,
        depthWrite: false,
      })
    );
    drop.scale.set(0.32, 0.32, 1);
    scene.add(drop);
    const flash = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: radTex([
          [0, 'rgba(255,255,255,1)'],
          [0.35, 'rgba(255,190,235,0.8)'],
          [1, 'rgba(255,80,190,0)'],
        ]),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.05, 6, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const popS = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: popTex(),
        transparent: true,
        depthWrite: false,
      })
    );
    [flash, ring, popS].forEach((o) => {
      o.visible = false;
      o.renderOrder = 5;
      scene.add(o);
    });
    const CN = 150,
      NN = 36,
      dummy = new THREE.Object3D();
    const conf = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.1, 0.17),
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
      }),
      CN
    );
    const notes = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.36, 0.36),
      new THREE.MeshBasicMaterial({
        map: noteTex(),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      NN
    );
    [conf, notes].forEach((m) => {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m);
    });
    const PAL = [0xff4fb0, 0xffd23f, 0x3dffa8, 0x3dc5ff, 0xffffff, 0xb98cff],
      tmpC = new THREE.Color();
    const mk = (n) =>
      Array.from(
        {
          length: n,
        },
        () => ({
          on: false,
          p: new THREE.Vector3(),
          v: new THREE.Vector3(),
          r: new THREE.Euler(),
          rv: new THREE.Vector3(),
          life: 0,
          max: 1,
          conv: null,
        })
      );
    const cP = mk(CN),
      nP = mk(NN);
    for (let i = 0; i < CN; i++) {
      conf.setColorAt(i, tmpC.setHex(PAL[i % PAL.length]));
    }
    for (let i = 0; i < NN; i++) {
      notes.setColorAt(i, tmpC.setHex(PAL[i % 4]));
    }
    function spawnBurst(c, big) {
      const k = big ? 1.4 : 1;
      cP.forEach((q) => {
        q.on = true;
        q.conv = null;
        q.p
          .copy(c)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 1.2,
              (Math.random() - 0.5) * 1.4,
              (Math.random() - 0.5) * 0.6
            )
          );
        const a = Math.random() * 6.283,
          sp = (3 + Math.random() * 5) * k;
        q.v.set(Math.cos(a) * sp, Math.sin(a) * sp + 2.5, (Math.random() - 0.5) * 2);
        q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        q.rv.set(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        );
        q.life = 0;
        q.max = 1.6 + Math.random() * 0.8;
      });
      nP.forEach((q) => {
        q.on = true;
        q.conv = null;
        q.p.copy(c);
        const a = Math.random() * 6.283,
          sp = (2.5 + Math.random() * 3.5) * k;
        q.v.set(Math.cos(a) * sp, Math.sin(a) * sp + 3, 0);
        q.r.set(0, 0, (Math.random() - 0.5) * 0.8);
        q.rv.set(0, 0, (Math.random() - 0.5) * 5);
        q.life = 0;
        q.max = 1.8 + Math.random() * 0.6;
      });
    }
    function spawnConverge(c) {
      for (let i = 0; i < 60; i++) {
        const q = cP[i];
        q.on = true;
        const a = (i / 60) * 6.283,
          r = 2.4 + Math.random() * 0.8;
        q.conv = {
          from: new THREE.Vector3(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8, 0),
          to: c.clone(),
          spin: (Math.random() < 0.5 ? -1 : 1) * 1.5,
        };
        q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        q.rv.set(8, 8, 8);
        q.life = 0;
        q.max = 0.6;
      }
    }
    function updParts(dt) {
      const upd = (arr, im, sc) => {
        for (let i = 0; i < arr.length; i++) {
          const q = arr[i];
          if (!q.on) {
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
            continue;
          }
          q.life += dt;
          if (q.life >= q.max) {
            q.on = false;
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
            continue;
          }
          if (q.conv) {
            const k = ease(q.life / q.max),
              a = (1 - k) * q.conv.spin;
            const fx = q.conv.from.x - q.conv.to.x,
              fy = q.conv.from.y - q.conv.to.y;
            q.p.set(
              q.conv.to.x + (fx * Math.cos(a) - fy * Math.sin(a)) * (1 - k),
              q.conv.to.y + (fx * Math.sin(a) + fy * Math.cos(a)) * (1 - k),
              0
            );
          } else {
            q.v.y -= 6.5 * dt;
            q.v.multiplyScalar(Math.pow(0.35, dt));
            q.p.addScaledVector(q.v, dt);
          }
          q.r.x += q.rv.x * dt;
          q.r.y += q.rv.y * dt;
          q.r.z += q.rv.z * dt;
          const fade = Math.min(1, (q.max - q.life) * 3, q.conv ? 1 : q.life * 12);
          dummy.position.copy(q.p);
          dummy.rotation.copy(q.r);
          dummy.scale.setScalar(sc * fade);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
      };
      upd(cP, conf, 1);
      upd(nP, notes, 1);
    }
    ch = {
      root,
      hips,
      head,
      skull,
      body,
      armL,
      armR,
      legL,
      legR,
      tails,
      faceMat,
      faces,
      wear,
      shadow,
      str,
      strG,
      drop,
      flash,
      ring,
      popS,
      spawnBurst,
      spawnConverge,
      updParts,
      toonMats,
    };
    Object.values(cos).forEach((g) => (g.visible = true));
    [flash, ring, popS].forEach((o) => (o.visible = true));
    size();
    try {
      R.compile(scene, cam);
      Object.values(faces).forEach((t) => R.initTexture(t));
    } catch (e) {}
    [flash, ring, popS].forEach((o) => (o.visible = false));
    wear(0);
    ok3d = true;
  }
  const T_APPEAR = 0.7,
    T_INFL = 4.2,
    T_POP = 6.6,
    T_CONV = 8.0,
    CYC = 8.6;
  let clock = 0,
    cycT0 = 0,
    cyc = 0,
    popped = false,
    popAt = -9,
    popCount = 0,
    busy = false,
    dead = false,
    finishing = false,
    lastBeat = -1,
    blinkUntil = 0,
    nextBlink = 2,
    inflSnd = false;
  let heavyWanted = true,
    heavyDone = false,
    onPopOnce = null;
  const center = new THREE.Vector3();
  function setFace(n) {
    if (ch.faceMat.map !== ch.faces[n]) {
      ch.faceMat.map = ch.faces[n];
    }
  }
  function pop(big) {
    popped = true;
    popAt = clock;
    popCount++;
    ch.root.getWorldPosition(center);
    center.y += 1.1 * ch.root.scale.y;
    ch.root.visible = false;
    ch.str.visible = false;
    ch.drop.visible = false;
    ch.shadow.visible = false;
    ch.spawnBurst(center, big);
    [ch.flash, ch.ring, ch.popS].forEach((o) => {
      o.visible = true;
      o.position.copy(center);
    });
    ch.popS.position.y += 0.4;
    sndPop(big);
    if (onPopOnce) {
      const f = onPopOnce;
      onPopOnce = null;
      setTimeout(f, 30);
    }
  }
  function update(dt) {
    const t = clock - cycT0;
    const r = ch.root;
    const pt = clock - popAt;
    if (pt < 0.7) {
      const a = pt / 0.7;
      ch.flash.scale.setScalar(1.5 + 7 * ease(a));
      ch.flash.material.opacity = (1 - a) * (1 - a);
      ch.ring.scale.setScalar(0.6 + 4.5 * ease(a));
      ch.ring.material.opacity = 1 - a;
      ch.ring.lookAt(cam.position);
      const ps = elastic(Math.min(1, pt / 0.35)) * 1.5;
      ch.popS.scale.set(ps * 2, ps, 1);
      ch.popS.material.opacity = Math.min(1, (0.7 - pt) * 4);
    } else [ch.flash, ch.ring, ch.popS].forEach((o) => (o.visible = false));
    const base = cam.userData.base || (cam.userData.base = cam.position.clone());
    if (pt < 0.35) {
      cam.position.set(
        base.x + (Math.random() - 0.5) * 0.15 * (1 - pt / 0.35),
        base.y + (Math.random() - 0.5) * 0.15 * (1 - pt / 0.35),
        base.z
      );
    } else cam.position.copy(base);
    ch.updParts(dt);
    if (finishing) return;
    if (t >= CYC) {
      cycT0 = clock;
      cyc++;
      popped = false;
      inflSnd = false;
      ch.wear(cyc);
      r.visible = true;
      ch.shadow.visible = true;
      sndAppear();
      return;
    }
    if (popped) {
      if (t >= T_CONV && t - dt < T_CONV) {
        ch.spawnConverge(new THREE.Vector3(0, 1.1, 0));
      }
      return;
    }
    let y = 0,
      sx = 1,
      sy = 1,
      rz = 0,
      inf = 0,
      aL = 0.35,
      aR = -0.35,
      aLx = 0,
      aRx = 0,
      lL = 0,
      lR = 0,
      headTilt = 0,
      face = 'normal';
    const beat = 0.5,
      bt = t / beat,
      bounce = Math.abs(Math.sin(Math.PI * bt));
    if (t < T_APPEAR) {
      const s = elastic(t / T_APPEAR);
      sx = sy = Math.max(0.001, s);
      face = 'happy';
    } else if (t < T_INFL) {
      const b = Math.floor(bt);
      if (b !== lastBeat) {
        lastBeat = b;
        sndBeat(b % 4 === 0);
      }
      y = 0.2 * bounce;
      const sq = Math.pow(1 - bounce, 4) * 0.09;
      sy = 1 - sq;
      sx = 1 + sq * 0.6;
      rz = Math.sin(t * Math.PI) * 0.09;
      headTilt = -rz * 1.4;
      aL = 0.35 + 0.55 * Math.max(0, Math.sin(t * 2 * Math.PI));
      aR = -0.35 - 0.55 * Math.max(0, -Math.sin(t * 2 * Math.PI));
      lL = Math.sin(t * 2 * Math.PI) * 0.25;
      lR = -lL;
      if (t > 2.2 && t < 3.3) {
        const w = (t - 2.2) / 1.1;
        aR = -2.55 - Math.sin(t * 14) * 0.3;
        aRx = -0.2;
        face = 'happy';
        if (w > 0.9) aR = lerp(aR, -0.35, (w - 0.9) * 10);
      }
      if (clock > nextBlink) {
        blinkUntil = clock + 0.13;
        nextBlink = clock + 1.8 + Math.random() * 2.2;
      }
      if (clock < blinkUntil && face === 'normal') face = 'blink';
    } else {
      if (!inflSnd) {
        inflSnd = true;
        sndInflate();
      }
      const u = (t - T_INFL) / (T_POP - T_INFL);
      inf = clamp01(u * 0.85 + Math.max(0, Math.sin(u * Math.PI * 3)) * 0.08);
      face = u < 0.33 ? 'shock' : u < 0.7 ? 'puff' : 'panic';
      sx = sy = 1 + 0.2 * inf;
      y = 0.25 * Math.pow(inf, 1.4) + Math.sin(t * 3) * 0.05 * inf;
      rz = Math.sin(t * 18) * 0.06 * inf * inf + (u > 0.82 ? (Math.random() - 0.5) * 0.06 : 0);
      aL = 0.35 + 1.05 * inf;
      aR = -aL;
      lL = 0.1 * inf;
      lR = -0.1 * inf;
      if (t >= T_POP) {
        if (heavyWanted && !heavyDone && !onPopOnce) onPopOnce = heavy;
        pop(false);
        return;
      }
    }
    r.position.y = y;
    r.rotation.z = rz;
    r.scale.set(sx, sy, sx);
    ch.body.scale.set(1 + 1.1 * inf, 1 + 0.35 * inf, 1 + 1.1 * inf);
    ch.skull.scale.set(1 + 0.16 * inf, 0.94 * (1 + 0.12 * inf), 0.96 * (1 + 0.16 * inf));
    ch.head.rotation.z = headTilt;
    ch.head.position.y = 1.5 + 0.3 * inf;
    ch.armL.rotation.set(aLx, 0, -aL);
    ch.armR.rotation.set(aRx, 0, -aR);
    ch.legL.rotation.set(lL, 0, 0);
    ch.legR.rotation.set(lR, 0, 0);
    const sw = Math.sin(((t - 0.12) * 2 * Math.PI) / beat) * 0.14 * (t < T_INFL ? 1 : 0.3) + rz * 2;
    ch.tails[0].rotation.set(0.15, 0, sw - inf * 0.5);
    ch.tails[1].rotation.set(0.15, 0, sw + inf * 0.5);
    ch.toonMats.forEach((m) => {
      if (m.userData.e0) m.emissive.copy(m.userData.e0).addScalar(0.13 * inf);
    });
    setFace(face);
    const ss = 1 / (1 + y * 0.9);
    ch.shadow.scale.set(ss * (1 + inf * 0.6), ss * (1 + inf * 0.6), 1);
    ch.shadow.material.opacity = ss;
    ch.str.visible = inf > 0.12;
    if (ch.str.visible) {
      const p = ch.strG.attributes.position;
      for (let i = 0; i < 10; i++) {
        const s = i / 9;
        p.setXYZ(i, Math.sin(t * 4 + s * 3) * 0.12 * s, y - 0.5 * sy + 0.12 - s * (1.2 + y), 0.1);
      }
      p.needsUpdate = true;
    }
    ch.drop.visible = inf > 0.3;
    if (ch.drop.visible) {
      ch.drop.position.set(1.05 * sx, y + 2.1 * sy + Math.sin(t * 6) * 0.04, 0.6);
    }
  }
  let last = performance.now();
  function loop(now) {
    if (dead) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!busy) clock += dt;
    if (ok3d) {
      try {
        update(busy ? 0 : dt);
        R.render(scene, cam);
      } catch (e) {
        console.warn('intro', e);
        ok3d = false;
        C.style.display = 'none';
      }
    }
  }
  let sfxP = null;
  async function heavy() {
    if (heavyDone || busy) return;
    busy = true;
    $i('inFlash').classList.add('on');
    await raf2();
    let th = null;
    try {
      th = curTheme();
    } catch (e) {}
    try {
      if (th && th.three && typeof BG3D !== 'undefined') {
        setStep('Menyiapkan dunia <span>' + (th.name || '') + '</span>…', 0.3);
        await raf2();
        try {
          BG3D.setTheme(th);
        } catch (e) {}
        setStep('Menyiapkan cahaya & efek <span>FEVER</span>…', 0.5);
        const n0 = Math.max(1, BG3D.warmLeft ? BG3D.warmLeft() : 0);
        while (BG3D.warmLeft && BG3D.warmLeft() > 0) {
          const t0 = performance.now();
          while (BG3D.warmLeft() > 0 && performance.now() - t0 < 40) BG3D.warmStep();
          setProg(0.5 + 0.28 * (1 - BG3D.warmLeft() / n0));
          await raf1();
        }
      }
      if (th && th.three && typeof BG3D !== 'undefined' && BG3D.rehearse) {
        setStep(
          'Gladi bersih efek <span>FEVER</span>, <span>OVERDRIVE</span> & <span>COMBO</span>…',
          0.78
        );
        await raf1();
        try {
          BG3D.rehearse();
        } catch (e) {}
      }
      setStep('Menyiapkan tulisan <span>FEVER</span> & <span>OVERDRIVE</span>…', 0.82);
      await raf1();
      try {
        if (th && typeof prewarmBanners === 'function') {
          prewarmBanners(th);
          rehearse2D(th);
        }
      } catch (e) {}
      setStep('Merakit suara <span>FEVER</span> & <span>OVERDRIVE</span>…', 0.88);
      try {
        await Promise.race([sfxP || Promise.resolve(), sleep(2500)]);
      } catch (e) {}
    } catch (e) {
      console.warn(e);
    }
    setStep('Hampir siap…', 0.95);
    window.__booting = false;
    document.body.classList.remove('booting');
    await raf2();
    await raf2();
    await raf2();
    heavyDone = true;
    busy = false;
    $i('inFlash').classList.remove('on');
    setStep('Siap! ✨', 1);
    maybeReady();
  }
  function maybeReady() {
    if (heavyDone && popCount >= 1 && !finishing) {
      $i('inTap').classList.remove('hidden');
      $i('inTip').style.display = 'none';
    }
  }
  const readyTimer = setInterval(() => {
    if (!dead) maybeReady();
  }, 300);
  window.addEventListener('resize', () => {
    if (!dead) size();
  });
  function finish() {
    if (finishing) return;
    finishing = true;
    $i('inTap').classList.add('hidden');
    try {
      ensureAudio();
    } catch (e) {}
    if (ok3d && ch && ch.root.visible) {
      pop(true);
    }
    setTimeout(
      () => {
        el.classList.add('out');
        window.__booting = false;
        document.body.classList.remove('booting');
        try {
          if (ac && ac.state === 'running') startMenuMusic();
          else if (ac) ac.resume().then(() => startMenuMusic());
        } catch (e) {}
        setTimeout(cleanup, 500);
      },
      ok3d ? 650 : 150
    );
  }
  function cleanup() {
    dead = true;
    clearInterval(tipTimer);
    clearInterval(readyTimer);
    try {
      if (scene)
        scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            const m = o.material;
            for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
            m.dispose();
          }
        });
      if (ch) Object.values(ch.faces).forEach((t) => t.dispose());
      if (R) {
        R.dispose();
        try {
          R.forceContextLoss();
        } catch (e) {}
      }
    } catch (e) {}
    el.remove();
    css.remove();
  }
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      ensureAudio();
      if (ac.state !== 'running') ac.resume();
    } catch (err) {}
    if (heavyDone && popCount >= 1) finish();
  });
  (async function boot() {
    try {
      if (typeof stopMenuMusic === 'function') stopMenuMusic();
    } catch (e) {}
    setProg(0.04);
    await raf2();
    try {
      buildMascot();
    } catch (e) {
      console.warn('maskot 3D gagal', e);
      ok3d = false;
      C.style.display = 'none';
    }
    $i('inSpin').classList.add('hide');
    if (ok3d) {
      setFace('happy');
      sndAppear();
    }
    last = performance.now();
    requestAnimationFrame(loop);
    setStep('Membuka panggung…', 0.1);
    try {
      await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(1500)]);
    } catch (e) {}
    setStep('Memanaskan panggung…', 0.18);
    try {
      const th = curTheme();
      if (window.prewarmSfx) sfxP = prewarmSfx(th);
    } catch (e) {}
    if (!ok3d) {
      popCount = 1;
      await heavy();
    }
  })();
  setTimeout(() => {
    if (!heavyDone) {
      heavyDone = true;
      busy = false;
      popCount = Math.max(1, popCount);
      window.__booting = false;
      document.body.classList.remove('booting');
      $i('inFlash') && $i('inFlash').classList.remove('on');
      setStep('Siap!', 1);
      maybeReady();
    }
  }, 30000);
})();
