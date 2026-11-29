(function () {
  const V3 = THREE.Vector3;
  const gauss = (x, m, s) => Math.exp(-((x - m) / s) * ((x - m) / s));
  function prof(pts) {
    return (t) => {
      if (t <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) {
        if (t <= pts[i][0]) {
          const [t0, v0] = pts[i - 1],
            [t1, v1] = pts[i];
          const k = (t - t0) / (t1 - t0),
            s = k * k * (3 - 2 * k);
          return v0 + (v1 - v0) * s;
        }
      }
      return pts[pts.length - 1][1];
    };
  }
  function taperTube(points, rFn, radial, segs, flatten) {
    const curve = new THREE.CatmullRomCurve3(points);
    segs = segs || Math.max(10, points.length * 7);
    radial = radial || 8;
    const fr = curve.computeFrenetFrames(segs, false),
      pos = [],
      nor = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs,
        p = curve.getPointAt(u),
        N = fr.normals[i],
        B = fr.binormals[i],
        r = rFn(u);
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a) * (flatten || 1);
        const nx = N.x * c + B.x * s,
          ny = N.y * c + B.y * s,
          nz = N.z * c + B.z * s;
        pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
        nor.push(nx, ny, nz);
        uv.push(u, j / radial);
      }
    }
    for (let i = 0; i < segs; i++)
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j,
          b = a + radial + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  function strandGeo(len, r0, curl, radial) {
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      pts.push(
        new V3(
          -Math.sin(t * 1.2) * curl * len * 0.35,
          t * len,
          -t * t * curl * len * 0.55 + Math.sin(t * 3.1) * 0.08 * len
        )
      );
    }
    return taperTube(
      pts,
      (u) => r0 * Math.pow(1 - u, 0.85) * (1 + 0.25 * Math.sin(u * 9) * (1 - u)),
      radial || 6,
      14,
      0.55
    );
  }
  let ENV = null,
    ENV_R = null;
  window.DRAGON3_RESET_ENV = () => {
    ENV = null;
    ENV_R = null;
  };
  function studioEnv(renderer) {
    if (ENV && ENV_R === renderer) return ENV;
    const sc = new THREE.Scene();
    const room = new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 16),
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        vertexColors: true,
      })
    );
    const col = [];
    const p = room.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 50;
      const c = new THREE.Color().setRGB(
        0.1 + 0.25 * Math.max(0, y),
        0.05 + 0.13 * Math.max(0, y),
        0.02 + 0.04 * Math.max(0, y)
      );
      col.push(c.r, c.g, c.b);
    }
    room.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sc.add(room);
    [
      [0, 30, 10, 30, 8, 0xfff4e0, 6],
      [-28, 10, 18, 14, 22, 0xffe2b0, 4],
      [26, 6, -14, 10, 26, 0xffd9a0, 3],
      [0, -12, 30, 40, 4, 0x803010, 2],
      [18, 22, 22, 8, 8, 0xffffff, 8],
    ].forEach(([x, y, z, w, h, c, k]) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c).multiplyScalar(k),
          side: THREE.DoubleSide,
        })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      sc.add(m);
    });
    const pm = new THREE.PMREMGenerator(renderer);
    ENV = pm.fromScene(sc, 0.02).texture;
    pm.dispose();
    ENV_R = renderer;
    return ENV;
  }
  function scaleMaps(W, Hh, cols, rows, pal) {
    const hc = document.createElement('canvas');
    hc.width = W;
    hc.height = Hh;
    const hx = hc.getContext('2d');
    const cc = document.createElement('canvas');
    cc.width = W;
    cc.height = Hh;
    const cx = cc.getContext('2d');
    hx.fillStyle = '#000';
    hx.fillRect(0, 0, W, Hh);
    cx.fillStyle = pal.base;
    cx.fillRect(0, 0, W, Hh);
    const sw = W / cols,
      sh = Hh / rows;
    for (let row = -1; row <= rows; row++)
      for (let col = -1; col <= cols; col++) {
        const x = col * sw + (row % 2 ? sw / 2 : 0),
          y = row * sh,
          r = sw * 0.62;
        const shape = (c) => {
          c.beginPath();
          c.moveTo(x - r, y);
          c.quadraticCurveTo(x - r * 0.85, y + r * 1.15, x, y + r * 1.45);
          c.quadraticCurveTo(x + r * 0.85, y + r * 1.15, x + r, y);
          c.closePath();
        };
        const g = hx.createRadialGradient(x, y - r * 0.1, 0, x, y + r * 0.5, r * 1.35);
        g.addColorStop(0, '#fff');
        g.addColorStop(0.7, '#9a9a9a');
        g.addColorStop(1, '#202020');
        hx.fillStyle = g;
        shape(hx);
        hx.fill();
        const g2 = cx.createRadialGradient(x, y + r * 0.2, 0, x, y + r * 0.5, r * 1.4);
        g2.addColorStop(0, pal.hi);
        g2.addColorStop(0.6, pal.mid);
        g2.addColorStop(1, pal.lo);
        cx.fillStyle = g2;
        shape(cx);
        cx.fill();
        cx.strokeStyle = pal.line;
        cx.lineWidth = 1;
        cx.stroke();
      }
    return {
      color: cc,
      height: hc,
    };
  }
  function normalFromHeight(hc, strength) {
    const W = hc.width,
      Hh = hc.height,
      src = hc.getContext('2d').getImageData(0, 0, W, Hh).data;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = Hh;
    const ox = out.getContext('2d'),
      img = ox.createImageData(W, Hh),
      d = img.data;
    const h = (x, y) => src[(((y + Hh) % Hh) * W + ((x + W) % W)) * 4] / 255;
    for (let y = 0; y < Hh; y++)
      for (let x = 0; x < W; x++) {
        const dx = (h(x + 1, y) - h(x - 1, y)) * strength,
          dy = (h(x, y + 1) - h(x, y - 1)) * strength,
          l = Math.hypot(dx, dy, 1),
          k = (y * W + x) * 4;
        d[k] = ((-dx / l) * 0.5 + 0.5) * 255;
        d[k + 1] = ((dy / l) * 0.5 + 0.5) * 255;
        d[k + 2] = ((1 / l) * 0.5 + 0.5) * 255;
        d[k + 3] = 255;
      }
    ox.putImageData(img, 0, 0);
    return out;
  }
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  };
  function sculptHead(seg) {
    const g = new THREE.SphereGeometry(1, seg * 2, seg),
      p = g.attributes.position;
    const wp = prof([
      [0, 0.95],
      [0.18, 1.18],
      [0.32, 1.22],
      [0.5, 0.92],
      [0.72, 0.66],
      [0.88, 0.6],
      [0.95, 0.66],
      [1, 0.35],
    ]);
    const hp = prof([
      [0, 0.9],
      [0.22, 1.02],
      [0.4, 0.82],
      [0.62, 0.58],
      [0.85, 0.5],
      [0.95, 0.52],
      [1, 0.25],
    ]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        t = (z + 1) / 2;
      let X = x * wp(t),
        Y = y * hp(t),
        Z = -1.3 + t * 4.6;
      if (y > 0) {
        Y += 0.38 * gauss(t, 0.4, 0.07) * gauss(Math.abs(x), 0.62, 0.28) * y;
        Y += 0.22 * gauss(t, 0.9, 0.05) * y;
        Y -= 0.14 * gauss(t, 0.62, 0.12) * gauss(x, 0, 0.25) * y;
        Y += 0.12 * gauss(t, 0.15, 0.12) * y;
      } else {
        Y *= 0.55;
        X *= 1 + 0.12 * gauss(t, 0.3, 0.15);
      }
      X *= 1 + 0.22 * gauss(t, 0.28, 0.1) * Math.max(0, -y + 0.3);
      p.setXYZ(i, X, Y, Z);
    }
    g.computeVertexNormals();
    return g;
  }
  function sculptJaw(seg) {
    const g = new THREE.SphereGeometry(1, seg * 2, seg),
      p = g.attributes.position;
    const wp = prof([
        [0, 0.85],
        [0.4, 0.85],
        [0.8, 0.55],
        [1, 0.3],
      ]),
      hp = prof([
        [0, 0.45],
        [0.5, 0.32],
        [1, 0.18],
      ]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        t = (z + 1) / 2;
      p.setXYZ(i, x * wp(t), (y > 0 ? y * 0.3 : y) * hp(t), t * 3.7);
    }
    g.computeVertexNormals();
    return g;
  }
  window.mergeStatic = function (root, opt) {
    opt = opt || {};
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(),
      groups = new Map();
    const visit = (o) => {
      for (const ch of o.children.slice()) {
        if (opt.skip && opt.skip(ch)) continue;
        if (
          ch.isMesh &&
          !ch.isInstancedMesh &&
          ch.geometry &&
          !Array.isArray(ch.material) &&
          ch.visible &&
          !ch.children.length &&
          !ch.userData.noMerge
        ) {
          if (!groups.has(ch.material)) groups.set(ch.material, []);
          groups.get(ch.material).push({
            mesh: ch,
            m: new THREE.Matrix4().multiplyMatrices(inv, ch.matrixWorld),
          });
        } else if (
          opt.recursive &&
          !ch.isMesh &&
          !ch.isSprite &&
          !ch.isPoints &&
          !ch.isLight &&
          !ch.isLine
        )
          visit(ch);
      }
    };
    visit(root);
    let n = 0;
    for (const [mat, list] of groups) {
      if (list.length < 2) continue;
      const parts = list.map(({ mesh, m }) => {
        let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        if (!g.attributes.normal) g.computeVertexNormals();
        g.applyMatrix4(m);
        if (m.determinant() < 0) {
          for (const k of ['position', 'normal', 'uv']) {
            const a = g.attributes[k];
            if (!a) continue;
            const s2 = a.itemSize;
            for (let i = 0; i < a.count; i += 3)
              for (let c = 0; c < s2; c++) {
                const t = a.array[(i + 1) * s2 + c];
                a.array[(i + 1) * s2 + c] = a.array[(i + 2) * s2 + c];
                a.array[(i + 2) * s2 + c] = t;
              }
          }
        }
        return g;
      });
      const total = parts.reduce((a, g) => a + g.attributes.position.count, 0);
      const P = new Float32Array(total * 3),
        Nn = new Float32Array(total * 3),
        U = new Float32Array(total * 2);
      let o = 0;
      parts.forEach((g) => {
        const c = g.attributes.position.count;
        P.set(g.attributes.position.array, o * 3);
        Nn.set(g.attributes.normal.array, o * 3);
        if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
        o += c;
        g.dispose();
      });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.BufferAttribute(P, 3));
      mg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
      mg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      mg.computeBoundingSphere();
      const mm = new THREE.Mesh(mg, mat);
      mm.renderOrder = list[0].mesh.renderOrder;
      root.add(mm);
      list.forEach(({ mesh }) => mesh.parent.remove(mesh));
      n += list.length - 1;
    }
    return n;
  };
  function buildDragon3(renderer, pal, q) {
    q = q || 'high';
    const PET = q === 'pet';
    const N = q === 'high' ? 80 : PET ? 36 : 60,
      RAD = q === 'high' ? 18 : PET ? 10 : 12,
      VP = RAD + 1,
      SZ = 1.9;
    const env = studioEnv(renderer);
    const dragon = new THREE.Group();
    const U = !!window.__ultra3d && q === 'high',
      ck = pal.base + pal.mid + (U ? '|U' : '');
    if (!buildDragon3.cache) buildDragon3.cache = {};
    const cc =
      buildDragon3.cache[ck] ||
      (buildDragon3.cache[ck] = (() => {
        const sm0 = scaleMaps(U ? 1024 : 512, U ? 512 : 256, 24, 12, pal);
        return {
          sm: sm0,
          nm: normalFromHeight(sm0.height, 3.2),
        };
      })());
    const sm = cc.sm,
      nm = cc.nm;
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 256;
    const bx = bc.getContext('2d');
    bx.drawImage(sm.color, 0, 0);
    const bn = document.createElement('canvas');
    bn.width = 512;
    bn.height = 256;
    const bnx = bn.getContext('2d');
    bnx.drawImage(nm, 0, 0);
    const y0 = 256 * 0.34,
      y1 = 256 * 0.66;
    for (let px = 0; px < 512; px += 14) {
      const g = bx.createLinearGradient(px, 0, px + 14, 0);
      g.addColorStop(0, pal.lo);
      g.addColorStop(0.25, pal.belly1);
      g.addColorStop(0.85, pal.belly2);
      g.addColorStop(1, pal.lo);
      bx.fillStyle = g;
      bx.fillRect(px, y0, 14, y1 - y0);
      const g2 = bnx.createLinearGradient(px, 0, px + 14, 0);
      g2.addColorStop(0, 'rgb(60,128,230)');
      g2.addColorStop(0.2, 'rgb(128,128,255)');
      g2.addColorStop(0.85, 'rgb(128,128,255)');
      g2.addColorStop(1, 'rgb(200,128,230)');
      bnx.fillStyle = g2;
      bnx.fillRect(px, y0, 14, y1 - y0);
    }
    const bodyMap = tex(bc, true),
      bodyNorm = tex(bn, false);
    const goldBase = {
      metalness: 1,
      roughness: 0.27,
      envMap: env,
      envMapIntensity: 1.38,
    };
    const bodyMat = new THREE.MeshPhysicalMaterial(
      Object.assign(
        {
          map: bodyMap,
          normalMap: bodyNorm,
          normalScale: new THREE.Vector2(1.1, 1.1),
        },
        goldBase
      )
    );
    const headMap = tex(sm.color, true),
      headNorm = tex(nm, false);
    headMap.repeat.set(3, 3);
    headNorm.repeat.set(3, 3);
    const headMat = new THREE.MeshPhysicalMaterial(
      Object.assign(
        {
          map: headMap,
          normalMap: headNorm,
          normalScale: new THREE.Vector2(0.7, 0.7),
          color: 0xffffff,
        },
        goldBase
      )
    );
    const smoothMat = new THREE.MeshPhysicalMaterial(
      Object.assign(
        {
          color: new THREE.Color(pal.smooth),
        },
        goldBase,
        {
          roughness: 0.2,
        }
      )
    );
    const finMat = new THREE.MeshPhysicalMaterial(
      Object.assign(
        {
          color: new THREE.Color(pal.fin),
        },
        goldBase,
        {
          roughness: 0.38,
          clearcoat: 0,
          envMapIntensity: 0.9,
          side: THREE.DoubleSide,
        }
      )
    );
    const toothMat = new THREE.MeshPhysicalMaterial({
      color: 0xcdb890,
      roughness: 0.35,
      metalness: 0,
      clearcoat: 0.3,
      envMap: env,
      envMapIntensity: 0.5,
    });
    toothMat.clearcoat = 0;
    toothMat.emissive.setHex(0xff6a1a);
    toothMat.emissiveIntensity = 0;
    const bGeo = new THREE.BufferGeometry();
    const bPos = new Float32Array(N * VP * 3),
      bNor = new Float32Array(N * VP * 3),
      bUv = new Float32Array(N * VP * 2),
      bIdx = [];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < VP; j++) {
        const k = i * VP + j;
        bUv[k * 2] = (i / (N - 1)) * 6;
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
    const radiusAt = (i) => {
      const k = i / (N - 1);
      return (
        SZ *
        1.6 *
        (k < 0.05 ? 0.8 + k * 4 : 1 - Math.pow(k, 1.4) * 0.86) *
        (1 + 0.04 * Math.sin(k * 28))
      );
    };
    const spineGeo = strandGeo(2.2, 0.32, 0.9, 6);
    const spine = new THREE.InstancedMesh(spineGeo, finMat, N * 2);
    spine.frustumCulled = false;
    dragon.add(spine);
    const spineSize = (i) => {
      const k = i / (N - 1);
      return (0.75 + 0.9 * gauss(k, 0.12, 0.07) + 0.6 * gauss(k, 0.48, 0.07)) * (1 - k * 0.5);
    };
    const head = new THREE.Group();
    dragon.add(head);
    const seg = q === 'high' ? 40 : PET ? 18 : 26;
    const skull = new THREE.Mesh(sculptHead(seg), headMat);
    head.add(skull);
    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.42, -0.4);
    head.add(jawPivot);
    const jaw = new THREE.Mesh(sculptJaw(seg), headMat);
    jaw.position.set(0, -0.08, 0);
    jawPivot.add(jaw);
    const mouthIn = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 3.0),
      new THREE.MeshBasicMaterial({
        color: 0x5a0e04,
        side: THREE.DoubleSide,
      })
    );
    mouthIn.rotation.x = Math.PI / 2;
    mouthIn.position.set(0, -0.32, 1.6);
    head.add(mouthIn);
    const throatLight = new THREE.PointLight(0xff6a1a, 0, 10);
    throatLight.position.set(0, -0.4, 1.5);
    const fang = (len, r) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 8), toothMat);
      return m;
    };
    for (let s = -1; s <= 1; s += 2) {
      for (let k = 0; k < 5; k++) {
        const f = fang(0.3, 0.07);
        f.position.set(s * (0.5 - k * 0.05), -0.4, 2.65 - k * 0.42);
        f.rotation.x = Math.PI;
        head.add(f);
      }
      const F = fang(0.8, 0.12);
      F.position.set(s * 0.42, -0.6, 2.95);
      F.rotation.set(Math.PI - 0.15, 0, 0);
      head.add(F);
      for (let k = 0; k < 5; k++) {
        const f = fang(0.28, 0.065);
        f.position.set(s * (0.46 - k * 0.05), 0.12, 2.9 - k * 0.42);
        jawPivot.add(f);
      }
      const F2 = fang(0.5, 0.09);
      F2.position.set(s * 0.35, 0.25, 3.25);
      jawPivot.add(F2);
    }
    const tongue = new THREE.Mesh(
      taperTube(
        [new V3(0, 0, 0.3), new V3(0, 0.05, 1.5), new V3(0, 0.2, 2.6), new V3(0.15, 0.35, 3.4)],
        (u) => 0.2 * (1 - u * 0.7),
        8,
        16,
        0.4
      ),
      new THREE.MeshStandardMaterial({
        color: 0xb0281a,
        roughness: 0.4,
      })
    );
    jawPivot.add(tongue);
    tongue.material.emissive.setHex(0xff5a14);
    tongue.material.emissiveIntensity = 0;
    const mouthCol0 = new THREE.Color(0x5a0e04),
      mouthCol1 = new THREE.Color(0xff7a2a);
    const eyeTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 32, 2, 64, 32, 40);
      g.addColorStop(0, '#fff2a0');
      g.addColorStop(0.35, '#ffb21a');
      g.addColorStop(0.75, '#d25a06');
      g.addColorStop(1, '#3a0c02');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 64);
      x.fillStyle = '#080200';
      x.beginPath();
      x.ellipse(64, 32, 4.5, 26, 0, 0, 6.283);
      x.fill();
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      return t;
    })();
    const eyeMat = new THREE.MeshPhysicalMaterial({
      map: eyeTex,
      emissiveMap: eyeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMap: env,
      envMapIntensity: 0.6,
    });
    if (PET) eyeMat.clearcoat = 0;
    const pupilMat = new THREE.MeshBasicMaterial({
      color: 0x050200,
      visible: false,
    });
    const eyes = [],
      glows = [];
    const glowTex2 = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,80,20,1)');
      g.addColorStop(0.35, 'rgba(255,40,10,0.4)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    for (const s of [-1, 1]) {
      const sock = new THREE.Group();
      sock.scale.set(0.8, 0.66, 1.25);
      sock.position.set(s * 0.74, 0.44, 1.5);
      head.add(sock);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), eyeMat);
      sock.add(e);
      const rest = new V3(s * 0.83, 0, 0.56).normalize();
      e.quaternion.setFromUnitVectors(new V3(1, 0, 0), rest);
      eyes.push({
        e,
        sock,
        rest,
        s,
        cur: rest.clone(),
      });
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), pupilMat);
      pu.scale.set(0.35, 1.5, 0.4);
      pu.position.set(s * 0.98, 0.42, 1.58);
      head.add(pu);
      const gl = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex2,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0,
        })
      );
      gl.scale.set(1.6, 1.6, 1);
      gl.position.set(s * 0.86, 0.44, 1.5);
      head.add(gl);
      glows.push(gl);
      const lid = new THREE.Mesh(
        taperTube(
          [
            new V3(s * 0.45, 0.62, 1.95),
            new V3(s * 0.85, 0.7, 1.45),
            new V3(s * 1.15, 0.8, 0.8),
            new V3(s * 1.35, 1.05, 0.1),
          ],
          (u) => 0.14 * (1 - u * 0.8),
          7,
          14,
          0.6
        ),
        smoothMat
      );
      head.add(lid);
      const nos = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 8),
        new THREE.MeshBasicMaterial({
          color: 0x120400,
        })
      );
      nos.scale.set(1.2, 0.55, 1);
      nos.position.set(s * 0.3, 0.33, 3.02);
      head.add(nos);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.055, 8, 16, 4.6), smoothMat);
      rim.position.set(s * 0.3, 0.34, 3.0);
      rim.rotation.set(-1.25, 0, s > 0 ? 0.9 : 2.25);
      head.add(rim);
      const horn = taperTube(
        [
          new V3(s * 0.5, 0.75, 0.25),
          new V3(s * 0.85, 1.25, -0.9),
          new V3(s * 1.0, 1.65, -2.6),
          new V3(s * 0.95, 2.2, -4.4),
          new V3(s * 0.75, 2.75, -5.6),
        ],
        (u) => 0.24 * Math.pow(1 - u, 0.7) + 0.015,
        9,
        30
      );
      head.add(new THREE.Mesh(horn, smoothMat));
      head.add(
        new THREE.Mesh(
          taperTube(
            [new V3(s * 0.92, 1.4, -1.7), new V3(s * 1.4, 1.9, -2.0), new V3(s * 1.7, 2.4, -2.5)],
            (u) => 0.1 * (1 - u) + 0.01,
            7,
            12
          ),
          smoothMat
        )
      );
      head.add(
        new THREE.Mesh(
          taperTube(
            [
              new V3(s * 0.98, 1.85, -3.4),
              new V3(s * 1.5, 2.35, -3.7),
              new V3(s * 1.65, 2.9, -4.1),
            ],
            (u) => 0.08 * (1 - u) + 0.01,
            7,
            12
          ),
          smoothMat
        )
      );
    }
    const maneParts = [];
    const addStrand = (base, dir, len, r0, curl, flare) => {
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize());
      maneParts.push({
        g: strandGeo(len, r0, curl, 6),
        base: base.clone(),
        q,
        ph: Math.random() * 6,
      });
    };
    for (let k = 0; k < 16; k++) {
      const a = -1.35 + k * (2.7 / 15);
      addStrand(
        new V3(Math.sin(a) * 0.95, 0.15 + Math.cos(a) * 0.75, -0.55 - Math.abs(a) * 0.15),
        new V3(Math.sin(a) * 0.9, Math.cos(a) * 0.55, -1.0),
        2.6 + Math.cos(a) * 1.3,
        0.24,
        0.7,
        1
      );
    }
    for (let k = 0; k < 10; k++) {
      const a = -1.1 + k * (2.2 / 9);
      addStrand(
        new V3(Math.sin(a) * 0.85, Math.cos(a) * 0.6, -1.15),
        new V3(Math.sin(a) * 0.7, Math.cos(a) * 0.45, -1.0),
        2.2 + Math.cos(a) * 0.8,
        0.2,
        0.9,
        1
      );
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        addStrand(
          new V3(s * (1.0 + k * 0.05), -0.25 + k * 0.12, 0.7 - k * 0.45),
          new V3(s * 1.0, -0.15 + k * 0.1, -0.9),
          1.1 + k * 0.2,
          0.13,
          0.6,
          1
        );
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) * 0.18;
      addStrand(
        new V3(a * 1.4, -0.75, 1.6 - Math.abs(a) * 0.6),
        new V3(a * 0.6, -0.9, -0.6),
        1.3 + (3 - Math.abs(k - 3)) * 0.2,
        0.11,
        0.5,
        1
      );
    }
    const maneU = {
      mt: {
        value: 0,
      },
      mr: {
        value: 0,
      },
    };
    const maneMat = finMat.clone();
    maneMat.onBeforeCompile = (sh) => {
      sh.uniforms.mt = maneU.mt;
      sh.uniforms.mr = maneU.mr;
      sh.vertexShader =
        'attribute vec3 aPiv; attribute vec3 aAx; attribute vec3 aAz; attribute float aPh; uniform float mt; uniform float mr;\nvec3 rotA(vec3 v, vec3 k, float a){ return v*cos(a) + cross(k, v)*sin(a) + k*dot(k, v)*(1.0 - cos(a)); }\n' +
        sh.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            '#include <beginnormal_vertex>\nfloat ax_ = sin(mt*2.3 + aPh)*0.06 - mr*0.25, az_ = sin(mt*3.0 + aPh)*0.08;\nobjectNormal = rotA(rotA(objectNormal, aAx, ax_), aAz, az_);'
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ntransformed = rotA(rotA(transformed - aPiv, aAx, ax_), aAz, az_) + aPiv;'
          );
    };
    maneMat.customProgramCacheKey = () => 'dragon3-mane';
    {
      const geos = maneParts.map((p) => {
        const g = p.g.index ? p.g.toNonIndexed() : p.g;
        g.applyQuaternion(p.q);
        g.translate(p.base.x, p.base.y, p.base.z);
        return g;
      });
      const tot = geos.reduce((a, g) => a + g.attributes.position.count, 0);
      const P = new Float32Array(tot * 3),
        Nn = new Float32Array(tot * 3),
        U = new Float32Array(tot * 2),
        Pv = new Float32Array(tot * 3),
        Ax = new Float32Array(tot * 3),
        Az = new Float32Array(tot * 3),
        Ph = new Float32Array(tot);
      let o = 0;
      geos.forEach((g, k) => {
        const c = g.attributes.position.count,
          mp = maneParts[k],
          ax = new V3(1, 0, 0).applyQuaternion(mp.q),
          az = new V3(0, 0, 1).applyQuaternion(mp.q);
        P.set(g.attributes.position.array, o * 3);
        Nn.set(g.attributes.normal.array, o * 3);
        if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
        for (let i = 0; i < c; i++) {
          Pv.set([mp.base.x, mp.base.y, mp.base.z], (o + i) * 3);
          Ax.set([ax.x, ax.y, ax.z], (o + i) * 3);
          Az.set([az.x, az.y, az.z], (o + i) * 3);
          Ph[o + i] = mp.ph;
        }
        o += c;
      });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.BufferAttribute(P, 3));
      mg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
      mg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      mg.setAttribute('aPiv', new THREE.BufferAttribute(Pv, 3));
      mg.setAttribute('aAx', new THREE.BufferAttribute(Ax, 3));
      mg.setAttribute('aAz', new THREE.BufferAttribute(Az, 3));
      mg.setAttribute('aPh', new THREE.BufferAttribute(Ph, 1));
      mg.computeBoundingSphere();
      mg.boundingSphere.radius += 1.5;
      const maneMesh = new THREE.Mesh(mg, maneMat);
      maneMesh.userData.noMerge = true;
      head.add(maneMesh);
    }
    const whiskers = [-1, 1].map((s) => {
      const piv = new THREE.Group();
      piv.position.set(s * 0.4, 0.2, 3.0);
      head.add(piv);
      const m = new THREE.Mesh(
        taperTube(
          [
            new V3(0, 0, 0),
            new V3(s * 0.9, -0.1, -0.1),
            new V3(s * 2.0, -0.5, -0.6),
            new V3(s * 2.8, -1.5, -1.6),
            new V3(s * 2.9, -2.6, -2.8),
            new V3(s * 2.5, -3.4, -3.8),
          ],
          (u) => 0.05 * (1 - u * 0.8),
          6,
          30
        ),
        smoothMat
      );
      piv.add(m);
      return {
        piv,
        s,
      };
    });
    const li = [
      Math.round(N * 0.14),
      Math.round(N * 0.2),
      Math.round(N * 0.48),
      Math.round(N * 0.54),
    ];
    const legGeo = taperTube(
      [new V3(0, 0, 0), new V3(0, -0.9, 0.15), new V3(0, -1.7, 0.6), new V3(0, -2.4, 0.4)],
      (u) => 0.55 * (1 - u * 0.45),
      10,
      16
    );
    const clawGeo = taperTube(
      [new V3(0, 0, 0), new V3(0, -0.15, 0.35), new V3(0, -0.45, 0.6), new V3(0, -0.8, 0.55)],
      (u) => 0.11 * (1 - u) + 0.005,
      7,
      10
    );
    const legs = li.map((idx, k) => {
      const g = new THREE.Group();
      dragon.add(g);
      g.add(new THREE.Mesh(legGeo, headMat));
      for (let b = 0; b < 4; b++) {
        const st = new THREE.Mesh(strandGeo(1.3, 0.14, 0.8, 5), finMat);
        st.position.set(0, -1.0, -0.2);
        st.rotation.set(-2.2 - b * 0.15, 0, (b - 1.5) * 0.35);
        g.add(st);
      }
      const foot = new THREE.Group();
      foot.position.set(0, -2.4, 0.4);
      g.add(foot);
      for (let c = 0; c < 4; c++) {
        const cl = new THREE.Mesh(clawGeo, smoothMat);
        const a = -0.75 + c * 0.5;
        cl.rotation.y = a;
        cl.position.set(Math.sin(a) * 0.28, 0, Math.cos(a) * 0.2);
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
    for (let k = 0; k < 11; k++) {
      const a = (k - 5) * 0.28,
        st = new THREE.Mesh(strandGeo(2.4 - Math.abs(k - 5) * 0.15, 0.2, 0.9, 6), finMat);
      st.rotation.set(-Math.PI / 2 + 0.35 + Math.abs(a) * 0.2, 0, a);
      tail.add(st);
    }
    const pts = Array.from(
        {
          length: N,
        },
        () => new V3()
      ),
      T = pts.map(() => new V3()),
      Nn = pts.map(() => new V3()),
      Bn = pts.map(() => new V3());
    const up = new V3(0, 1, 0),
      tA = new V3(),
      tB = new V3(),
      m4 = new THREE.Matrix4(),
      q4 = new THREE.Quaternion(),
      s3 = new V3(),
      v3 = new V3(),
      lookM = new THREE.Matrix4(),
      lookQ = new THREE.Quaternion(),
      eyeT = new V3(),
      eyeX = new V3(1, 0, 0);
    let roarK = 0;
    const _bk = new V3(),
      _qa = new THREE.Quaternion(),
      _z1 = new V3(0, 0, 1);
    function pose(pathAt, t, seg2, dt) {
      for (let i = 0; i < N; i++) pathAt(t - i * seg2 * (72 / N), pts[i]);
      for (let i = 0; i < N; i++) {
        T[i].subVectors(pts[Math.max(0, i - 1)], pts[Math.min(N - 1, i + 1)]).normalize();
        if (T[i].lengthSq() < 1e-6) T[i].set(0, 0, 1);
      }
      Nn[0].copy(up).addScaledVector(T[0], -up.dot(T[0])).normalize();
      for (let i = 1; i < N; i++) {
        Nn[i]
          .copy(Nn[i - 1])
          .addScaledVector(T[i], -Nn[i - 1].dot(T[i]))
          .normalize();
        Nn[i].lerp(tB.copy(up).addScaledVector(T[i], -up.dot(T[i])).normalize(), 0.08).normalize();
      }
      for (let i = 0; i < N; i++) {
        Bn[i].crossVectors(T[i], Nn[i]).normalize();
        const r = radiusAt(i),
          p = pts[i];
        for (let j = 0; j < VP; j++) {
          const a = (j / RAD) * Math.PI * 2,
            ca = Math.cos(a),
            sa = Math.sin(a),
            k = (i * VP + j) * 3;
          const dx = Nn[i].x * ca + Bn[i].x * sa,
            dy = Nn[i].y * ca + Bn[i].y * sa,
            dz = Nn[i].z * ca + Bn[i].z * sa;
          const belly = Math.max(0, -ca),
            rr = r * (1 - 0.12 * belly * belly);
          bPos[k] = p.x + dx * rr;
          bPos[k + 1] = p.y + dy * rr;
          bPos[k + 2] = p.z + dz * rr;
          bNor[k] = dx;
          bNor[k + 1] = dy;
          bNor[k + 2] = dz;
        }
        for (const side of [0, 1]) {
          const ii = i * 2 + side;
          if (i % 2 === side && i > 3 && i < N - 5) {
            const sd = side ? 0.18 : -0.18;
            v3.copy(p)
              .addScaledVector(Nn[i], r * 0.85)
              .addScaledVector(Bn[i], r * sd);
            tA.copy(Nn[i])
              .addScaledVector(Bn[i], sd * 1.2)
              .addScaledVector(T[i], -0.55)
              .normalize();
            q4.setFromUnitVectors(up, tA);
            const zAx = tB.set(0, 0, 1).applyQuaternion(q4);
            const back = tB.copy(T[i]).negate();
            const ang = Math.atan2(_bk.copy(back).cross(zAx).dot(tA), back.dot(zAx));
            q4.premultiply(_qa.setFromAxisAngle(tA, ang + Math.PI));
            const sz = spineSize(i) * r * 0.55;
            s3.set(sz, sz, sz);
            m4.compose(v3, q4, s3);
            spine.setMatrixAt(ii, m4);
          } else {
            m4.makeScale(0, 0, 0);
            spine.setMatrixAt(ii, m4);
          }
        }
      }
      bGeo.attributes.position.needsUpdate = true;
      bGeo.attributes.normal.needsUpdate = true;
      spine.instanceMatrix.needsUpdate = true;
      bGeo.computeVertexNormals();
      head.position.copy(pts[0]);
      head.scale.setScalar(1.15 * SZ);
      tA.subVectors(pts[0], pts[2]).normalize();
      if (tA.lengthSq() < 1e-6) tA.set(0, 0, 1);
      m4.lookAt(v3.set(0, 0, 0), tA, Nn[0]);
      head.quaternion.setFromRotationMatrix(m4);
      head.rotateY(Math.PI);
      if (api.look && api.stare > 0.01) {
        lookM.lookAt(api.look, head.position, up);
        lookQ.setFromRotationMatrix(lookM);
        head.quaternion.slerp(lookQ, Math.min(0.92, api.stare));
      }
      if (api.look) {
        head.updateMatrixWorld(true);
        eyes.forEach((E) => {
          E.sock.worldToLocal(eyeT.copy(api.look)).normalize();
          const ang = E.rest.angleTo(eyeT),
            MAX = 0.75;
          if (ang > MAX) eyeT.lerpVectors(E.rest, eyeT, MAX / ang).normalize();
          E.cur.lerp(eyeT, Math.min(1, dt * 8)).normalize();
          E.e.quaternion.setFromUnitVectors(eyeX, E.cur);
        });
      }
      roarK = Math.max(0, roarK - dt * 0.55);
      const open = Math.max(api.open + 0.05 * Math.sin(t * 2), roarK * 0.95);
      jawPivot.rotation.x = Math.min(0.7, open);
      throatLight.intensity = open * 1.5 + roarK * 2;
      {
        const mg = Math.min(1, throatLight.intensity / 2.6);
        toothMat.emissiveIntensity = mg * 0.55;
        tongue.material.emissiveIntensity = mg * 0.7;
        mouthIn.material.color.copy(mouthCol0).lerp(mouthCol1, mg * 0.75);
      }
      const rage = Math.max(roarK, api.rage || 0);
      eyeMat.emissive.setRGB(1, 1 - 0.92 * rage, 1 - 0.98 * rage);
      eyeMat.emissiveIntensity = 0.35 + rage * 2.2;
      glows.forEach((g) => {
        g.material.opacity = Math.max(0.004, rage * 0.95);
        g.scale.setScalar(1.6 + rage * 1.8);
      });
      maneU.mt.value = t % 1000;
      maneU.mr.value = roarK;
      whiskers.forEach(({ piv, s }) => {
        piv.rotation.y = s * Math.sin(t * 2.2) * 0.18;
        piv.rotation.x = Math.sin(t * 2.7 + s) * 0.16;
      });
      legs.forEach((L) => {
        const p = pts[L.idx];
        L.g.position.copy(p);
        tA.subVectors(pts[L.idx - 1], pts[L.idx + 1]).normalize();
        L.g.quaternion.setFromUnitVectors(_z1, tA);
        L.g.rotateZ(L.side * 0.85);
        L.g.rotateX(Math.sin(t * 3.5 + L.idx) * 0.4);
        L.g.scale.setScalar(radiusAt(L.idx) * 0.62);
      });
      tail.position.copy(pts[N - 1]);
      tA.subVectors(pts[N - 3], pts[N - 1]).normalize();
      tail.quaternion.setFromUnitVectors(_z1, tA);
      tail.rotateX(Math.PI / 2);
      tail.scale.setScalar(1.1 * SZ);
    }
    mergeStatic(head);
    mergeStatic(jawPivot);
    legs.forEach((L) =>
      mergeStatic(L.g, {
        recursive: true,
      })
    );
    mergeStatic(tail);
    const api = {
      group: dragon,
      head,
      pts,
      pose,
      open: 0.1,
      look: null,
      stare: 0,
      rage: 0,
      roar() {
        roarK = 1.25;
      },
      mouth(out) {
        return out
          .set(0, -0.35, 3.4)
          .applyQuaternion(head.quaternion)
          .multiplyScalar(head.scale.x)
          .add(head.position);
      },
    };
    return api;
  }
  window.buildDragon3 = buildDragon3;
  window.DRAGON3_PAL = {
    gold: {
      base: '#d9a020',
      hi: '#fff6cc',
      mid: '#f6c444',
      lo: '#8a5a0a',
      line: 'rgba(90,50,0,0.6)',
      belly1: '#fff0b8',
      belly2: '#f0c860',
      smooth: 0xf2bc58,
      fin: 0xd98a26,
    },
    red: {
      base: '#a01810',
      hi: '#ffc0a0',
      mid: '#e03a20',
      lo: '#5a0804',
      line: 'rgba(40,0,0,0.6)',
      belly1: '#ffd890',
      belly2: '#e0a040',
      smooth: 0xffc860,
      fin: 0xffb040,
    },
  };
})();
