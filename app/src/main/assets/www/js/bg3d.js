const BG3D = (() => {
  let renderer = null,
    canvas = null,
    cur = null,
    themeId = null,
    ok = null,
    qual = null,
    hidden = false;
  let fadeList = [],
    warmList = [],
    vidUpd = null,
    vidKey = '',
    vidTex = null,
    shake = 0,
    fovKick = 0,
    cineT0 = -99,
    cineDur = 1;
  let edgeK = 0,
    bloom = null,
    bRect = null,
    bloomK = 0.6,
    rScale = 1,
    dtAvg = 1 / 60,
    slowT = 0,
    fastT = 0,
    calmUntil = 0;
  const _c4 = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function supported() {
    if (ok !== null) return ok;
    try {
      const c = document.createElement('canvas');
      ok = !!(window.THREE && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) {
      ok = false;
    }
    return ok;
  }
  const rawQ = () => profile.quality || 'high',
    quality = () => (rawQ() === 'ultra' ? 'high' : rawQ());
  let qualRaw = null;
  function ensureRenderer() {
    if (renderer && qual === quality()) return;
    if (bloom) {
      bloom.dispose();
      bloom = null;
    }
    if (renderer) {
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch (e) {}
      const old = $('c3d'),
        fresh = old.cloneNode(false);
      old.replaceWith(fresh);
    }
    canvas = $('c3d');
    qual = quality();
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    window.BG3D_R = renderer;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);
  }
  function resize() {
    if (!renderer) return;
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(
      (qual === 'high'
        ? rawQ() === 'ultra'
          ? dpr >= 2.5
            ? 1.3
            : Math.min(dpr, 1.6)
          : dpr >= 2.5
            ? 1.25
            : Math.min(dpr, 1.5)
        : 0.7) * rScale
    );
    renderer.setSize(W, H, false);
    if (bloom) bloom.resize();
    if (cur) {
      cur.camera.aspect = W / H;
      cur.camera.updateProjectionMatrix();
    }
  }
  function disposeAll(obj) {
    obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
          m.dispose();
        });
      }
    });
  }
  let keep = null;
  function dropKeep() {
    if (keep) {
      try {
        disposeAll(keep.cur.scene);
      } catch (e) {}
      keep = null;
    }
  }
  function stop(park) {
    if (cur) {
      if (park && themeId) {
        dropKeep();
        keep = {
          id: themeId,
          cur,
          qual,
        };
      } else disposeAll(cur.scene);
      cur = null;
    }
    if (vidTex) {
      vidTex.dispose();
      vidTex = null;
    }
    vidKey = '';
    themeId = null;
    if (canvas) canvas.style.display = 'none';
  }
  function setTheme(th) {
    if (!th.three || quality() === 'low' || !supported()) {
      if (cur) stop();
      return false;
    }
    if (themeId === th.id && cur && qual === quality() && qualRaw === rawQ()) return true;
    const q0 = quality(),
      rawChanged = qualRaw !== rawQ();
    stop(!rawChanged);
    if (rawChanged) {
      if (keep) {
        try {
          disposeAll(keep.cur.scene);
        } catch (e) {}
        keep = null;
      }
      if (bloom) {
        bloom.dispose();
        bloom = null;
      }
    }
    window.__ultra3d = rawQ() === 'ultra';
    qualRaw = rawQ();
    try {
      ensureRenderer();
      if (keep && keep.id === th.id && keep.qual === q0 && qual === q0) {
        cur = keep.cur;
        keep = null;
      } else {
        if (keep && keep.qual !== qual) dropKeep();
        cur = SCENES[th.three](th, q0);
      }
      themeId = th.id;
      canvas.style.display = hidden ? 'none' : 'block';
      rScale = 1;
      resize();
      warmList = [];
      cur.scene.traverse((o) => {
        if (!o.visible) warmList.push(o);
      });
      fadeList = [];
      cur.scene.traverse((o) => {
        const m = o.material;
        if (
          m &&
          !Array.isArray(m) &&
          m.transparent &&
          (o.isMesh || o.isPoints || o.isSprite || o.isLine)
        )
          fadeList.push(o);
      });
      (cur.scene.userData.preTex || []).forEach((t) => warmList.push(t));
      const seen = new Set(),
        addT = (t) => {
          if (
            t &&
            t.isTexture &&
            !seen.has(t) &&
            !t.isVideoTexture &&
            !t.isRenderTargetTexture &&
            t.image
          ) {
            seen.add(t);
            warmList.push(t);
          }
        };
      cur.scene.traverse((o) => {
        if (!o.material) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          for (const k in m) addT(m[k]);
          if (m.uniforms) for (const k in m.uniforms) addT(m.uniforms[k] && m.uniforms[k].value);
        });
      });
      return true;
    } catch (e) {
      console.warn('3D gagal, pakai 2D', e);
      ok = false;
      stop();
      dropKeep();
      return false;
    }
  }
  function setVideo(el, full) {
    if (!cur) return;
    const key = el ? (full ? 'full' : 'board') + ':' + el.src : '';
    if (key === vidKey) return;
    vidKey = key;
    if (vidTex) {
      vidTex.dispose();
      vidTex = null;
    }
    vidUpd = null;
    if (el && !full) {
      const vc = document.createElement('canvas'),
        vx = vc.getContext('2d');
      vc.width = 16;
      vc.height = 9;
      vidTex = new THREE.CanvasTexture(vc);
      vidTex.encoding = THREE.sRGBEncoding;
      vidTex.generateMipmaps = false;
      vidTex.minFilter = THREE.LinearFilter;
      let lastT = -1,
        lastN = 0,
        lastU = 0;
      vidUpd = () => {
        if (el.readyState < 2 || !el.videoWidth) return;
        const ct = el.currentTime,
          pn = performance.now();
        if ((ct === lastT && lastN > 1) || pn - lastU < 30) return;
        lastT = ct;
        lastN++;
        lastU = pn;
        const cap = Math.min(
            960,
            Math.max(400, Math.round(W * Math.min(window.devicePixelRatio || 1, 2) * 0.75))
          ),
          s = Math.min(1, cap / el.videoWidth),
          w = Math.max(2, Math.round(el.videoWidth * s)),
          h = Math.max(2, Math.round(el.videoHeight * s));
        if (vc.width !== w || vc.height !== h) {
          vc.width = w;
          vc.height = h;
          vidTex.dispose();
        }
        try {
          vx.drawImage(el, 0, 0, w, h);
          vidTex.needsUpdate = true;
        } catch (e) {}
      };
    }
    const asp = el && el.videoWidth ? el.videoWidth / el.videoHeight : 16 / 9;
    cur.board && cur.board.setVideo(vidTex, asp);
    setFull(cur, !!(el && full));
  }
  function setFull(sc, on) {
    if (sc.full === on) return;
    sc.full = on;
    sc.env.forEach((o) => (o.visible = !on));
    if (on) {
      sc._bg = sc.scene.background;
      sc._fog = sc.scene.fog;
      sc.scene.background = null;
      sc.scene.fog = null;
    } else if (sc._bg !== undefined) {
      sc.scene.background = sc._bg;
      sc.scene.fog = sc._fog;
    }
  }
  function rehearse() {
    if (!cur || !renderer) return;
    const shown = [],
      unc = [];
    cur.scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        shown.push(o);
      }
      if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) {
        o.frustumCulled = false;
        unc.push(o);
      }
    });
    const lm = cur.camera.layers.mask;
    cur.camera.layers.enableAll();
    try {
      const drawR = () => {
        if (qual === 'high' && !cur.full) {
          if (!bloom) bloom = makeBloom(renderer, rawQ() === 'ultra');
          bloom.render(cur.scene, cur.camera, 0.7, comfort() ? soften(cur.grade) : cur.grade);
        } else renderer.render(cur.scene, cur.camera);
      };
      drawR();
      if (cur.cineTarget) {
        const cam = cur.camera,
          p0 = cam.position.clone(),
          q0 = cam.quaternion.clone();
        for (const ck of [0.2, 0.5, 0.8]) {
          try {
            const tg = cur.cineTarget(ck);
            cam.position.copy(tg.pos);
            cam.lookAt(tg.look);
            cam.updateMatrixWorld();
            drawR();
          } catch (e) {}
        }
        try {
          const undo = nearWhale(cam);
          if (undo) {
            drawR();
            undo();
          }
        } catch (e) {}
        cam.position.copy(p0);
        cam.quaternion.copy(q0);
        cam.updateMatrixWorld();
      }
      if (cur.trigger && cur.update && cur.cineTarget) {
        const cam = cur.camera,
          DT = 1 / 30,
          LEN = cur.cineLen || 2.5,
          NF = Math.round((cur.rehLen || LEN + 1.2) / DT),
          _p = new THREE.Vector3();
        const realNow = performance.now,
          simOn = !!cur.simClock;
        let simT = realNow.call(performance) - 30000;
        if (simOn) performance.now = () => simT;
        try {
          cur.trigger('fever', {});
          for (let i = 0; i < NF; i++) {
            simT += DT * 1000;
            cur.update({
              dt: DT,
              pulse: 0.4,
              menu: false,
              inGame: true,
              intro: 0,
              fever: true,
              od: false,
              combo: 60,
              eq: null,
              full: false,
              hasVideo: false,
            });
            if (i % 3 === 0) {
              _p.copy(cam.position);
              const ck = (i * DT) / LEN;
              if (ck < 1) {
                const tg = cur.cineTarget(ck);
                cam.position.copy(tg.pos);
                cam.lookAt(tg.look);
              }
              cam.updateMatrixWorld();
              drawR();
              cam.position.copy(_p);
            }
          }
          if (cur.rehMile) {
            cur.trigger('milestone', {
              combo: cur.rehMile,
            });
            for (let i = 0; i < 75; i++) {
              simT += DT * 1000;
              cur.update({
                dt: DT,
                pulse: 0.4,
                menu: false,
                inGame: true,
                intro: 0,
                fever: false,
                od: false,
                combo: cur.rehMile,
                eq: null,
                full: false,
                hasVideo: false,
              });
              if (i % 3 === 0) {
                cam.updateMatrixWorld();
                drawR();
              }
            }
          }
          for (let i = 0; i < 90; i++) {
            simT += DT * 1000;
            cur.update({
              dt: DT,
              pulse: 0.3,
              menu: false,
              inGame: true,
              intro: 0,
              fever: false,
              od: false,
              combo: 0,
              eq: null,
              full: false,
              hasVideo: false,
            });
          }
        } catch (e) {
        } finally {
          if (simOn) performance.now = realNow;
        }
        fovKick = 0;
        shake = 0;
      }
      const gl = renderer.getContext();
      const px = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    } catch (e) {}
    shown.forEach((o) => (o.visible = false));
    unc.forEach((o) => (o.frustumCulled = true));
    cur.camera.layers.mask = lm;
    cur._reh = true;
  }
  const hasU = (o, k) => {
    let f = false;
    o.traverse((c) => {
      const m = c.material;
      if (!f && m && m.uniforms && m.uniforms[k]) f = true;
    });
    return f;
  };
  function partName(o) {
    if (o.isLight || o.isCamera) return null;
    return (o.userData && o.userData.part) || 'Lainnya';
  }
  function autoParts(scene) {
    const P = {};
    scene.children.forEach((o) => {
      const n = partName(o);
      if (!n) return;
      (P[n] = P[n] || []).push(o);
    });
    return P;
  }
  const _bd = new THREE.Vector3();
  function nearWhale(cam) {
    const g = cur.scene.children.find(
      (o) =>
        !o.isMesh &&
        (o.userData.part === 'Naga emas' ||
          o.userData.part === 'Phoenix Kosmik' ||
          hasU(o, 'shrink'))
    );
    if (!g) return null;
    const p0 = g.position.clone(),
      q0 = g.quaternion.clone(),
      v0 = g.visible;
    cam.getWorldDirection(_bd);
    g.visible = true;
    if (hasU(g, 'shrink')) {
      g.position.copy(cam.position).addScaledVector(_bd, 20);
      g.lookAt(cam.position.x + 40, cam.position.y, cam.position.z);
    } else {
      g.updateMatrixWorld(true);
      const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
      g.position.add(cam.position.clone().addScaledVector(_bd, 14).sub(c));
    }
    g.updateMatrixWorld(true);
    return () => {
      g.position.copy(p0);
      g.quaternion.copy(q0);
      g.visible = v0;
      g.updateMatrixWorld(true);
    };
  }
  function syncGpu() {
    if (!renderer) return;
    try {
      const gl = renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, _px1);
    } catch (e) {}
  }
  const _px1 = new Uint8Array(4);
  function bench() {
    if (!cur || !renderer) return null;
    const gl = renderer.getContext(),
      px = new Uint8Array(4),
      sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const cam = cur.camera,
      useBloom = qual === 'high' && !cur.full;
    const draw = (b) => {
      if (b && useBloom) {
        if (!bloom) bloom = makeBloom(renderer, rawQ() === 'ultra');
        bloom.render(cur.scene, cam, 0.6 * (cur.bloomMul || 1), cur.grade);
      } else renderer.render(cur.scene, cam);
    };
    const time = (b = true, n = 7) => {
      draw(b);
      sync();
      const s = [];
      for (let i = 0; i < n; i++) {
        const t0 = performance.now();
        draw(b);
        sync();
        s.push(performance.now() - t0);
      }
      s.sort((a, c) => a - c);
      return (s[0] + s[1] + s[2]) / 3;
    };
    const med = (a) => {
      a.sort((x, y) => x - y);
      return a[a.length >> 1];
    };
    const ab = (off, on, rounds) => {
      const d = [];
      for (let r = 0; r < rounds; r++) {
        const tb = time();
        off();
        const t = time();
        on();
        d.push(tb - t);
      }
      return med(d);
    };
    const res = {},
      put = (name, k, v) => {
        (res[name] = res[name] || [null, null])[k] = v;
      };
    const parts = Object.entries(cur.parts || autoParts(cur.scene));
    const runParts = (k, rounds) => {
      if (useBloom) {
        const d = [];
        for (let r = 0; r < rounds; r++) d.push(time() - time(false));
        put('Efek cahaya (bloom + warna)', k, med(d));
      }
      const bg = cur.scene.background;
      if (bg)
        put(
          'Langit',
          k,
          ab(
            () => (cur.scene.background = null),
            () => (cur.scene.background = bg),
            rounds
          )
        );
      for (const [name, list] of parts) {
        const objs = (list || []).filter(Boolean),
          vis = objs.map((o) => o.visible);
        put(
          name,
          k,
          ab(
            () => objs.forEach((o) => (o.visible = false)),
            () => objs.forEach((o, i) => (o.visible = vis[i])),
            rounds
          )
        );
      }
    };
    let base = 0,
      fever = null,
      near = null,
      baseEnd = 0;
    try {
      base = time(true, 9);
      runParts(0, 5);
      if (cur.cineTarget) {
        const p0 = cam.position.clone(),
          q0 = cam.quaternion.clone();
        let worst = -1,
          wk = 0.5;
        for (const ck of [0.15, 0.35, 0.5, 0.7]) {
          const tg = cur.cineTarget(ck);
          cam.position.copy(tg.pos);
          cam.lookAt(tg.look);
          cam.updateMatrixWorld();
          const v = time();
          if (v > worst) {
            worst = v;
            wk = ck;
          }
        }
        const tg = cur.cineTarget(wk);
        cam.position.copy(tg.pos);
        cam.lookAt(tg.look);
        cam.updateMatrixWorld();
        fever = time(true, 9);
        runParts(1, 3);
        cam.position.copy(p0);
        cam.quaternion.copy(q0);
        cam.updateMatrixWorld();
      }
      {
        const undo = nearWhale(cam);
        if (undo) {
          const tn = time();
          undo();
          near = tn - time();
        }
      }
      baseEnd = time(true, 9);
    } catch (e) {
      res['error: ' + e.message] = [0, null];
    }
    const unstable = base > 0 && Math.abs(baseEnd - base) / base > 0.2;
    return {
      base,
      baseEnd,
      unstable,
      fever,
      near,
      parts: res,
      w: renderer.domElement.width,
      h: renderer.domElement.height,
      bloom: useBloom,
    };
  }
  function warmStep() {
    if (!cur || !warmList.length) return;
    const o = warmList.shift();
    if (o.isTexture) {
      try {
        renderer.initTexture(o);
      } catch (e) {}
      return;
    }
    if (!o.visible) {
      o.visible = true;
      try {
        renderer.compile(cur.scene, cur.camera);
      } catch (e) {}
      o.visible = false;
    }
  }
  function setHidden(h) {
    hidden = h;
    if (canvas && cur) canvas.style.display = h ? 'none' : 'block';
  }
  const _d = new THREE.Vector3(),
    _l = new THREE.Vector3();
  function frame(info) {
    if (!cur || hidden) return;
    const dt = info.dt;
    if (vidUpd) vidUpd();
    warmStep();
    dtAvg += (Math.min(0.1, dt) - dtAvg) * 0.05;
    if (window.__fixedRes) dtAvg = 1 / 50;
    if (performance.now() / 1000 < calmUntil) {
      slowT = 0;
      fastT = 0;
    } else if (dtAvg > 1 / 40) {
      slowT += dt;
      fastT = 0;
      if (slowT > 1.5 && rScale > 0.72) {
        rScale = Math.max(0.72, rScale - 0.1);
        slowT = 0;
        resize();
      }
    } else if (dtAvg < 1 / 56) {
      fastT += dt;
      slowT = 0;
      if (fastT > 4 && rScale < 1) {
        rScale = Math.min(1, rScale + 0.07);
        fastT = 0;
        resize();
      }
    } else {
      slowT = 0;
      fastT = 0;
    }
    info.full = !!cur.full;
    info.hasVideo = !!(cur.board && cur.board.hasVideo() && !cur.full);
    cur.update(info);
    if (info.hasVideo && info.inGame) {
      cur.camera.updateMatrixWorld();
      const sc2 = cur.board.screen;
      sc2.updateMatrixWorld();
      let t2 = 1e9,
        b2 = -1e9;
      [
        [-0.5, 0.5],
        [0.5, 0.5],
        [-0.5, -0.5],
        [0.5, -0.5],
      ].forEach(([x2, y2], k) => {
        _c4[k].set(x2, y2, 0).applyMatrix4(sc2.matrixWorld).project(cur.camera);
        const py2 = ((1 - _c4[k].y) / 2) * H;
        t2 = Math.min(t2, py2);
        b2 = Math.max(b2, py2);
      });
      bRect = bRect
        ? {
            top: bRect.top + (t2 - bRect.top) * Math.min(1, dt * 3),
            bottom: bRect.bottom + (b2 - bRect.bottom) * Math.min(1, dt * 3),
          }
        : {
            top: t2,
            bottom: b2,
          };
    } else bRect = null;
    const cam = cur.camera,
      px = cam.position.x,
      py = cam.position.y,
      pz = cam.position.z;
    const ck = (performance.now() / 1000 - cineT0) / cineDur;
    if (ck >= 0 && ck < 1 && cur.cineTarget) {
      const tg = cur.cineTarget(ck),
        w = tg.w != null ? tg.w : 0.5 - 0.5 * Math.cos(Math.PI * 2 * ck);
      cam.getWorldDirection(_d);
      _l.copy(cam.position).addScaledVector(_d, 100);
      cam.position.lerp(tg.pos, w);
      _l.lerp(tg.look, w);
      cam.lookAt(_l);
    }
    const ik = info.intro || 0;
    if (ik > 0) {
      const e = ik * ik * (3 - 2 * ik),
        iv = cur.intro || {
          x: 30,
          y: 18,
          z: 30,
          yaw: 0.6,
        };
      cam.position.x += iv.x * e;
      cam.position.y += iv.y * e;
      cam.position.z += iv.z * e;
      cam.rotateY(iv.yaw * e);
    }
    shake = Math.max(0, shake - dt * (comfort() ? 3 : 1.6));
    if (shake > 0) {
      cam.position.x += (Math.random() - 0.5) * shake;
      cam.position.y += (Math.random() - 0.5) * shake * 0.7;
    }
    fovKick += (0 - fovKick) * Math.min(1, dt * 1.5);
    const fov = 60 + fovKick;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    edgeK += ((info.od ? 1 : 0) - edgeK) * Math.min(1, dt * 5);
    for (let i = 0; i < fadeList.length; i++) {
      const o = fadeList[i],
        m = o.material,
        op = m.uniforms && m.uniforms.opacity ? m.uniforms.opacity.value : m.opacity;
      o.layers.mask = op > 0.003 ? 1 : 2;
    }
    if (qual === 'high' && !cur.full) {
      if (!bloom) bloom = makeBloom(renderer, rawQ() === 'ultra');
      bloom.edge = edgeK;
      bloom.lite = performance.now() / 1000 - cineT0 < cineDur;
      bloom.thin = !!cur.bloomThin;
      bloom.ultraTone = ULTRA_TONE[themeId] || ULTRA_TONE._;
      {
        const ec = odEdgeCols(themeId);
        bloom.eA = ec[0];
        bloom.eB = ec[1];
        bloom.lens = themeId === 'galaksi' ? edgeK : 0;
      }
      bloomK += ((info.fever ? 0.8 : 0.6) - bloomK) * Math.min(1, dt * 1.5);
      bloom.render(
        cur.scene,
        cam,
        bloomK * (cur.bloomMul || 1) * (comfort() ? 0.8 : 1),
        comfort() ? soften(cur.grade) : cur.grade
      );
    } else renderer.render(cur.scene, cam);
    cam.position.set(px, py, pz);
  }
  const comfort = () => profile.comfort !== false;
  const soften = (g) => {
    if (!g)
      return {
        tint: [0.93, 0.93, 0.93],
        sat: 0.95,
      };
    return Object.assign({}, g, {
      tint: (g.tint || [1, 1, 1]).map((v) => v * 0.93),
      sat: (g.sat || 1) * 0.95,
      ca: (g.ca || 0) * 0.45,
      flash: (g.flash || [0, 0, 0]).map((v) => v * 0.4),
      vig: Math.min(0.55, (g.vig || 0.3) + 0.05),
    });
  };
  function trigger(kind, data) {
    if (kind === 'fever') shake = Math.max(shake, comfort() ? 0.5 : 1.1);
    if (kind === 'od') shake = Math.max(shake, comfort() ? 0.6 : 1.5);
    if (kind === 'milestone') shake = Math.max(shake, 0.9);
    if (cur && cur.trigger) cur.trigger(kind, data);
  }
  window.addEventListener('resize', () => resize());
  return {
    setTheme,
    stop,
    frame,
    trigger,
    setHidden,
    setVideo,
    kick: (v) => {
      fovKick += v;
    },
    cine: (d) => {
      cineT0 = performance.now() / 1000;
      cineDur = d;
    },
    cineLen: () => (cur && cur.cineLen) || 1.6,
    boardRect: () => bRect,
    rScale: () => rScale,
    calm: (s) => {
      calmUntil = performance.now() / 1000 + (s || 4);
      slowT = 0;
      fastT = 0;
      dtAvg = 1 / 60;
    },
    active: () => !!cur && !hidden,
    bloomOn: () => !!cur && !hidden && qual === 'high' && !cur.full,
    ready: (id) => !!cur && themeId === id && qual === quality() && qualRaw === rawQ(),
    warmLeft: () => warmList.length,
    warmStep,
    rehearse,
    bench,
    syncGpu,
    rehearsed: () => !cur || !!cur._reh,
    isFull: () => !!(cur && cur.full),
    supported,
    _cur: () => cur,
  };
})();
const OD_COLS3 = {};
function odEdgeCols(id) {
  if (OD_COLS3[id]) return OD_COLS3[id];
  const th = (typeof THEMES !== 'undefined' && THEMES.find((t) => t.id === id)) || {},
    e = odEdgePair(th);
  const v = (s) => {
    const p = s.split(',').map(Number);
    return new THREE.Vector3(p[0] / 255, p[1] / 255, p[2] / 255);
  };
  return (OD_COLS3[id] = [v(e[0]), v(e[1])]);
}
const ULTRA_TONE = {
  naga: [
    [0.0, 0.02, 0.05],
    [0.07, 0.035, 0.0],
  ],
  siber: [
    [0.045, 0.0, 0.075],
    [0.0, 0.055, 0.055],
  ],
  galaksi: [
    [0.02, 0.0, 0.085],
    [0.05, 0.03, 0.065],
  ],
  _: [
    [0.01, 0.01, 0.04],
    [0.04, 0.03, 0.01],
  ],
};
function makeBloom(renderer, ultra) {
  const sz = new THREE.Vector2();
  renderer.getDrawingBufferSize(sz);
  const mk = (w, h) =>
    new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
      type: THREE.HalfFloatType,
    });
  let rtScene = mk(sz.x, sz.y),
    rtA = mk(sz.x >> 2, sz.y >> 2),
    rtB = mk(sz.x >> 2, sz.y >> 2),
    rtC = mk(sz.x >> 3, sz.y >> 3),
    rtD = mk(sz.x >> 3, sz.y >> 3);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quadScene.add(quad);
  const vs =
    'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const M = (u, fs, extra) =>
    new THREE.ShaderMaterial(
      Object.assign(
        {
          uniforms: u,
          vertexShader: vs,
          fragmentShader: fs,
          depthTest: false,
          depthWrite: false,
        },
        extra || {}
      )
    );
  const bright = M(
    {
      tex: {
        value: null,
      },
      th: {
        value: 0.72,
      },
    },
    'uniform sampler2D tex; uniform float th; varying vec2 vUv; void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + 0.55, l), 1.0); }'
  );
  const blur = M(
    {
      tex: {
        value: null,
      },
      dir: {
        value: new THREE.Vector2(),
      },
    },
    'uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tex, vUv).rgb*0.227; c += texture2D(tex, vUv + dir*1.385).rgb*0.316; c += texture2D(tex, vUv - dir*1.385).rgb*0.316; c += texture2D(tex, vUv + dir*3.231).rgb*0.07; c += texture2D(tex, vUv - dir*3.231).rgb*0.07; gl_FragColor = vec4(c, 1.0); }'
  );
  const copy = M(
    {
      tex: {
        value: null,
      },
    },
    'uniform sampler2D tex; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, 1.0); }'
  );
  const comp = M(
    {
      px: {
        value: new THREE.Vector2(1 / Math.max(1, sz.x), 1 / Math.max(1, sz.y)),
      },
      sh: {
        value: new THREE.Vector3(),
      },
      hi: {
        value: new THREE.Vector3(),
      },
      edge: {
        value: 0,
      },
      lens: {
        value: 0,
      },
      eA: {
        value: new THREE.Vector3(0.31, 0.78, 1),
      },
      eB: {
        value: new THREE.Vector3(0.31, 0.78, 1),
      },
      base: {
        value: null,
      },
      g1: {
        value: null,
      },
      g2: {
        value: null,
      },
      k: {
        value: 1,
      },
      tint: {
        value: new THREE.Vector3(1, 1, 1),
      },
      sat: {
        value: 1,
      },
      con: {
        value: 1,
      },
      vig: {
        value: 0.3,
      },
      ca: {
        value: 0,
      },
      flash: {
        value: new THREE.Vector3(),
      },
      lift: {
        value: new THREE.Vector3(),
      },
      time: {
        value: 0,
      },
      grain: {
        value: 0.025,
      },
    },
    `uniform sampler2D base, g1, g2; uniform float k, sat, con, vig, ca, time, grain, edge, lens; uniform vec3 tint, flash, lift, eA, eB, sh, hi; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec2 d = (vUv - 0.5); float r2 = dot(d, d);
      vec2 uvL = vUv; if (lens > 0.001) uvL = 0.5 + d*(1.0 - lens*0.07*smoothstep(0.1, 0.55, r2*1.6));
      vec3 b = texture2D(base, uvL).rgb;
      if (ca > 0.001){ b.r = texture2D(base, uvL + d*ca*0.012).r; b.b = texture2D(base, uvL - d*ca*0.012).b; }
      #ifdef ULTRA
      {
        vec3 nN = texture2D(base, uvL + vec2(0.0, px.y)).rgb, nS = texture2D(base, uvL - vec2(0.0, px.y)).rgb, nE = texture2D(base, uvL + vec2(px.x, 0.0)).rgb, nW = texture2D(base, uvL - vec2(px.x, 0.0)).rgb;
        vec3 W3 = vec3(0.299, 0.587, 0.114); float lc = dot(b, W3), l1 = dot(nN, W3), l2 = dot(nS, W3), l3 = dot(nE, W3), l4 = dot(nW, W3);
        float rg = max(max(max(l1, l2), max(l3, l4)), lc) - min(min(min(l1, l2), min(l3, l4)), lc), ed = smoothstep(0.06, 0.28, rg);
        vec3 av = (nN + nS + nE + nW)*0.25;
        b = mix(b + (b - av)*0.45, mix(b, av, 0.55), ed);
      }
      #endif
      vec3 c = b + texture2D(g1, vUv).rgb*k + texture2D(g2, vUv).rgb*k*0.85;
      c = c*tint + lift;
      float L = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(L), c, sat);
      c = (c - 0.18)*con + 0.18;
      c = max(c, 0.0);
      #ifdef ULTRA
      { vec3 x = c*0.92; c = (x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14);
        float Lt = dot(c, vec3(0.2126, 0.7152, 0.0722)); c += sh*(1.0 - Lt)*(1.0 - Lt) + hi*Lt*Lt; }
      #else
      c = c / (1.0 + max(c - 0.85, 0.0)*0.9);
      #endif
      c *= 1.0 - vig*smoothstep(0.12, 0.62, r2*1.6);
      if (edge > 0.001) c = mix(c, mix(eB, eA, smoothstep(0.2, 0.65, r2*1.6)), edge*0.22*smoothstep(0.04, 0.4, r2*1.6));
      c += flash;
      c += (fract(sin(dot(vUv*vec2(812.3, 377.1) + time, vec2(12.9898, 78.233)))*43758.5453) - 0.5)*grain;
      gl_FragColor = vec4(c, 1.0);
      #include <encodings_fragment>
    }`
  );
  if (ultra) {
    comp.defines = Object.assign({}, comp.defines, {
      ULTRA: 1,
    });
    comp.needsUpdate = true;
  }
  const pass = (mat, target) => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
  };
  const G0 = {
    tint: [1, 1, 1],
    sat: 1,
    con: 1,
    vig: 0.3,
    ca: 0,
    flash: [0, 0, 0],
    lift: [0, 0, 0],
    th: 0.72,
    grain: 0.02,
  };
  return {
    render(scene, cam, k, grade) {
      const g = Object.assign({}, G0, grade || {});
      renderer.setRenderTarget(rtScene);
      renderer.clear();
      renderer.render(scene, cam);
      bright.uniforms.tex.value = rtScene.texture;
      bright.uniforms.th.value = g.th;
      pass(bright, rtA);
      blur.uniforms.tex.value = rtA.texture;
      blur.uniforms.dir.value.set(1 / rtA.width, 0);
      pass(blur, rtB);
      blur.uniforms.tex.value = rtB.texture;
      blur.uniforms.dir.value.set(0, 1 / rtA.height);
      pass(blur, rtA);
      copy.uniforms.tex.value = rtA.texture;
      pass(copy, rtC);
      for (let i = 0; i < (ultra && !this.lite ? 3 : 2) - (this.thin ? 1 : 0); i++) {
        blur.uniforms.tex.value = rtC.texture;
        blur.uniforms.dir.value.set((1.5 + i) / rtC.width, 0);
        pass(blur, rtD);
        blur.uniforms.tex.value = rtD.texture;
        blur.uniforms.dir.value.set(0, (1.5 + i) / rtC.height);
        pass(blur, rtC);
      }
      const u = comp.uniforms;
      u.edge.value = this.edge || 0;
      if (this.ultraTone) {
        u.sh.value.fromArray(this.ultraTone[0]);
        u.hi.value.fromArray(this.ultraTone[1]);
      }
      u.lens.value = this.lens || 0;
      if (this.eA) u.eA.value.copy(this.eA);
      if (this.eB) u.eB.value.copy(this.eB);
      u.base.value = rtScene.texture;
      u.g1.value = rtA.texture;
      u.g2.value = rtC.texture;
      u.k.value = k;
      u.tint.value.fromArray(g.tint);
      u.sat.value = g.sat;
      u.con.value = g.con;
      u.vig.value = g.vig;
      u.ca.value = g.ca;
      u.flash.value.fromArray(g.flash);
      u.lift.value.fromArray(g.lift);
      u.time.value = (performance.now() / 1000) % 100;
      u.grain.value = g.grain;
      pass(comp, null);
    },
    resize() {
      renderer.getDrawingBufferSize(sz);
      rtScene.setSize(sz.x, sz.y);
      comp.uniforms.px.value.set(1 / Math.max(1, sz.x), 1 / Math.max(1, sz.y));
      [rtA, rtB].forEach((r) => r.setSize(Math.max(1, sz.x >> 2), Math.max(1, sz.y >> 2)));
      [rtC, rtD].forEach((r) => r.setSize(Math.max(1, sz.x >> 3), Math.max(1, sz.y >> 3)));
    },
    dispose() {
      [rtScene, rtA, rtB, rtC, rtD].forEach((r) => r.dispose());
      [bright, blur, copy, comp].forEach((m) => m.dispose());
      quad.geometry.dispose();
    },
  };
}
const _ndc = new THREE.Vector3(),
  _pn = new THREE.Vector3();
function boardNdc(board, cam) {
  board.screen.updateMatrixWorld();
  let x0 = 9,
    x1 = -9,
    y0 = 9,
    y1 = -9;
  for (const [a, b] of [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ]) {
    _pn.set(a, b, 0).applyMatrix4(board.screen.matrixWorld).project(cam);
    x0 = Math.min(x0, _pn.x);
    x1 = Math.max(x1, _pn.x);
    y0 = Math.min(y0, _pn.y);
    y1 = Math.max(y1, _pn.y);
  }
  return {
    x0: x0 - 0.04,
    x1: x1 + 0.04,
    y0: y0 - 0.04,
    y1: y1 + 0.04,
  };
}
const inNdc = (pos, cam, r) => {
  _pn.copy(pos).project(cam);
  return _pn.z < 1 && _pn.x > r.x0 && _pn.x < r.x1 && _pn.y > r.y0 && _pn.y < r.y1;
};
function screenPoint(cam, nx, ny, dist, out) {
  _ndc.set(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize();
  return out.copy(cam.position).addScaledVector(_ndc, dist);
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}
function glowTex(color) {
  return canvasTex(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color.replace(/[\d.]+\)$/, '0.35)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
}
function skyTex(top, bottom) {
  return canvasTex(2, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    x.fillStyle = g;
    x.fillRect(0, 0, 2, 256);
  });
}
function aimCamera(cam, info, base) {
  const target = info.menu ? 0.16 : 0.5;
  const ang = Math.atan(target * Math.tan(THREE.MathUtils.degToRad(60 / 2)));
  cam.userData.ang =
    cam.userData.ang == null
      ? ang
      : cam.userData.ang + (ang - cam.userData.ang) * Math.min(1, info.dt * 3);
  const d = 100;
  cam.lookAt(
    cam.position.x + (base.lx || 0),
    cam.position.y - Math.tan(cam.userData.ang) * d,
    cam.position.z - d
  );
}
const _m4 = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _up = new THREE.Vector3(0, 1, 0),
  _z = new THREE.Vector3(0, 0, 1);
const smooth = (k) => {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
};
const TP_CACHE = {};
function textPoints(text, n, w, font) {
  const key = text + '|' + n + '|' + w + '|' + (font || '');
  if (TP_CACHE[key]) return TP_CACHE[key];
  return (TP_CACHE[key] = textPoints0(text, n, w, font));
}
function textPoints0(text, n, w, font) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 400;
  c.height = 120;
  x.fillStyle = '#fff';
  x.font = font || "92px 'Do Hyeon', sans-serif";
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 200, 64);
  const d = x.getImageData(0, 0, 400, 120).data,
    pts = [];
  for (let y = 0; y < 120; y += 3)
    for (let xx = 0; xx < 400; xx += 3) if (d[(y * 400 + xx) * 4 + 3] > 128) pts.push([xx, y]);
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.floor((i * pts.length) / n)] || [200, 60];
    out.push([((p[0] - 200) / 400) * w, (-(p[1] - 60) / 400) * w]);
  }
  return out;
}
function makeBoard(w, h, drawVis) {
  const g = new THREE.Group();
  const vc = document.createElement('canvas');
  vc.width = 256;
  vc.height = 144;
  const visTex = new THREE.CanvasTexture(vc);
  visTex.encoding = THREE.sRGBEncoding;
  const mat = new THREE.MeshBasicMaterial({
    map: visTex,
    fog: false,
    toneMapped: false,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  g.add(screen);
  let video = null,
    asp = 16 / 9;
  function fit() {
    let sw = w,
      sh = w / asp;
    if (sh > h) {
      sh = h;
      sw = h * asp;
    }
    screen.scale.set(sw, sh, 1);
    g.userData.sw = sw;
    g.userData.sh = sh;
  }
  fit();
  return {
    group: g,
    screen,
    get w() {
      return g.userData.sw;
    },
    get h() {
      return g.userData.sh;
    },
    hasVideo: () => !!video,
    setVideo(tex, a) {
      video = tex;
      asp = tex ? a || 16 / 9 : 16 / 9;
      mat.map = tex || visTex;
      fit();
      if (g.userData.onFit) g.userData.onFit();
    },
    update(info) {
      if (!video) {
        const x = vc.getContext('2d');
        drawVis(x, 256, 144, info);
        visTex.needsUpdate = true;
      }
    },
  };
}
const eqVal = (info, i, t) =>
  info.eq
    ? info.eq[i] / 255
    : 0.25 + 0.25 * Math.sin(t * 3 + i * 0.7) + 0.15 * Math.sin(t * 7.3 + i);
let GOLD_ENV = null,
  GOLD_ENV_R = null;
function goldEnv() {
  const r = window.BG3D_R;
  if (!r) return null;
  if (GOLD_ENV && GOLD_ENV_R === r) return GOLD_ENV;
  const tex = canvasTex(512, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#ffe7b0');
    g.addColorStop(0.5, '#a06a20');
    g.addColorStop(0.7, '#3a2008');
    g.addColorStop(1, '#140a02');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    [
      [0.2, 0.18, 60],
      [0.65, 0.12, 80],
      [0.85, 0.3, 40],
      [0.45, 0.4, 30],
    ].forEach(([u, v, r2]) => {
      const rg = x.createRadialGradient(u * w, v * h, 0, u * w, v * h, r2);
      rg.addColorStop(0, 'rgba(255,255,240,1)');
      rg.addColorStop(1, 'rgba(255,220,150,0)');
      x.fillStyle = rg;
      x.fillRect(0, 0, w, h);
    });
  });
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(r);
  GOLD_ENV = pm.fromEquirectangular(tex).texture;
  pm.dispose();
  tex.dispose();
  GOLD_ENV_R = r;
  return GOLD_ENV;
}
function flameBlade() {
  const sh = new THREE.Shape();
  sh.moveTo(0.35, 0);
  sh.bezierCurveTo(0.45, 0.45, 0.2, 0.8, -0.35, 1.05);
  sh.bezierCurveTo(-0.7, 1.15, -1.0, 1.0, -1.15, 1.3);
  sh.bezierCurveTo(-0.85, 0.75, -0.55, 0.55, -0.75, 0.35);
  sh.bezierCurveTo(-0.45, 0.3, -0.35, 0.12, -0.4, 0);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
    curveSegments: 8,
  });
  g.translate(0, 0, -0.035);
  g.computeVertexNormals();
  return g;
}
function buildDragon(pal, q) {
  const N = q === 'high' ? 72 : 56,
    RAD = q === 'high' ? 16 : 10,
    VP = RAD + 1,
    SZ = 1.9;
  const dragon = new THREE.Group();
  const env = goldEnv();
  const drawScales = (x, w, h, cols, rows, sw, sh, tone) => {
    x.fillStyle = tone ? '#000' : pal.base;
    x.fillRect(0, 0, w, h);
    for (let row = 0; row < rows; row++)
      for (let col = -1; col <= cols; col++) {
        const cx = col * sw + ((row % 2) * sw) / 2,
          cy = row * sh,
          r = sw * 0.6;
        const g = x.createRadialGradient(cx, cy - r * 0.2, 1, cx, cy + r * 0.4, r * 1.2);
        if (tone) {
          g.addColorStop(0, '#fff');
          g.addColorStop(0.75, '#999');
          g.addColorStop(1, '#222');
        } else {
          g.addColorStop(0, pal.hi);
          g.addColorStop(0.55, pal.mid);
          g.addColorStop(1, pal.lo);
        }
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(cx - r, cy);
        x.quadraticCurveTo(cx - r * 0.7, cy + r * 1.05, cx, cy + r * 1.3);
        x.quadraticCurveTo(cx + r * 0.7, cy + r * 1.05, cx + r, cy);
        x.closePath();
        x.fill();
      }
  };
  const bodyCanvas = (tone) =>
    canvasTex(512, 128, (x, w, h) => {
      drawScales(x, w, h, 40, 13, 13, 10.5, tone);
      const by0 = h * 0.33,
        by1 = h * 0.67;
      for (let px = 0; px < w; px += 10) {
        const g = x.createLinearGradient(px, 0, px + 10, 0);
        if (tone) {
          g.addColorStop(0, '#666');
          g.addColorStop(0.3, '#fff');
          g.addColorStop(0.9, '#ccc');
          g.addColorStop(1, '#333');
        } else {
          g.addColorStop(0, pal.lo);
          g.addColorStop(0.3, pal.belly1);
          g.addColorStop(0.9, pal.belly2);
          g.addColorStop(1, pal.lo);
        }
        x.fillStyle = g;
        x.fillRect(px, by0, 10, by1 - by0);
      }
    });
  const bodyTex = bodyCanvas(false),
    bodyBump = bodyCanvas(true);
  [bodyTex, bodyBump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  });
  const metal = (extra) =>
    new THREE.MeshStandardMaterial(
      Object.assign(
        {
          color: 0xffffff,
          metalness: 1.0,
          roughness: 0.28,
          envMap: env,
          envMapIntensity: 1.35,
          emissive: pal.emis,
          emissiveIntensity: 0.18,
        },
        extra
      )
    );
  const bodyMat = metal({
    map: bodyTex,
    bumpMap: bodyBump,
    bumpScale: 0.06,
  });
  const headTex = canvasTex(128, 128, (x, w, h) => drawScales(x, w, h, 9, 13, 16, 11, false));
  headTex.wrapS = headTex.wrapT = THREE.RepeatWrapping;
  headTex.repeat.set(2, 2);
  const goldMat = metal({
    map: headTex,
  });
  const smoothGold = metal({
    color: new THREE.Color(pal.smooth),
    roughness: 0.18,
  });
  const finMat = metal({
    color: new THREE.Color(pal.fin),
    roughness: 0.22,
    side: THREE.DoubleSide,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e0,
    roughness: 0.25,
    metalness: 0.1,
  });
  const bGeo = new THREE.BufferGeometry();
  const bPos = new Float32Array(N * VP * 3),
    bNor = new Float32Array(N * VP * 3),
    bUv = new Float32Array(N * VP * 2),
    bIdx = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < VP; j++) {
      const k = i * VP + j;
      bUv[k * 2] = (i / (N - 1)) * 5;
      bUv[k * 2 + 1] = j / RAD;
    }
  for (let i = 0; i < N - 1; i++)
    for (let j = 0; j < RAD; j++) {
      const a = i * VP + j,
        b2 = a + VP;
      bIdx.push(a, b2, a + 1, b2, b2 + 1, a + 1);
    }
  bGeo.setIndex(bIdx);
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('normal', new THREE.BufferAttribute(bNor, 3));
  bGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));
  const body = new THREE.Mesh(bGeo, bodyMat);
  body.frustumCulled = false;
  dragon.add(body);
  const blade = flameBlade();
  const fins = new THREE.InstancedMesh(blade, finMat, N);
  fins.frustumCulled = false;
  dragon.add(fins);
  const frT = Array.from(
      {
        length: N,
      },
      () => new THREE.Vector3()
    ),
    frN = Array.from(
      {
        length: N,
      },
      () => new THREE.Vector3()
    ),
    frB = Array.from(
      {
        length: N,
      },
      () => new THREE.Vector3()
    );
  const radiusAt = (i) => {
    const k = i / (N - 1);
    return (
      SZ *
      1.65 *
      (k < 0.06 ? 0.78 + k * 3.6 : 1 - Math.pow(k, 1.45) * 0.84) *
      (1 + 0.05 * Math.sin(k * 30))
    );
  };
  const finSize = (i) => {
    const k = i / (N - 1);
    return (
      (0.9 +
        0.9 * Math.exp(-Math.pow((k - 0.16) / 0.08, 2)) +
        0.7 * Math.exp(-Math.pow((k - 0.5) / 0.08, 2))) *
      (1 - k * 0.55)
    );
  };
  const head = new THREE.Group();
  dragon.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), goldMat);
  skull.scale.set(1.35, 1.05, 1.6);
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.05, 2.5, 12), goldMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.05, 2.05);
  snout.scale.set(1.15, 1, 0.82);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.7, 18, 12), smoothGold);
  nose.scale.set(1.15, 0.62, 0.75);
  nose.position.set(0, 0.3, 3.25);
  head.add(nose);
  for (const sx of [-1, 1]) {
    const nh = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0x3a1800,
      })
    );
    nh.position.set(sx * 0.4, 0.42, 3.85);
    head.add(nh);
  }
  for (const sx of [-1, 1]) {
    const br = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), smoothGold);
    br.scale.set(0.75, 0.2, 0.42);
    br.position.set(sx * 0.8, 0.9, 1.35);
    br.rotation.set(-0.15, sx * 0.3, sx * 0.45);
    head.add(br);
    const br2 = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), smoothGold);
    br2.scale.set(0.5, 0.16, 0.55);
    br2.position.set(sx * 0.95, 1.05, 0.65);
    br2.rotation.set(-0.4, sx * 0.2, sx * 0.6);
    head.add(br2);
  }
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.45, 0.25);
  head.add(jawPivot);
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.85, 2.7, 10), goldMat);
  jaw.rotation.x = Math.PI / 2;
  jaw.position.set(0, -0.2, 1.75);
  jaw.scale.set(1.05, 1, 0.48);
  jawPivot.add(jaw);
  const fang = (len, r) => new THREE.Mesh(new THREE.ConeGeometry(r, len, 6), toothMat);
  for (let k = 0; k < 8; k++) {
    const t = fang(0.36, 0.09),
      sd = k < 4 ? -1 : 1,
      kk = k % 4;
    t.position.set(sd * (0.48 - kk * 0.03), 0.1, 2.95 - kk * 0.36);
    jawPivot.add(t);
  }
  for (const sx of [-1, 1]) {
    const f = fang(0.8, 0.13);
    f.position.set(sx * 0.42, 0.35, 3.0);
    jawPivot.add(f);
  }
  for (let k = 0; k < 8; k++) {
    const t = fang(0.38, 0.09),
      sd = k < 4 ? -1 : 1,
      kk = k % 4;
    t.position.set(sd * (0.55 - kk * 0.03), -0.55, 3.05 - kk * 0.36);
    t.rotation.x = Math.PI;
    head.add(t);
  }
  for (const sx of [-1, 1]) {
    const f = fang(1.1, 0.15);
    f.position.set(sx * 0.5, -0.8, 3.15);
    f.rotation.x = Math.PI;
    head.add(f);
  }
  const throatMat = new THREE.MeshBasicMaterial({
    color: 0x8a2a08,
  });
  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), throatMat);
  throat.position.set(0, -0.45, 1.4);
  throat.scale.set(1, 0.6, 1.6);
  head.add(throat);
  const throatLight = new THREE.PointLight(0xff6010, 0, 14);
  throatLight.position.set(0, -0.5, 2.6);
  head.add(throatLight);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xc88a10,
    emissive: 0xffb020,
    emissiveIntensity: 0.6,
    metalness: 0.3,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
  });
  const eyes = [],
    eyeGlows = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), eyeMat);
    eye.position.set(sx * 0.86, 0.66, 1.45);
    eye.scale.set(1.25, 0.7, 1);
    head.add(eye);
    eyes.push(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), pupilMat);
    pupil.scale.set(0.45, 1.3, 0.5);
    pupil.position.set(sx * 1.03, 0.66, 1.56);
    head.add(pupil);
    const eg = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex('rgba(255,40,10,1)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
      })
    );
    eg.scale.set(2.4, 2.4, 1);
    eg.position.copy(eye.position);
    head.add(eg);
    eyeGlows.push(eg);
    const hc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.55, 0.95, 0.2),
      new THREE.Vector3(sx * 0.95, 1.7, -1.2),
      new THREE.Vector3(sx * 1.15, 2.25, -3.0),
      new THREE.Vector3(sx * 1.2, 2.55, -5.0),
    ]);
    const hg = new THREE.TubeGeometry(hc, 24, 0.2, 8);
    head.add(new THREE.Mesh(hg, smoothGold));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 8), smoothGold);
    tip.position.set(sx * 1.2, 2.62, -5.6);
    tip.rotation.x = -1.68;
    head.add(tip);
    const hb = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.0, 1.85, -1.6),
      new THREE.Vector3(sx * 1.6, 2.4, -2.0),
      new THREE.Vector3(sx * 1.9, 2.8, -2.6),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(hb, 10, 0.1, 6), smoothGold));
  }
  const mane = [];
  const addBlade = (pos, fan, lean, sc, beard) => {
    const pv = new THREE.Group();
    pv.position.copy(pos);
    pv.rotation.z = fan;
    const ln = new THREE.Group();
    ln.rotation.x = -lean;
    pv.add(ln);
    const m = new THREE.Mesh(blade, finMat);
    m.rotation.y = Math.PI / 2;
    m.scale.setScalar(sc);
    ln.add(m);
    head.add(pv);
    mane.push({
      m: ln,
      base: -lean,
      beard,
    });
  };
  for (let k = 0; k < 9; k++) {
    const a = -1.25 + k * (2.5 / 8);
    addBlade(
      new THREE.Vector3(Math.sin(a) * 0.9, Math.cos(a) * 0.75, -0.6),
      a,
      0.95,
      1.5 + 0.5 * Math.cos(a)
    );
  }
  for (let k = 0; k < 7; k++) {
    const a = -1.0 + k * (2.0 / 6);
    addBlade(new THREE.Vector3(Math.sin(a) * 0.8, Math.cos(a) * 0.6, -1.3), a, 1.15, 1.3);
  }
  for (const sx of [-1, 1])
    for (let k = 0; k < 2; k++)
      addBlade(
        new THREE.Vector3(sx * 1.05, -0.3 + k * 0.25, 0.6 - k * 0.5),
        sx * (1.9 + k * 0.2),
        0.9,
        0.75
      );
  for (let k = 0; k < 3; k++)
    addBlade(
      new THREE.Vector3(-0.2 + k * 0.2, -0.95, 2.0),
      Math.PI + (k - 1) * 0.3,
      1.25,
      0.9,
      true
    );
  const whiskers = [-1, 1].map((sx) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.5, 0.35, 3.6),
      new THREE.Vector3(sx * 1.6, 0.0, 3.4),
      new THREE.Vector3(sx * 2.8, -0.9, 2.6),
      new THREE.Vector3(sx * 3.4, -2.2, 0.6),
      new THREE.Vector3(sx * 3.0, -3.0, -1.6),
    ]);
    const piv = new THREE.Group();
    piv.position.set(sx * 0.5, 0.35, 3.6);
    head.add(piv);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.055, 5), smoothGold);
    m.position.set(-sx * 0.5, -0.35, -3.6);
    piv.add(m);
    return {
      piv,
      sx,
    };
  });
  const li = [
    Math.round(N * 0.14),
    Math.round(N * 0.2),
    Math.round(N * 0.47),
    Math.round(N * 0.53),
  ];
  const legs = li.map((idx, k) => {
    const g = new THREE.Group();
    dragon.add(g);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.58, 1.6, 10), goldMat);
    upper.position.y = -0.8;
    g.add(upper);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.3, 10), goldMat);
    lower.position.set(0, -2.0, 0.25);
    lower.rotation.x = 0.35;
    g.add(lower);
    for (let b = 0; b < 3; b++) {
      const f = new THREE.Mesh(blade, finMat);
      f.position.set(0, -1.5, -0.35);
      f.rotation.set(-2.0 - b * 0.25, 0, (b - 1) * 0.35);
      f.scale.setScalar(0.9);
      g.add(f);
    }
    const foot = new THREE.Group();
    foot.position.set(0, -2.7, 0.45);
    g.add(foot);
    for (let c = 0; c < 4; c++) {
      const a = -0.75 + c * 0.5;
      const cl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 6), smoothGold);
      cl.position.set(Math.sin(a) * 0.32, -0.2, Math.cos(a) * 0.28 + 0.1);
      cl.rotation.set(2.1, a, 0);
      foot.add(cl);
    }
    return {
      g,
      idx,
      side: k % 2 ? 1 : -1,
    };
  });
  const tail = new THREE.Group();
  dragon.add(tail);
  for (let k = 0; k < 9; k++) {
    const m = new THREE.Mesh(blade, finMat);
    m.rotation.set(-Math.PI / 2 + 0.25, (k - 4) * 0.32, Math.PI / 2);
    m.position.set(0, 0, -0.3);
    m.scale.setScalar(2.1 - Math.abs(k - 4) * 0.18);
    tail.add(m);
  }
  const trailN = 8,
    trail = Array.from(
      {
        length: trailN * 2,
      },
      () => {
        const s2 = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex('rgba(255,50,10,1)'),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0,
          })
        );
        s2.scale.set(1.2, 1.2, 1);
        dragon.add(s2);
        return s2;
      }
    );
  const trailHist = [];
  const pts = Array.from(
      {
        length: N,
      },
      () => new THREE.Vector3()
    ),
    tmpA = new THREE.Vector3(),
    tmpB = new THREE.Vector3(),
    lookM = new THREE.Matrix4(),
    lookQ = new THREE.Quaternion();
  const mB = new THREE.Matrix4(),
    xA = new THREE.Vector3();
  let roarK = 0;
  function pose(pathAt, t, seg, dt) {
    for (let i = 0; i < N; i++) pathAt(t - i * seg * (72 / N), pts[i]);
    for (let i = 0; i < N; i++) {
      const nx = pts[Math.max(0, i - 1)],
        pv = pts[Math.min(N - 1, i + 1)];
      frT[i].subVectors(nx, pv).normalize();
      if (frT[i].lengthSq() < 1e-6) frT[i].set(0, 0, 1);
    }
    frN[0].copy(_up).addScaledVector(frT[0], -_up.dot(frT[0])).normalize();
    for (let i = 1; i < N; i++) {
      frN[i]
        .copy(frN[i - 1])
        .addScaledVector(frT[i], -frN[i - 1].dot(frT[i]))
        .normalize();
      frN[i]
        .lerp(tmpB.copy(_up).addScaledVector(frT[i], -_up.dot(frT[i])).normalize(), 0.08)
        .normalize();
    }
    for (let i = 0; i < N; i++) {
      frB[i].crossVectors(frT[i], frN[i]).normalize();
      const r = radiusAt(i),
        p = pts[i];
      for (let j = 0; j < VP; j++) {
        const a = (j / RAD) * Math.PI * 2,
          ca = Math.cos(a),
          sa = Math.sin(a),
          k = (i * VP + j) * 3;
        const dx = frN[i].x * ca + frB[i].x * sa,
          dy = frN[i].y * ca + frB[i].y * sa,
          dz = frN[i].z * ca + frB[i].z * sa;
        bPos[k] = p.x + dx * r;
        bPos[k + 1] = p.y + dy * r * 0.92;
        bPos[k + 2] = p.z + dz * r;
        bNor[k] = dx;
        bNor[k + 1] = dy;
        bNor[k + 2] = dz;
      }
      if (i % 2 === 0 && i > 3 && i < N - 6) {
        _v.copy(p).addScaledVector(frN[i], r * 0.82);
        xA.copy(frT[i]);
        mB.makeBasis(xA, frN[i], frB[i]);
        _q.setFromRotationMatrix(mB);
        const fs = finSize(i) * r * 0.75;
        _s.set(fs, fs * 1.1, fs);
        _m4.compose(_v, _q, _s);
        fins.setMatrixAt(i, _m4);
      } else {
        _m4.makeScale(0, 0, 0);
        fins.setMatrixAt(i, _m4);
      }
    }
    bGeo.attributes.position.needsUpdate = true;
    bGeo.attributes.normal.needsUpdate = true;
    fins.instanceMatrix.needsUpdate = true;
    head.position.copy(pts[0]);
    head.scale.setScalar(1.25 * SZ);
    tmpA.subVectors(pts[0], pts[2]).normalize();
    if (tmpA.lengthSq() < 1e-6) tmpA.set(0, 0, 1);
    _m4.lookAt(_v.set(0, 0, 0), tmpA, frN[0]);
    head.quaternion.setFromRotationMatrix(_m4);
    head.rotateY(Math.PI);
    if (api.look && api.stare > 0.01) {
      lookM.lookAt(api.look, head.position, _up);
      lookQ.setFromRotationMatrix(lookM);
      lookQ.multiply(_q.setFromAxisAngle(_up, Math.PI));
      head.quaternion.slerp(lookQ, Math.min(0.85, api.stare));
    }
    roarK = Math.max(0, roarK - dt * 0.6);
    const open = Math.max(api.open + 0.06 * Math.sin(t * 2), roarK * 1.0);
    jawPivot.rotation.x = Math.min(0.75, open);
    throatMat.color.setRGB(0.55 + 0.45 * roarK, 0.16 + 0.15 * roarK, 0.03);
    throatLight.intensity = open * 3 + roarK * 3;
    const ang = Math.max(roarK, api.rage || 0);
    eyeMat.emissive.setRGB(1, 0.69 - 0.6 * ang, 0.12 - 0.1 * ang);
    eyeMat.emissiveIntensity = 0.6 + ang * 3.5;
    eyeGlows.forEach((e) => {
      e.material.opacity = ang * 0.95;
      e.scale.setScalar(2.4 + ang * 2);
    });
    mane.forEach((m, k) => {
      m.m.rotation.x = m.base + Math.sin(t * 5 + k) * (m.beard ? 0.06 : 0.1 + roarK * 0.25);
    });
    whiskers.forEach(({ piv, sx }) => {
      piv.rotation.y = sx * Math.sin(t * 2.5) * 0.2;
      piv.rotation.x = Math.sin(t * 3 + sx) * 0.18;
    });
    legs.forEach((L) => {
      const p = pts[L.idx];
      L.g.position.copy(p);
      tmpA.subVectors(pts[L.idx - 1], pts[L.idx + 1]).normalize();
      L.g.quaternion.setFromUnitVectors(_z, tmpA);
      L.g.rotateZ(L.side * 0.85);
      L.g.rotateX(Math.sin(t * 4 + L.idx) * 0.45);
      L.g.scale.setScalar(radiusAt(L.idx) * 0.72);
    });
    tail.position.copy(pts[N - 1]);
    tmpA.subVectors(pts[N - 3], pts[N - 1]).normalize();
    tail.quaternion.setFromUnitVectors(_z, tmpA);
    tail.scale.setScalar(1.15 * SZ);
    if (dragon.visible && ang > 0.05) {
      head.updateMatrixWorld(true);
      trailHist.unshift([
        eyes[0].getWorldPosition(new THREE.Vector3()),
        eyes[1].getWorldPosition(new THREE.Vector3()),
      ]);
      if (trailHist.length > trailN) trailHist.pop();
      trail.forEach((s2, i) => {
        const h = trailHist[Math.floor(i / 2)];
        if (!h) {
          s2.material.opacity = 0;
          return;
        }
        s2.position.copy(h[i % 2]);
        s2.material.opacity = (1 - Math.floor(i / 2) / trailN) * 0.55 * ang;
        s2.scale.setScalar(1.6 * (1 - (Math.floor(i / 2) / trailN) * 0.6));
      });
    } else {
      trailHist.length = 0;
      trail.forEach((s2) => (s2.material.opacity = 0));
    }
  }
  const api = {
    group: dragon,
    head,
    pts,
    pose,
    open: 0.12,
    look: null,
    stare: 0,
    rage: 0,
    roar() {
      roarK = 1.3;
    },
    mouth(out) {
      return out
        .set(0, -0.3, 3.9)
        .applyQuaternion(head.quaternion)
        .multiplyScalar(head.scale.x)
        .add(head.position);
    },
  };
  return api;
}
const PAL_GOLD = {
  base: '#e0aa28',
  hi: '#fffbe0',
  mid: '#ffd34a',
  lo: '#9a6410',
  belly1: '#fff0b0',
  belly2: '#f2c860',
  smooth: 0xffe07a,
  fin: 0xffd866,
  emis: 0x2a1a00,
};
const PAL_RED = {
  base: '#a8160c',
  hi: '#ffb0a0',
  mid: '#e0301f',
  lo: '#5a0604',
  belly1: '#ffd890',
  belly2: '#e0a040',
  smooth: 0xffc04a,
  fin: 0xffb03a,
  emis: 0x300400,
};
function makeFireworks(scene, n, map) {
  const geo = new THREE.BufferGeometry(),
    pos = new Float32Array(n * 3),
    col = new Float32Array(n * 3),
    vel = new Float32Array(n * 3),
    life = new Float32Array(n);
  pos.fill(-999);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 1.5,
      map: map || glowTex('rgba(255,255,255,1)'),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  pts.frustumCulled = false;
  scene.add(pts);
  let idx = 0,
    alive = 0;
  const c = new THREE.Color();
  return {
    burst(x, y, z, color, count, speed) {
      c.set(color);
      for (let k = 0; k < count; k++) {
        const i = (idx = (idx + 1) % n);
        const u = Math.random() * 2 - 1,
          a = Math.random() * 6.283,
          s = Math.sqrt(1 - u * u),
          v = speed * (0.7 + Math.random() * 0.3);
        pos.set([x, y, z], i * 3);
        vel.set([Math.cos(a) * s * v, u * v, Math.sin(a) * s * v], i * 3);
        col.set([c.r, c.g, c.b], i * 3);
        life[i] = 1.3 + Math.random() * 0.5;
      }
      alive = 2;
      if (typeof SFX !== 'undefined' && ac) SFX.boom && SFX.boom();
    },
    update(dt) {
      if (!alive) return;
      let any = false;
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) {
          pos[i * 3 + 1] = -999;
          continue;
        }
        life[i] -= dt;
        vel[i * 3 + 1] -= 9 * dt;
        vel[i * 3] *= 0.985;
        vel[i * 3 + 2] *= 0.985;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        any = true;
        const f = Math.min(1, life[i]);
        col[i * 3] *= 0.995;
        col[i * 3 + 1] *= 0.99;
        col[i * 3 + 2] *= 0.99;
        if (f < 0.3) {
          col[i * 3] *= 0.9;
          col[i * 3 + 1] *= 0.9;
          col[i * 3 + 2] *= 0.9;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      if (!any) alive--;
    },
  };
}
const SCENES = {};
