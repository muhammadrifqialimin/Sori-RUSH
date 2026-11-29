const _eu = new THREE.Euler();
const GLSL_NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0 - 2.0*f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
#ifdef LOWQ
#define FBM_N 3
#else
#define FBM_N 5
#endif
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i=0;i<FBM_N;i++){ v += a*vnoise(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
float fbm3(vec2 p){ float v = 0.0, a = 0.5; for (int i=0;i<3;i++){ v += a*vnoise(p); p = p*2.07 + vec2(5.1, 1.3); a *= 0.5; } return v; }
`;
const GLSL_BAKE =
  GLSL_NOISE +
  `
float vnP(vec2 p, float P){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0 - 2.0*f);
  return mix(mix(h21(mod(i, P)), h21(mod(i + vec2(1.0, 0.0), P)), u.x), mix(h21(mod(i + vec2(0.0, 1.0), P)), h21(mod(i + vec2(1.0, 1.0), P)), u.x), u.y); }
float fbmP(vec2 p, float P, int n){ float v = 0.0, a = 0.5; for (int i=0;i<5;i++){ if (i >= n) break; v += a*vnP(p, P); p = p*2.0 + vec2(17.0, 31.0); P *= 2.0; a *= 0.5; } return v; }
float h31(vec3 p){ p = fract(p*vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 u = f*f*(3.0 - 2.0*f);
  float a = mix(mix(h31(i), h31(i + vec3(1,0,0)), u.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), u.x), u.y);
  float b = mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), u.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), u.x), u.y); return mix(a, b, u.z); }
float fbm3d(vec3 p){ float v = 0.0, a = 0.5; for (int i=0;i<5;i++){ v += a*vn3(p); p = p*2.03 + vec3(1.7, 9.2, 4.1); a *= 0.5; } return v; }
`;
const BAKE_CACHE = new Map();
function bakeTex(w, h, body) {
  if (window.__ultra3d) {
    const f = Math.min(2, 2048 / Math.max(w, h));
    w = Math.round(w * f);
    h = Math.round(h * f);
  }
  const key = w + 'x' + h + body,
    hit = BAKE_CACHE.get(key);
  if (hit && hit.r === window.BG3D_R) return hit.t;
  const t = bakeTex0(w, h, body);
  BAKE_CACHE.set(key, {
    r: window.BG3D_R,
    t,
  });
  return t;
}
function bakeTex0(w, h, body) {
  const r = window.BG3D_R,
    rt = new THREE.WebGLRenderTarget(w, h, {
      depthBuffer: false,
    });
  rt.texture.wrapS = rt.texture.wrapT = THREE.RepeatWrapping;
  rt.texture.generateMipmaps = true;
  rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const sc = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: GLSL_BAKE + 'varying vec2 vUv;\n' + body,
    })
  );
  sc.add(m);
  const prev = r.getRenderTarget();
  r.setRenderTarget(rt);
  r.render(sc, cam);
  r.setRenderTarget(prev);
  m.geometry.dispose();
  m.material.dispose();
  return rt.texture;
}
function lowq(scene, q) {
  if (q === 'high') return;
  scene.traverse((o) => {
    const m = o.material;
    if (m && m.isShaderMaterial && /fbm/.test(m.fragmentShader)) {
      m.defines = Object.assign({}, m.defines, {
        LOWQ: 1,
      });
      m.needsUpdate = true;
    }
  });
}
const VS_WORLD =
  'varying vec3 vW; varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }';
function fresnelMat(color, power, strength, opts) {
  return new THREE.ShaderMaterial(
    Object.assign(
      {
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          col: {
            value: new THREE.Color(color),
          },
          pw: {
            value: power,
          },
          k: {
            value: strength,
          },
        },
        vertexShader: VS_WORLD,
        fragmentShader:
          'uniform vec3 col; uniform float pw, k; varying vec3 vW; varying vec3 vN; void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), v)), pw); gl_FragColor = vec4(col*f*k, 1.0); }',
      },
      opts || {}
    )
  );
}
function chineseRoof(w, d, lift, mat, trimMat, lo) {
  const g = new THREE.Group(),
    segX = lo ? 16 : 40,
    segZ = lo ? 4 : 8;
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      ux = Math.abs(x) / (w / 2),
      uz = Math.abs(z) / (d / 2);
    p.setY(
      i,
      (1 - uz) * d * 0.32 +
        Math.pow(ux, 3.2) * lift +
        Math.pow(uz, 2) * Math.pow(ux, 4) * lift * 0.35 -
        uz * uz * d * 0.05
    );
  }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mat));
  if (!chineseRoof.under)
    chineseRoof.under = new THREE.MeshStandardMaterial({
      color: 0x3a0a06,
      roughness: 0.9,
      side: THREE.BackSide,
    });
  const under = new THREE.Mesh(geo, chineseRoof.under);
  under.position.y = -0.25;
  g.add(under);
  if (trimMat) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, d * 0.08, d * 0.1), trimMat);
    ridge.position.y = d * 0.32 + d * 0.03;
    g.add(ridge);
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(
        new THREE.TorusGeometry(d * 0.09, d * 0.025, 6, 12, Math.PI * 1.4),
        trimMat
      );
      c.position.set(s * w * 0.43, d * 0.32 + d * 0.1, 0);
      c.rotation.set(0, 0, s > 0 ? -0.6 : Math.PI + 0.6);
      g.add(c);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(d * 0.045, 8, 6), trimMat);
      tip.position.set((s * w) / 2, lift + d * 0.02, d / 2);
      g.add(tip);
      const tip2 = tip.clone();
      tip2.position.z = -d / 2;
      g.add(tip2);
    }
  }
  return g;
}
function tileTex(base, line) {
  const t = canvasTex(128, 64, (x, w, h) => {
    x.fillStyle = base;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 8) {
      const g = x.createLinearGradient(i, 0, i + 8, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.45)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0.35)');
      x.fillStyle = g;
      x.fillRect(i, 0, 8, h);
    }
    x.fillStyle = line;
    for (let y = 0; y < h; y += 8) x.fillRect(0, y, w, 1);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function partSections(scene) {
  let i0 = 0,
    cur = null;
  return (name) => {
    if (cur)
      for (let i = i0; i < scene.children.length; i++) {
        const o = scene.children[i];
        if (!o.userData.part) o.userData.part = cur;
      }
    i0 = scene.children.length;
    cur = name;
  };
}
SCENES.dragon = function (th, q) {
  const scene = new THREE.Scene(),
    env = [];
  const __S = partSections(scene);
  __S('Langit');
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(500, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        skyN: {
          value: bakeTex(
            1024,
            512,
            'void main(){ float a = vUv.x*6.2831853, y = vUv.y*1.1 - 0.1; gl_FragColor = vec4(fbm3d(vec3(cos(a)*1.92, sin(a)*1.92, y*13.0)), 0.0, 0.0, 1.0); }'
          ),
        },
        top: {
          value: new THREE.Color('#1a0202'),
        },
        bot: {
          value: new THREE.Color('#6a1606'),
        },
        time: {
          value: 0,
        },
        moonDir: {
          value: new THREE.Vector3(-38, 56, -230).normalize(),
        },
      },
      vertexShader:
        'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
      fragmentShader:
        GLSL_NOISE +
        `uniform vec3 top, bot, moonDir; uniform float time; uniform sampler2D skyN; varying vec3 vP;
      void main(){ float y = vP.y; float k = clamp(y*1.6 + 0.15, 0.0, 1.0); vec3 c = mix(bot, top, k);
        vec2 uv = vec2(atan(vP.x, -vP.z)*1.6, y*5.0);
        float cl = texture2D(skyN, vec2(atan(vP.x, -vP.z)/6.2831853 + 0.5 + time*0.0012, (y + 0.1)/1.1)).r; float band = smoothstep(0.02, 0.35, y)*smoothstep(0.75, 0.25, y);
        c += vec3(1.0, 0.45, 0.22)*smoothstep(0.5, 0.85, cl)*band*0.35;
        c *= 1.0 - smoothstep(0.55, 0.9, cl)*band*0.25;
        float m = max(dot(vP, moonDir), 0.0); c += vec3(1.0, 0.55, 0.22)*pow(m, 24.0)*0.55 + vec3(1.0, 0.35, 0.15)*pow(m, 4.0)*0.12;
        c += vec3(1.0, 0.5, 0.25)*exp(-abs(y - 0.02)*22.0)*0.22;
        float st = step(0.9965, h21(floor(uv*vec2(60.0, 40.0)))) * smoothstep(0.2, 0.6, y); c += vec3(1.0, 0.9, 0.8)*st*(0.5 + 0.5*sin(time*3.0 + uv.x*40.0));
        gl_FragColor = vec4(c, 1.0); }`,
    })
  );
  sky.renderOrder = -10;
  scene.add(sky);
  env.push(sky);
  scene.background = new THREE.Color(0x1a0202);
  scene.fog = new THREE.Fog(0x3a0804, 70, 300);
  const camera = new THREE.PerspectiveCamera(60, W / H, 1, 900);
  camera.position.set(0, 10, 22);
  const hemi = new THREE.HemisphereLight(0xffc27a, 0x2a0505, 0.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd9a0, 1.6);
  sun.position.set(-20, 40, 30);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xff4020, 0.9);
  rim.position.set(30, 10, -40);
  scene.add(rim);
  const add = (o, isEnv = true) => {
    scene.add(o);
    if (isEnv) env.push(o);
    return o;
  };
  const rnd = mulberry32(11);
  __S('Bulan');
  const moonPos = new THREE.Vector3(-38, 56, -230);
  const moon = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(16, 48, 32),
      new THREE.ShaderMaterial({
        fog: false,
        uniforms: {},
        vertexShader: VS_WORLD,
        fragmentShader:
          GLSL_NOISE +
          `varying vec3 vW; varying vec3 vN; varying vec2 vUv; void main(){ vec3 v = normalize(cameraPosition - vW); float mu = max(dot(normalize(vN), v), 0.0);
      float n = fbm(vUv*vec2(9.0, 5.0)); float cr = smoothstep(0.55, 0.75, fbm(vUv*vec2(22.0, 12.0) + 3.0));
      vec3 c = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.86, 0.6), n) * (0.75 + 0.25*mu) - cr*0.12;
      c *= 0.55 + 0.45*pow(mu, 0.5); gl_FragColor = vec4(c*1.25, 1.0); }`,
      })
    )
  );
  moon.position.copy(moonPos);
  const moonHalo = add(
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: canvasTex(256, 256, (x) => {
          x.strokeStyle = 'rgba(255,200,130,0.55)';
          x.lineWidth = 2;
          x.beginPath();
          x.arc(128, 128, 96, 0, 7);
          x.stroke();
          const g = x.createRadialGradient(128, 128, 70, 128, 128, 128);
          g.addColorStop(0, 'rgba(255,150,80,0)');
          g.addColorStop(0.55, 'rgba(255,150,80,0.18)');
          g.addColorStop(1, 'rgba(255,120,60,0)');
          x.fillStyle = g;
          x.fillRect(0, 0, 256, 256);
        }),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    )
  );
  moonHalo.scale.set(70, 70, 1);
  moonHalo.position.copy(moonPos);
  const moonGlow = add(
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex('rgba(255,170,80,0.9)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    )
  );
  moonGlow.scale.set(110, 110, 1);
  moonGlow.position.copy(moonPos);
  __S('Gunung & kabut');
  const mtns = [];
  [
    [0x4a0c08, -260, 52],
    [0x320805, -200, 40],
    [0x210403, -150, 28],
  ].forEach(([col, z, hmax], L) => {
    const sh = new THREE.Shape();
    sh.moveTo(-360, -5);
    for (let x = -360; x <= 360; x += 8) {
      const n =
        Math.sin(x * 0.018 + L * 2.1) * 0.5 +
        Math.sin(x * 0.051 + L) * 0.3 +
        Math.sin(x * 0.13 + L * 5) * 0.12;
      sh.lineTo(x, 4 + Math.pow(Math.max(0, n + 0.45), 1.6) * hmax * (Math.abs(x) < 30 ? 0.3 : 1));
    }
    sh.lineTo(360, -5);
    sh.closePath();
    const sg = new THREE.ShapeGeometry(sh),
      sp2 = sg.attributes.position,
      cc = new THREE.Color(col),
      hi = new THREE.Color(col).lerp(new THREE.Color('#ff7a3a'), 0.35 - L * 0.08),
      vc = [];
    for (let i = 0; i < sp2.count; i++) {
      const yy = sp2.getY(i);
      const c2 = hi.clone().lerp(cc, Math.min(1, yy / (hmax * 0.7)));
      vc.push(c2.r, c2.g, c2.b);
    }
    sg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3));
    const m = add(
      new THREE.Mesh(
        sg,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
        })
      )
    );
    m.position.z = z;
    mtns.push(m);
    const mist = add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(760, 26),
        new THREE.MeshBasicMaterial({
          map: canvasTex(4, 64, (x) => {
            const g = x.createLinearGradient(0, 0, 0, 64);
            g.addColorStop(0, 'rgba(255,120,70,0)');
            g.addColorStop(0.7, 'rgba(255,120,70,0.3)');
            g.addColorStop(1, 'rgba(255,140,90,0.05)');
            x.fillStyle = g;
            x.fillRect(0, 0, 4, 64);
          }),
          transparent: true,
          depthWrite: false,
          fog: false,
        })
      )
    );
    mist.position.set(0, 9, z + 6);
    mtns.push(mist);
  });
  __S('Lautan awan');
  const seaN = bakeTex(
    512,
    512,
    'void main(){ gl_FragColor = vec4(fbmP(vUv*16.0, 16.0, 5), fbmP(vUv*16.0, 16.0, 3), vnP(vUv*32.0, 32.0), 1.0); }'
  );
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      time: {
        value: 0,
      },
      gold: {
        value: 0,
      },
      red: {
        value: 0,
      },
      seaN: {
        value: seaN,
      },
    },
    fog: false,
    extensions: {
      derivatives: true,
    },
    vertexShader:
      'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader:
      GLSL_NOISE +
      `uniform float time, gold, red; uniform sampler2D seaN; varying vec3 vW;
      float H(vec2 q){ return texture2D(seaN, (q*0.035 + vec2(time*0.01, time*0.018))/16.0).r*0.6 + texture2D(seaN, (q*0.11 - vec2(time*0.025, 0.0))/16.0).g*0.3 + texture2D(seaN, (q*0.45 + time*0.05)/32.0).b*0.1; }
      void main(){ vec2 q = vW.xz; float h = H(q); vec3 sp = vec3(vW.x, h*21.0, vW.z);
        vec3 nrm = normalize(cross(dFdx(sp), dFdy(sp))); if (nrm.y < 0.0) nrm = -nrm; vec3 L = normalize(vec3(-0.25, 0.45, -1.0));
        float dif = clamp(dot(nrm, L)*0.8 + 0.25, 0.0, 1.2), rim = pow(1.0 - nrm.y, 2.0);
        vec3 lo = vec3(0.09, 0.015, 0.012), hi = mix(vec3(1.0, 0.42, 0.22), vec3(1.0, 0.75, 0.35), gold);
        vec3 c = mix(lo, hi*(0.35 + 0.65*dif), smoothstep(0.3, 0.8, h)); c += hi*rim*0.25*smoothstep(0.4, 0.7, h);
        c = mix(c, c*vec3(1.25, 0.3, 0.25), red);
        float d = length(vW.xz - vec2(0.0, 20.0)); float f = smoothstep(140.0, 420.0, d);
        c = mix(c, vec3(0.5, 0.13, 0.06) + gold*vec3(0.45, 0.25, 0.05), f);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sea = add(new THREE.Mesh(new THREE.PlaneGeometry(900, 900), seaMat));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -1;
  __S('Awan');
  const cloudTex = canvasTex(256, 128, (x) => {
    for (let k = 0; k < 7; k++) {
      const cx = 50 + k * 26,
        cy = 66 - Math.sin(k * 1.3) * 10,
        g = x.createRadialGradient(cx, cy, 0, cx, cy, 40);
      g.addColorStop(0, 'rgba(255,150,100,0.5)');
      g.addColorStop(0.6, 'rgba(200,70,40,0.2)');
      g.addColorStop(1, 'rgba(120,20,20,0)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, 40, 0, 7);
      x.fill();
    }
  });
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    const s = add(
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: cloudTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.7,
        })
      )
    );
    s.scale.set(72 + rnd() * 48, 31 + rnd() * 14, 1);
    s.position.set(-170 + rnd() * 340, 20 + rnd() * 40, -170 - rnd() * 70);
    s.userData.v = 1.5 + rnd() * 2.5;
    clouds.push(s);
  }
  __S('Gapura kuil');
  const lacq = canvasTex(64, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#5a0804');
    g.addColorStop(0.35, '#d01c10');
    g.addColorStop(0.55, '#ff3a22');
    g.addColorStop(0.75, '#b01408');
    g.addColorStop(1, '#4a0603');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) {
      x.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.05})`;
      x.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2);
    }
  });
  const red = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lacq,
    roughness: 0.32,
    metalness: 0.05,
    emissive: 0x2a0000,
  });
  const roofTex = tileTex('#3a1a14', 'rgba(0,0,0,0.5)');
  roofTex.repeat.set(10, 2);
  const roof = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roofTex,
    roughness: 0.55,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xffc94a,
    metalness: 0.9,
    roughness: 0.25,
    emissive: 0x3a2000,
    envMap: goldEnv(),
    envMapIntensity: 1.2,
  });
  const stone = new THREE.MeshStandardMaterial({
    color: 0x6a5a52,
    roughness: 0.85,
  });
  const jade = new THREE.MeshStandardMaterial({
    color: 0x2f8a68,
    roughness: 0.35,
    metalness: 0.1,
    emissive: 0x062a1e,
  });
  const winMat = new THREE.MeshBasicMaterial({
    color: 0xffb050,
  });
  const gate = new THREE.Group();
  add(gate);
  const GZ = -160,
    GW = 60,
    BOT = 12.5,
    BMAXH = 24,
    GH = BOT + BMAXH + 3.6;
  const pillar = (x, h, r) => {
    const pts = [
      new THREE.Vector2(r * 1.25, 0),
      new THREE.Vector2(r * 1.25, 0.8),
      new THREE.Vector2(r, 1.2),
      new THREE.Vector2(r, h - 2),
      new THREE.Vector2(r * 1.18, h - 1.6),
      new THREE.Vector2(r * 1.18, h),
    ];
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), red);
    m.position.x = x;
    gate.add(m);
    for (const yy of [1.6, h - 2.4, h * 0.55]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, 0.22, 6, 24), goldTrim);
      band.rotation.x = Math.PI / 2;
      band.position.set(x, yy, 0);
      gate.add(band);
    }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.1, r * 2.5, 3.2, 8), stone);
    base.position.set(x, 1.6, 0);
    gate.add(base);
    const lion = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 10, 8), goldTrim);
    lion.position.set(x, 3.8, r * 1.4);
    lion.scale.set(1, 0.8, 1);
    gate.add(lion);
  };
  for (const sx of [-1, 1]) {
    pillar((sx * GW) / 2, GH, 1.6);
    pillar(sx * (GW / 2 + 13), GH - 9, 1.2);
  }
  const beamY = GH + 1.5;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(GW + 6, 3, 3), red);
  beam.position.y = beamY;
  gate.add(beam);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(GW + 2, 1.4, 2.4), red);
  beam2.position.y = beamY - 5;
  gate.add(beam2);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(GW - 2, 2.6, 2.6), jade);
  panel.position.y = beamY - 2.6;
  gate.add(panel);
  for (const yy of [beamY - 1.25, beamY - 3.95]) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(GW, 0.3, 2.8), goldTrim);
    tr.position.y = yy;
    gate.add(tr);
  }
  for (let k = 0; k < 14; k++) {
    const coin = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.18, 6, 16), goldTrim);
    coin.position.set(-GW / 2 + 5 + (k * (GW - 10)) / 13, beamY - 2.6, 1.35);
    gate.add(coin);
  }
  for (let k = 0; k < 24; k++) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 3.6), k % 2 ? goldTrim : red);
    br.position.set(-GW / 2 - 1 + (k * (GW + 2)) / 23, beamY + 2, 0);
    gate.add(br);
  }
  const mainRoof = chineseRoof(GW + 22, 11, 6, roof, goldTrim);
  mainRoof.position.y = beamY + 2.6;
  gate.add(mainRoof);
  for (const sx of [-1, 1]) {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(13, 2.2, 2.4), red);
    sb.position.set(sx * (GW / 2 + 6.5), GH - 9 + 0.6, 0);
    gate.add(sb);
    const sr = chineseRoof(19, 8, 3.6, roof, goldTrim);
    sr.position.set(sx * (GW / 2 + 6.5), GH - 9 + 1.7, 0);
    gate.add(sr);
  }
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 4.4),
    new THREE.MeshStandardMaterial({
      map: canvasTex(256, 112, (x, w, h) => {
        x.fillStyle = '#1a0a04';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#ffd36a';
        x.lineWidth = 8;
        x.strokeRect(6, 6, w - 12, h - 12);
        x.lineWidth = 2;
        x.strokeRect(18, 18, w - 36, h - 36);
        const g = x.createLinearGradient(0, 20, 0, h - 20);
        g.addColorStop(0, '#fff2c0');
        g.addColorStop(0.5, '#ffbe3a');
        g.addColorStop(1, '#a8640c');
        x.fillStyle = g;
        x.font = 'bold 70px serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('龍 門', w / 2, h / 2 + 4);
      }),
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
      emissiveMap: null,
      roughness: 0.4,
      metalness: 0.4,
    })
  );
  plaque.material.emissiveMap = plaque.material.map;
  plaque.position.set(0, beamY + 6.2, 5.8);
  gate.add(plaque);
  [
    ['福', '壽', '龍'],
    ['樂', '聲', '鳳'],
  ].forEach((chars, i) => {
    const sx = i ? 1 : -1;
    const cp = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 13),
      new THREE.MeshBasicMaterial({
        map: canvasTex(64, 352, (x, w, h) => {
          x.fillStyle = '#9a0e06';
          x.fillRect(0, 0, w, h);
          x.strokeStyle = '#ffcc55';
          x.lineWidth = 4;
          x.strokeRect(3, 3, w - 6, h - 6);
          x.fillStyle = '#ffd36a';
          x.font = 'bold 50px serif';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          chars.forEach((ch, k) => x.fillText(ch, w / 2, 60 + k * 115));
        }),
      })
    );
    cp.position.set(sx * (GW / 2), BOT + 4, 1.7);
    gate.add(cp);
  });
  gate.position.set(0, 0, GZ);
  mergeStatic(gate, {
    recursive: true,
  });
  __S('Lampion gapura');
  const lantMat = new THREE.MeshStandardMaterial({
    color: 0xff2a14,
    emissive: 0xff2008,
    emissiveIntensity: 1.6,
    roughness: 0.6,
  });
  const ribbed = (() => {
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI;
      pts.push(new THREE.Vector2(Math.sin(a) * 2.4, -Math.cos(a) * 3));
    }
    return new THREE.LatheGeometry(pts, 24);
  })();
  const rp3 = ribbed.attributes.position;
  for (let i = 0; i < rp3.count; i++) {
    const ang = Math.atan2(rp3.getZ(i), rp3.getX(i)),
      f = 1 + 0.05 * Math.cos(ang * 12);
    rp3.setX(i, rp3.getX(i) * f);
    rp3.setZ(i, rp3.getZ(i) * f);
  }
  ribbed.computeVertexNormals();
  const gateLanterns = [-1, 1].map((sx) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ribbed, lantMat));
    for (const yy of [3, -3]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.6, 12), goldTrim);
      c.position.y = yy;
      g.add(c);
    }
    const tas = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.5, 3.4, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffc040,
        emissive: 0x502000,
      })
    );
    tas.position.y = -4.8;
    g.add(tas);
    const gl = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex('rgba(255,80,30,0.9)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    gl.scale.set(16, 16, 1);
    g.add(gl);
    g.position.set(sx * (GW / 2 + 9), beamY - 8, GZ + 2);
    add(g);
    g.userData.gl = gl;
    return g;
  });
  __S('Pagoda');
  [
    [-72, -205, 0.9],
    [76, -215, 0.85],
    [-140, -245, 0.8],
    [140, -250, 0.75],
  ].forEach(([x, z, s]) => {
    const pg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(13 * s, 14 * s, 3 * s, 8), stone);
    base.position.y = 1.5 * s;
    pg.add(base);
    for (let k = 0; k < 5; k++) {
      const w = (16 - k * 2.4) * s,
        y = 3 * s + k * 9 * s;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.45, 7 * s, 8), red);
      body.position.y = y + 3.5 * s;
      pg.add(body);
      const bal = new THREE.Mesh(new THREE.TorusGeometry(w * 0.5, 0.25 * s, 4, 16), goldTrim);
      bal.rotation.x = Math.PI / 2;
      bal.position.y = y + 0.6 * s;
      pg.add(bal);
      for (const rot of [0, Math.PI / 2]) {
        const r = chineseRoof(w * 1.5, w * 1.1, 2.2 * s, roof, null, true);
        r.position.y = y + 7 * s;
        r.rotation.y = rot;
        pg.add(r);
      }
      for (let a = 0; a < 4; a++) {
        const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * s, 3 * s), winMat);
        const ang = (a * Math.PI) / 2;
        wn.position.set(Math.sin(ang) * w * 0.44, y + 3.5 * s, Math.cos(ang) * w * 0.44);
        wn.rotation.y = ang;
        pg.add(wn);
      }
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 9 * s, 8), goldTrim);
    spire.position.y = 3 * s + 5 * 9 * s + 4 * s;
    pg.add(spire);
    pg.position.set(x, 0, z);
    add(pg);
    mergeStatic(pg, {
      recursive: true,
    });
  });
  __S('Gulungan papan video');
  const BW = 43,
    BH = BMAXH,
    BY = BOT + BH / 2;
  const board = makeBoard(BW, BH, (x, w, h, info) => {
    const t = performance.now() / 1000;
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a0603');
    g.addColorStop(1, '#1a0201');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffcc55';
    x.lineWidth = 3;
    x.strokeRect(6, 6, w - 12, h - 12);
    x.lineWidth = 1;
    x.strokeRect(11, 11, w - 22, h - 22);
    for (let i = 0; i < 24; i++) {
      const v = eqVal(info, 2 + i * 2, t),
        bh = v * (h - 40);
      const gg = x.createLinearGradient(0, h - 18 - bh, 0, h - 18);
      gg.addColorStop(0, '#fff3b0');
      gg.addColorStop(1, '#d58a12');
      x.fillStyle = gg;
      x.fillRect(22 + (i * (w - 44)) / 24, h - 18 - bh, (w - 44) / 24 - 2, bh);
    }
    x.globalAlpha = 0.85;
    x.fillStyle = '#ffdd77';
    x.font = "28px 'Do Hyeon', sans-serif";
    x.textAlign = 'center';
    x.fillText('소리RUSH', w / 2, 40);
    x.globalAlpha = 1;
  });
  const scroll = new THREE.Group();
  scroll.add(board.group);
  const backing = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x7a0e08,
      roughness: 0.8,
      emissive: 0x200000,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 8,
    })
  );
  backing.position.z = -0.4;
  scroll.add(backing);
  const rodT = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 12), goldTrim),
    rodB = rodT.clone();
  rodT.rotation.z = rodB.rotation.z = Math.PI / 2;
  scroll.add(rodT, rodB);
  const knobs = [0, 1, 2, 3].map(() => {
    const k = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), goldTrim);
    scroll.add(k);
    return k;
  });
  const cords = [-1, 1].map(() => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 6), goldTrim);
    scroll.add(c);
    return c;
  });
  function layoutScroll() {
    const w = board.w,
      h = board.h;
    backing.scale.set(w + 3, h + 3, 1);
    rodT.scale.y = rodB.scale.y = w + 6;
    rodT.position.y = h / 2 + 1.6;
    rodB.position.y = -h / 2 - 1.6;
    knobs.forEach((k, i) =>
      k.position.set((i % 2 ? 1 : -1) * (w / 2 + 3.4), i < 2 ? h / 2 + 1.6 : -h / 2 - 1.6, 0)
    );
    const top = BOT + h + 1.6,
      L = Math.max(0.5, beamY - 1.5 - top);
    cords.forEach((c, i) => {
      c.scale.y = L / 6;
      c.position.set((i ? 1 : -1) * (w / 2 - 4), h / 2 + 1.6 + L / 2, -0.3);
    });
    scroll.position.set(0, BOT + h / 2, GZ + 1.5);
    BC.set(0, BOT + h / 2, GZ + 4);
  }
  const BC = new THREE.Vector3(0, BY, GZ + 4);
  board.group.userData.onFit = layoutScroll;
  layoutScroll();
  add(scroll);
  __S('Lampion terbang');
  const lanternMat = new THREE.MeshBasicMaterial({
    map: canvasTex(16, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#c0281a');
      g.addColorStop(0.5, '#ff7a30');
      g.addColorStop(1, '#ffe8a0');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(120,10,0,0.5)';
      for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h);
    }),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const kongGeo = new THREE.CylinderGeometry(1.15, 0.8, 2.3, 10, 1, true);
  const lanternGlow = glowTex('rgba(255,90,40,0.9)');
  const lanterns = [];
  const LN = q === 'high' ? 40 : 22;
  const lantGeo = (() => {
    const tmp = new THREE.Group();
    tmp.add(new THREE.Mesh(kongGeo, lanternMat));
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1.15, 10), lanternMat);
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = 1.15;
    tmp.add(cap);
    mergeStatic(tmp);
    return tmp.children[0].geometry;
  })();
  const lantBody = new THREE.InstancedMesh(lantGeo, lanternMat, LN);
  const lantOp = new THREE.InstancedBufferAttribute(new Float32Array(LN).fill(1), 1).setUsage(
    THREE.DynamicDrawUsage
  );
  const lantGlowGeo = new THREE.PlaneGeometry(1, 1);
  lantGlowGeo.setAttribute('aOp', lantOp);
  const lantGlowMat = new THREE.MeshBasicMaterial({
    map: lanternGlow,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  lantGlowMat.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'attribute float aOp; varying float vOp;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        'vOp = aOp; vec4 mvPosition = viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz, 1.0); mvPosition.xy += position.xy*length(instanceMatrix[0].xyz); gl_Position = projectionMatrix*mvPosition;'
      );
    sh.fragmentShader =
      'varying float vOp;\n' +
      sh.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n gl_FragColor.a *= vOp;'
      );
  };
  lantGlowMat.customProgramCacheKey = () => 'lantGlowBB';
  const lantGlow = new THREE.InstancedMesh(lantGlowGeo, lantGlowMat, LN);
  [lantBody, lantGlow].forEach((m) => {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    add(m);
  });
  for (let i = 0; i < LN; i++) {
    const gl = {
      material: {
        opacity: 1,
      },
      scale: {
        s: 7,
        setScalar(v) {
          this.s = v;
        },
        set(x) {
          this.s = x;
        },
      },
    };
    const g = {
      position: new THREE.Vector3(-90 + rnd() * 180, rnd() * 80, -20 - rnd() * 130),
      visible: true,
      userData: {
        v: 1 + rnd() * 1.4,
        ph: rnd() * 6,
        gl,
      },
    };
    lanterns.push(g);
  }
  const _lm = new THREE.Matrix4(),
    _lz = new THREE.Matrix4().makeScale(0, 0, 0);
  const placeLanterns = () => {
    lanterns.forEach((g, i) => {
      if (!g.visible) {
        lantBody.setMatrixAt(i, _lz);
        lantGlow.setMatrixAt(i, _lz);
        return;
      }
      _lm.makeTranslation(g.position.x, g.position.y, g.position.z);
      lantBody.setMatrixAt(i, _lm);
      const sc = g.userData.gl.scale.s;
      _lm.makeScale(sc, sc, sc).setPosition(g.position);
      lantGlow.setMatrixAt(i, _lm);
      lantOp.array[i] = g.userData.gl.material.opacity;
    });
    lantBody.instanceMatrix.needsUpdate = true;
    lantGlow.instanceMatrix.needsUpdate = true;
    lantOp.needsUpdate = true;
  };
  placeLanterns();
  __S('Debu emas');
  const dustN = q === 'high' ? 600 : 250,
    dustGeo = new THREE.BufferGeometry(),
    dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = -80 + rnd() * 160;
    dustPos[i * 3 + 1] = rnd() * 70;
    dustPos[i * 3 + 2] = -120 + rnd() * 130;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const sharedGlow = glowTex('rgba(255,255,255,1)');
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffb335,
      size: 0.9,
      map: sharedGlow,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(dust);
  __S('Naga emas');
  const R3 = window.BG3D_R;
  if (window.DRAGON3_RESET_ENV) DRAGON3_RESET_ENV();
  const mkDragon = (pal, qq) =>
    window.buildDragon3
      ? buildDragon3(R3, pal === PAL_RED ? DRAGON3_PAL.red : DRAGON3_PAL.gold, qq)
      : buildDragon(pal, qq);
  const gold = mkDragon(PAL_GOLD, q);
  scene.add(gold.group);
  gold.look = camera.position;
  __S('Naga merah');
  let redD = null;
  const ensureRed = () => {
    if (!redD) {
      redD = mkDragon(PAL_RED, q === 'high' ? 'mid' : q);
      redD.group.userData.part = 'Naga merah';
      scene.add(redD.group);
      redD.group.visible = false;
      redD.look = camera.position;
    }
    return redD;
  };
  try {
    ensureRed();
  } catch (e) {}
  __S('Mutiara naga');
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 20, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff0c0,
      emissiveIntensity: 1.5,
      metalness: 0.2,
      roughness: 0.1,
    })
  );
  const pearlGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(255,240,190,0.95)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  pearlGlow.scale.set(9, 9, 1);
  pearl.add(pearlGlow);
  pearl.add(new THREE.PointLight(0xffe2a0, 2.2, 40));
  scene.add(pearl);
  __S('Api naga');
  const fireN = 200,
    fireGeo = new THREE.BufferGeometry(),
    firePos = new Float32Array(fireN * 3),
    fireVel = new Float32Array(fireN * 3),
    fireLife = new Float32Array(fireN);
  firePos.fill(-999);
  fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));
  const fireMat = new THREE.PointsMaterial({
    color: 0xff8a2a,
    size: 2.2,
    map: glowTex('rgba(255,200,90,1)'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  fireMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <logdepthbuf_vertex>',
      'gl_PointSize = min(gl_PointSize, 100.0);\n#include <logdepthbuf_vertex>'
    );
  };
  fireMat.customProgramCacheKey = () => 'fireClamp';
  const fire = new THREE.Points(fireGeo, fireMat);
  fire.frustumCulled = false;
  scene.add(fire);
  let fireIdx = 0;
  __S('Koin emas');
  const coinN = 260,
    coinGeo = new THREE.BufferGeometry(),
    coinPos = new Float32Array(coinN * 3);
  coinPos.fill(-999);
  coinGeo.setAttribute('position', new THREE.BufferAttribute(coinPos, 3));
  const coins = new THREE.Points(
    coinGeo,
    new THREE.PointsMaterial({
      color: 0xffd24a,
      size: 0.9,
      map: canvasTex(32, 32, (x) => {
        x.fillStyle = '#ffd24a';
        x.beginPath();
        x.arc(16, 16, 13, 0, 7);
        x.fill();
        x.fillStyle = '#a86b00';
        x.fillRect(12, 12, 8, 8);
      }),
      transparent: true,
      alphaTest: 0.3,
    })
  );
  coins.frustumCulled = false;
  scene.add(coins);
  let coinUntil = 0;
  __S('Kembang api');
  const fw = makeFireworks(scene, q === 'high' ? 550 : 300, sharedGlow);
  __S('Awan rendah');
  const lowClouds = [];
  for (let i = 0; i < (q === 'high' ? 9 : 6); i++) {
    const c2 = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    c2.scale.set(46 + rnd() * 34, 14 + rnd() * 7, 1);
    c2.position.set((rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 40), -2 + rnd() * 5, -10 - rnd() * 150);
    c2.userData.v = 8 + rnd() * 6;
    add(c2);
    lowClouds.push(c2);
  }
  __S('Naga kecil');
  const pet = mkDragon(PAL_GOLD, 'pet');
  pet.group.scale.setScalar(0.2);
  scene.add(pet.group);
  pet.look = camera.position;
  let petSpin = 0,
    petSad = 0;
  const petAnchor = new THREE.Vector3();
  __S('Lampion PERFECT');
  let lantIdx = 0;
  const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const framePath = (a, out, extra) => {
    const w = board.w / 2 + 7 + (extra || 0),
      h = board.h / 2 + 6.5 + (extra || 0);
    return out.set(
      BC.x + sp(Math.cos(a), 0.45) * w,
      BC.y + sp(Math.sin(a), 0.45) * h,
      BC.z + 2.5 + Math.sin(a * 2) * 1.5
    );
  };
  const idlePath = (t, out) => framePath(t * 0.42, out);
  let flyCurve = null,
    flyRoared = false;
  const FLY_LEN = 3.6,
    ROAR_S = 0.53;
  function makeFly(t0) {
    const start = gold.pts[0].clone(),
      V = THREE.Vector3,
      end = idlePath(t0 + FLY_LEN, new V());
    const tail =
      end.x < 8
        ? [
            new V(48, 40, GZ - 25),
            new V(0, board.h + 30, GZ - 35),
            new V(-board.w / 2 - 14, end.y + 6, GZ - 10),
          ]
        : [];
    flyCurve = new THREE.CatmullRomCurve3(
      [
        start,
        new V(board.w / 2 + 10, -6, GZ + 20),
        new V(-8, -18, -70),
        new V(-16, -10, -30),
        new V(-9, 1, -16),
        new V(-5, 7, -12),
        new V(2, 4.5, -8),
        new V(14, 1.5, -10),
        new V(30, 5, -30),
        new V(42, 18, -90),
        ...tail,
        end,
      ],
      false,
      'catmullrom',
      0.5
    );
    flyRoared = false;
  }
  const flyS = (t) => (t - modeT0) / FLY_LEN;
  const flyPath = (t, out) => {
    const k = flyS(t);
    return k >= 1 ? idlePath(t, out) : flyCurve.getPointAt(Math.max(0, k), out);
  };
  const hoverPath = (t, out) =>
    out.set(36 + Math.sin(t * 0.8) * 5, 22 + Math.sin(t * 1.6) * 2, -125 + Math.cos(t * 0.8) * 6);
  const dancePath = (ph) => (t, out) => framePath(t * 0.9 + ph, out, 4 + Math.sin(t * 2 + ph) * 2);
  const PATHS = {
    idle: idlePath,
    fly: flyPath,
    hover: hoverPath,
    dance: dancePath(0),
  };
  let mode = 'idle',
    prev = 'idle',
    modeT0 = -99,
    danceUntil = 0;
  function setMode(m, t) {
    if (m === mode) return;
    prev = mode;
    mode = m;
    modeT0 = t;
  }
  const tmpP = new THREE.Vector3();
  const blended = (t, out) => {
    const k =
      mode === 'fly' || (prev === 'fly' && mode === 'idle') ? 1 : smooth((t - modeT0) / 1.2);
    PATHS[mode](t, out);
    if (k < 1) {
      PATHS[prev](t, tmpP);
      out.lerp(tmpP, 1 - k);
    }
    return out;
  };
  const redPath = dancePath(Math.PI);
  let redT0 = 0;
  const redBlend = (t, out) => {
    redPath(t, out);
    const k = smooth((t - redT0) / 1.5);
    return out.lerp(_v.set(140, 70, -160), 1 - k);
  };
  let skyGold = 0,
    skyRed = 0,
    stareK = 0,
    flashK = 0,
    boltT = 0;
  const lunge = (tt, out) => {
    const ph = tt % 7.5,
      extra = ph > 6.6 ? smooth((ph - 6.6) / 0.9) * 1.6 : 0;
    return blended(tt + (mode === 'idle' ? extra : 0), out);
  };
  __S('Petir');
  const boltGeos = [0, 1, 2, 3].map(() => {
    const pts3 = [];
    let y = 110,
      x = 0;
    while (y > 25) {
      pts3.push(new THREE.Vector3(x, y, -200));
      y -= 6 + Math.random() * 8;
      x += (Math.random() - 0.5) * 14;
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3), 40, 0.7, 4);
  });
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xfff0ff,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const bolts = boltGeos.map((g, i) => {
    const m = new THREE.Mesh(g, boltMat);
    m.visible = i === 0;
    scene.add(m);
    env.push(m);
    return m;
  });
  let bolt = bolts[0];
  const cTop = new THREE.Color('#1a0202'),
    cBot = new THREE.Color('#6a1606'),
    gTop = new THREE.Color('#ff9a1a'),
    gBot = new THREE.Color('#ffe08a');
  const grade = {
    tint: [1.05, 0.97, 0.9],
    sat: 1.12,
    con: 1.08,
    vig: 0.4,
    ca: 0,
    flash: [0, 0, 0],
    lift: [0.006, 0.0, 0.0],
    th: 0.88,
  };
  let caK = 0;
  let dclk = performance.now() / 1000,
    rate = 1,
    segNow = 0.06;
  function update(info) {
    const fs = mode === 'fly' ? flyS(dclk) : -1;
    rate =
      fs >= 0 && fs < 1
        ? (1 + 2.4 * (1 - smooth((fs - 0.3) / 0.12))) *
          (1 - 0.8 * Math.exp(-Math.pow((fs - ROAR_S) / 0.06, 2)))
        : 1;
    dclk += info.dt * rate;
    const t = dclk,
      dt = info.dt;
    if (BG3D.debugCam) {
      BG3D.debugCam(camera, gold.pts, gold.head);
    } else {
      aimCamera(camera, info, {});
      camera.position.x = Math.sin(t * 0.15) * 1.5;
    }
    if (info.od && mode !== 'hover' && mode !== 'fly' && mode !== 'dance') setMode('hover', t);
    if (!info.od && mode === 'hover') setMode('idle', t);
    if (mode === 'fly' && flyS(t) >= 1.3) setMode(info.od ? 'hover' : 'idle', t);
    if (mode === 'fly' && !flyRoared && flyS(t) >= ROAR_S - 0.02) {
      flyRoared = true;
      gold.roar();
      BG3D.kick(7);
      caK = 1;
    }
    if (mode === 'dance' && t > danceUntil) setMode(info.od ? 'hover' : 'idle', t);
    const segW = mode === 'fly' ? 0.013 : mode === 'hover' ? 0.09 : mode === 'dance' ? 0.05 : 0.06;
    gold.open = mode === 'idle' ? 0.12 : mode === 'fly' ? 0.3 : 0.4 + 0.2 * Math.sin(t * 6);
    stareK +=
      ((mode === 'idle' && Math.sin(t * 0.37) > 0.75 ? 1 : 0) - stareK) * Math.min(1, dt * 3);
    gold.stare =
      mode === 'fly' ? 0.6 * Math.exp(-Math.pow((flyS(t) - ROAR_S) / 0.1, 2)) : stareK * 0.8;
    gold.rage += ((info.fever || info.od ? 0.75 : 0) - gold.rage) * Math.min(1, dt * 2);
    segNow += (segW - segNow) * Math.min(1, dt * (mode === 'fly' ? 6 : 1.2));
    gold.pose(lunge, t, segNow, dt * rate);
    if (redD) redD.group.visible = t < danceUntil + 3;
    {
      const hideM = mode === 'fly';
      if (mtns[0].visible === hideM) mtns.forEach((o) => (o.visible = !hideM));
    }
    if (redD && redD.group.visible) {
      redD.open = 0.35 + 0.2 * Math.sin(t * 5);
      redD.pose(
        t < danceUntil
          ? redBlend
          : (tt, out) => {
              redPath(tt, out);
              return out.lerp(_v.set(140, 80, -200), smooth((tt - danceUntil) / 2.5));
            },
        t,
        0.05,
        dt
      );
    }
    if (mode === 'dance') {
      framePath(t * 0.9 + Math.PI / 2, pearl.position, 9);
    } else {
      (mode === 'fly' || (prev === 'fly' && t - modeT0 < 1.5) ? idlePath : blended)(
        t + 0.4,
        pearl.position
      );
      pearl.position.y += 1.5;
    }
    pearl.scale.setScalar(0.8 + 0.25 * info.pulse);
    skyGold += ((info.fever ? 1 : 0) - skyGold) * Math.min(1, dt * 1.5);
    skyRed += ((info.od ? 1 : 0) - skyRed) * Math.min(1, dt * 2);
    const cf = profile.comfort !== false ? 0.72 : 1;
    sky.material.uniforms.top.value
      .copy(cTop)
      .lerp(gTop, skyGold * 0.55 * cf * (1 - skyRed))
      .lerp(_c.set('#0a0000'), skyRed * 0.8);
    sky.material.uniforms.bot.value
      .copy(cBot)
      .lerp(gBot, skyGold * 0.6 * cf * (1 - skyRed))
      .lerp(_c.set('#5a0000'), skyRed * 0.7);
    boltT -= dt;
    flashK = Math.max(0, flashK - dt * 4);
    if (!info.od) boltT = 0.6;
    if (info.od && boltT < 0) {
      boltT = 0.8 + Math.random() * 1.6;
      flashK = 1;
      bolt.visible = false;
      bolt = bolts[Math.floor(Math.random() * 4)];
      bolt.visible = true;
      bolt.position.x = -80 + Math.random() * 160;
    }
    bolt.material.opacity = flashK;
    if (scene.fog) scene.fog.color.setHex(0x3a0804).lerp(_c.set('#a8501a'), skyGold * 0.6);
    hemi.intensity = 0.75 + skyGold * 0.5 * cf - skyRed * 0.25 + flashK * 1.5 * cf;
    const show = Math.min(LN, 8 + Math.floor((info.combo || 0) / 3));
    lanterns.forEach((g, i) => {
      g.visible = i < show || g.userData.boost > 0;
      g.userData.boost = Math.max(0, (g.userData.boost || 0) - dt * 0.3);
      g.position.y += g.userData.v * dt * (1 + skyGold);
      if (g.position.y > 85) g.position.y = -5;
      g.userData.gl.material.opacity = Math.min(1, 0.5 + 0.5 * info.pulse + g.userData.boost);
      g.userData.gl.scale.setScalar(7 + g.userData.boost * 6);
      g.position.x += Math.sin(t * 0.5 + g.userData.ph) * 0.02;
    });
    placeLanterns();
    gateLanterns.forEach((g, i) => {
      g.rotation.z = Math.sin(t * 1.2 + i) * 0.06;
      g.userData.gl.material.opacity = 0.55 + 0.45 * info.pulse;
    });
    clouds.forEach((c) => {
      c.position.x += c.userData.v * dt;
      if (c.position.x > 190) c.position.x = -190;
    });
    caK = Math.max(0, caK - dt * 1.6);
    grade.tint[0] = 1.05 + skyGold * 0.05 + skyRed * 0.12;
    grade.tint[1] = 0.97 + skyGold * 0.02 - skyRed * 0.15;
    grade.tint[2] = 0.9 - skyGold * 0.08 - skyRed * 0.12;
    grade.con = 1.08 + skyRed * 0.14;
    grade.sat = 1.12 + skyGold * 0.08;
    grade.ca = caK * 1.2 + flashK * 0.4;
    grade.flash[0] = flashK * 0.12;
    grade.flash[1] = flashK * 0.1;
    grade.flash[2] = flashK * 0.14;
    seaMat.uniforms.time.value = t % 1000;
    seaMat.uniforms.gold.value = skyGold * cf;
    seaMat.uniforms.red.value = skyRed;
    sky.material.uniforms.time.value = t % 1000;
    dust.rotation.y += dt * 0.02;
    dust.material.opacity = 0.5 + 0.4 * info.pulse;
    moonGlow.material.opacity = 0.45 + 0.25 * info.pulse;
    scroll.visible = !info.menu && !info.full;
    board.update(info);
    const breathe =
      mode === 'hover' || (mode === 'fly' && flyS(t) > ROAR_S - 0.01 && flyS(t) < ROAR_S + 0.08);
    if (breathe) {
      for (let k = 0; k < 4; k++) {
        const i = (fireIdx = (fireIdx + 1) % fireN),
          m = gold.mouth(_v);
        firePos[i * 3] = m.x;
        firePos[i * 3 + 1] = m.y;
        firePos[i * 3 + 2] = m.z;
        const dir = tmpP.subVectors(gold.pts[0], gold.pts[2]).normalize();
        fireVel[i * 3] = dir.x * 30 + (Math.random() - 0.5) * 7;
        fireVel[i * 3 + 1] = dir.y * 30 + (Math.random() - 0.5) * 7 - (mode === 'hover' ? 6 : 0);
        fireVel[i * 3 + 2] = dir.z * 30 + (Math.random() - 0.5) * 7 + (mode === 'hover' ? 14 : 0);
        fireLife[i] = 0.9;
      }
    }
    for (let i = 0; i < fireN; i++) {
      if (fireLife[i] <= 0) {
        firePos[i * 3 + 1] = -999;
        continue;
      }
      fireLife[i] -= dt;
      firePos[i * 3] += fireVel[i * 3] * dt;
      firePos[i * 3 + 1] += fireVel[i * 3 + 1] * dt;
      firePos[i * 3 + 2] += fireVel[i * 3 + 2] * dt;
    }
    fireGeo.attributes.position.needsUpdate = true;
    if (t < coinUntil) {
      for (let k = 0; k < 5; k++) {
        const i = Math.floor(Math.random() * coinN);
        coinPos[i * 3] = (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 22);
        coinPos[i * 3 + 1] = 45;
        coinPos[i * 3 + 2] = -10 - Math.random() * 50;
      }
    }
    for (let i = 0; i < coinN; i++) {
      if (coinPos[i * 3 + 1] > -50) coinPos[i * 3 + 1] -= dt * (16 + (i % 7) * 2);
    }
    coinGeo.attributes.position.needsUpdate = true;
    pet.group.visible = !!info.inGame;
    if (info.inGame) {
      screenPoint(camera, 0.68, 0.12, 34, petAnchor);
      pet.group.position.copy(petAnchor);
      petSpin = Math.max(0, petSpin - dt * 1.5);
      petSad = Math.max(0, petSad - dt * 1.2);
      const sp = petSpin * Math.PI * 2;
      pet.open = 0.25 + 0.25 * petSpin;
      pet.pose(
        (tt, out) => {
          const a = tt * 1.8 + sp;
          return out.set(
            Math.cos(a) * 9,
            Math.sin(tt * 2.6) * 4 - petSad * 8 + Math.sin(a) * petSpin * 6,
            Math.sin(a) * 6
          );
        },
        t,
        0.07,
        dt
      );
    }
    lowClouds.forEach((c2) => {
      c2.position.z += c2.userData.v * dt * (1 + skyGold);
      if (c2.position.z > 20) c2.position.z = -170;
    });
    if (t < danceUntil && Math.random() < dt * 2.2)
      fw.burst(
        (Math.random() < 0.5 ? -1 : 1) * (42 + Math.random() * 25),
        30 + Math.random() * 25,
        -90 - Math.random() * 60,
        ['#ffd24a', '#ff4a2a', '#fff3b0', '#ff8a3d'][Math.floor(Math.random() * 4)],
        60,
        16
      );
    fw.update(dt);
  }
  function trigger(kind, data) {
    const t = dclk;
    if (kind === 'fever') {
      makeFly(t);
      setMode('fly', t);
      coinUntil = t + 3.4;
    }
    if (kind === 'od') {
      gold.roar();
    }
    if (kind === 'hit') {
      if (data && data.j === 'perfect') petSpin = Math.min(1, petSpin + 0.35);
      const L2 = lanterns[(lantIdx = (lantIdx + 1) % LN)];
      screenPoint(
        camera,
        (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.4),
        -0.2 + Math.random() * 0.5,
        45 + Math.random() * 40,
        L2.position
      );
      L2.visible = true;
      L2.userData.gl.material.opacity = 1;
      L2.userData.boost = 1;
    }
    if (kind === 'miss') {
      petSad = 1;
    }
    if (kind === 'milestone') {
      const n = (data && data.combo) || 100;
      if (n % 200 === 100 || n >= 300) {
        redT0 = t;
        danceUntil = t + 9;
        setMode('dance', t);
        gold.roar();
        ensureRed().roar();
      }
      const bursts = n >= 300 ? 10 : n >= 200 ? 7 : 4;
      for (let k = 0; k < bursts; k++)
        setTimeout(
          () =>
            fw.burst(
              (k % 2 ? 1 : -1) * (42 + Math.random() * 25),
              30 + Math.random() * 25,
              -90 - Math.random() * 60,
              ['#ffd24a', '#ff4a2a', '#fff3b0', '#7affd8'][k % 4],
              80,
              18
            ),
          k * 260
        );
    }
  }
  const cinePos = new THREE.Vector3(),
    cineLook = new THREE.Vector3();
  function cineTarget(k) {
    const w = mode === 'fly' ? Math.exp(-Math.pow((flyS(dclk) - ROAR_S) / 0.16, 2)) : 0;
    cinePos.copy(camera.position).add(_v.set(-1.5, 0, -3));
    camera.getWorldDirection(_v);
    cineLook.copy(camera.position).addScaledVector(_v, 100).lerp(gold.head.position, 0.42);
    return {
      pos: cinePos,
      look: cineLook,
      w,
    };
  }
  lowq(scene, q);
  if (window.__ultra3d)
    godRays(scene, moonPos, new THREE.Vector3(8, -8, -40), 4, 0xffb070, 0.17, 38, 230);
  __S(null);
  return {
    scene,
    camera,
    update,
    trigger,
    env,
    board,
    cineTarget,
    cineLen: 3.0,
    grade,
    intro: {
      x: 34,
      y: 16,
      z: 10,
      yaw: 0.55,
    },
  };
};
const _c = new THREE.Color();
SCENES.city = function (th, q) {
  const scene = new THREE.Scene(),
    env = [];
  const __S = partSections(scene);
  __S('Langit');
  scene.background = skyTex('#02041a', '#4a1240');
  scene.fog = new THREE.FogExp2(0x1a0a36, 0.009);
  const camera = new THREE.PerspectiveCamera(60, W / H, 1, 600);
  camera.position.set(0, 13, 0);
  scene.add(new THREE.AmbientLight(0x5a3a9a, 0.6));
  scene.add(new THREE.HemisphereLight(0xff2fd6, 0x00ffd5, 0.35));
  const add = (o, isEnv = true) => {
    scene.add(o);
    if (isEnv) env.push(o);
    return o;
  };
  const rnd = mulberry32(77);
  const lane = th.lanes;
  const KINDS = [
    {
      w: 6,
      h: 44,
      d: 6,
    },
    {
      w: 9,
      h: 26,
      d: 8,
    },
    {
      w: 5,
      h: 64,
      d: 5,
    },
  ];
  const SPAN = 280,
    SLOTS = q === 'high' ? 34 : 22;
  __S('Gedung');
  const bldVS = `attribute float seed; varying vec3 vW; varying vec3 vL; varying vec3 vNl; varying float vSeed; varying float vH;
    void main(){ vec4 w = modelMatrix*instanceMatrix*vec4(position, 1.0); vW = w.xyz; vL = position; vNl = normal; vSeed = seed; vH = instanceMatrix[1][1];
      gl_Position = projectionMatrix*viewMatrix*w; }`;
  const bldFS =
    GLSL_NOISE +
    `uniform vec3 c1, c2, fogC; uniform float boost, time, fogD, kw, hack, party; varying vec3 vW; varying vec3 vL; varying vec3 vNl; varying float vSeed; varying float vH;
    void main(){
      float y = (vL.y + 0.5)*vH; float u = abs(vNl.x) > 0.5 ? (vL.z + 0.5)*kw : (vL.x + 0.5)*kw;
      vec2 cell = floor(vec2(u/1.15, y/1.5)); vec2 f = fract(vec2(u/1.15, y/1.5));
      float r = h21(cell + vSeed*17.0); float lit = step(0.46, r) * step(1.5, y) * step(y, vH - 1.6);
      lit *= 0.75 + 0.25*sin(time*(0.5 + r*3.0) + r*40.0)*step(0.93, r);
      float win = smoothstep(0.08, 0.16, f.x)*smoothstep(0.92, 0.84, f.x)*smoothstep(0.12, 0.2, f.y)*smoothstep(0.85, 0.75, f.y);
      vec3 wc = (r > 0.9 ? c1 : r > 0.83 ? c2 : r > 0.74 ? vec3(0.72, 0.9, 1.0) : vec3(1.0, 0.86, 0.62))*(0.7 + 0.55*h21(cell + 3.3));

      lit = mix(lit, step(0.3, r)*step(1.5, y)*step(y, vH - 1.6)*(0.25 + 0.75*step(0.5, fract(time*3.0))), hack); wc = mix(wc, vec3(1.0, 0.07, 0.12), hack);
      vec3 base = mix(vec3(0.03, 0.02, 0.07), vec3(0.08, 0.05, 0.16), y/vH) * (abs(vNl.x) > 0.5 ? 0.7 : 1.0);
      lit = max(lit, party*step(0.25, r)*step(1.5, y)*step(y, vH - 1.6)); vec3 c = base + wc*win*lit*0.9*boost*(1.0 + party*0.6);
      float top = smoothstep(vH - 1.2, vH - 0.7, y)*step(y, vH - 0.3); c += mix(c1, c2, step(0.5, fract(vSeed*7.3)))*top*1.6*boost;
      float stripe = step(0.97, fract(u*0.25 + vSeed))*step(0.6, fract(vSeed*3.1)); c += c1*stripe*0.6*boost*(0.6 + 0.4*sin(y*0.4 - time*3.0));
      if (vNl.y > 0.5) c = vec3(0.04, 0.03, 0.08);
      float d = length(vW - cameraPosition); float fg = 1.0 - exp(-fogD*fogD*d*d);

      float low = smoothstep(34.0, 2.0, vW.y)*smoothstep(40.0, 160.0, d); vec3 fc = mix(fogC, mix(c1, c2, 0.5 + 0.5*sin(vW.x*0.02))*0.42 + fogC*0.5, low*0.75);
      fc = mix(fc, vec3(0.5, 0.04, 0.09), hack*low*0.6);
      gl_FragColor = vec4(mix(c, fc, min(1.0, fg + low*0.35)), 1.0);
    }`;
  const mats = KINDS.map(
    (k, i) =>
      new THREE.ShaderMaterial({
        vertexShader: bldVS,
        fragmentShader: bldFS,
        uniforms: {
          c1: {
            value: new THREE.Color(lane[i]),
          },
          c2: {
            value: new THREE.Color(lane[(i + 2) % 4]),
          },
          fogC: {
            value: new THREE.Color(0x1a0a36),
          },
          boost: {
            value: 1,
          },
          time: {
            value: 0,
          },
          fogD: {
            value: 0.009,
          },
          kw: {
            value: k.w,
          },
          hack: {
            value: 0,
          },
          party: {
            value: 0,
          },
        },
      })
  );
  const slots = [];
  for (let i = 0; i < SLOTS; i++)
    for (const side of [-1, 1]) {
      const kind = Math.floor(rnd() * 3),
        k = KINDS[kind];
      slots.push({
        kind,
        x: side * (11 + rnd() * 20 + k.w / 2),
        z: -i * (SPAN / SLOTS) - rnd() * 4,
        h: k.h * (0.7 + rnd() * 0.6),
        side,
      });
    }
  const counts = [0, 0, 0];
  slots.forEach((s) => (s.ii = counts[s.kind]++));
  const blds = KINDS.map((k, i) => {
    const geo = new THREE.BoxGeometry(k.w, 1, k.d);
    const sd = new Float32Array(counts[i]);
    for (let j = 0; j < counts[i]; j++) sd[j] = rnd();
    geo.setAttribute('seed', new THREE.InstancedBufferAttribute(sd, 1));
    const m = new THREE.InstancedMesh(geo, mats[i], counts[i]);
    m.frustumCulled = false;
    add(m);
    return m;
  });
  __S('Cakrawala jauh');
  const skyline = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1000, 190),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        uniforms: {
          time: {
            value: 0,
          },
          c1: {
            value: new THREE.Color(lane[0]),
          },
          c2: {
            value: new THREE.Color(lane[2]),
          },
          boost: {
            value: 1,
          },
        },
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
        fragmentShader:
          GLSL_NOISE +
          `uniform float time, boost; uniform vec3 c1, c2; varying vec2 vUv;
      void main(){ float x = vUv.x*260.0; float col = floor(x); float r = h21(vec2(col, 3.0)); float r2 = h21(vec2(floor(x/3.0), 7.0));
        float h = 0.18 + r*0.35 + r2*0.3 + step(0.93, r)*0.25; float y = vUv.y;
        if (y > h){ float halo = exp(-(y - h)*18.0)*0.08; gl_FragColor = vec4(mix(c1, c2, r2)*halo, halo); return; }
        vec2 g = vec2(fract(x)*3.0, y*90.0); vec2 cell = floor(g) + col*13.0; float lit = step(0.62, h21(cell)) * step(0.3, fract(g.x)) * step(0.35, fract(g.y));
        vec3 wc = h21(cell + 1.7) > 0.85 ? mix(c1, c2, r) : vec3(1.0, 0.82, 0.6);
        vec3 c = vec3(0.04, 0.02, 0.1) + wc*lit*0.55*boost + mix(c1, c2, r)*step(h - 0.006, y)*0.8*boost;
        gl_FragColor = vec4(c, 1.0); }`,
      })
    )
  );
  skyline.position.set(0, 60, -330);
  __S('Papan neon & layar kecil');
  const WORDS = ['소리', '러시', '노래', '네온', '24시', '♪♪', 'RUSH', '밤'];
  const signSlots = slots.filter((s, i) => i % 3 === 0),
    SGN = signSlots.length,
    SROWS = Math.ceil(SGN / 8);
  const signTex = canvasTex(1024, 64 * Math.pow(2, Math.ceil(Math.log2(SROWS))), (x) => {
    signSlots.forEach((s, k) => {
      const col = k % 5 === 4 ? '#ffb03a' : lane[k % 4],
        word = WORDS[k % WORDS.length];
      x.save();
      x.translate((k % 8) * 128, Math.floor(k / 8) * 64);
      x.fillStyle = 'rgba(0,0,0,0.55)';
      x.fillRect(4, 4, 120, 56);
      x.strokeStyle = col;
      x.lineWidth = 4;
      x.strokeRect(6, 6, 116, 52);
      x.font = "40px 'Do Hyeon', sans-serif";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.shadowColor = col;
      x.shadowBlur = 12;
      x.fillStyle = col;
      x.fillText(word, 64, 34);
      x.restore();
    });
  });
  const STH = signTex.image.height / 64;
  const signGeo = new THREE.BufferGeometry(),
    sPos = new Float32Array(SGN * 12),
    sCol = new Float32Array(SGN * 16).fill(1),
    sUv = new Float32Array(SGN * 8),
    sIdx = [];
  const signs = signSlots.map((s, k) => {
    const c = k % 8,
      r = Math.floor(k / 8),
      u0 = c / 8,
      u1 = (c + 1) / 8,
      v0 = 1 - (r + 1) / STH,
      v1 = 1 - r / STH;
    sUv.set([u0, v1, u1, v1, u0, v0, u1, v0], k * 8);
    const b = k * 4;
    sIdx.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
    return {
      slot: s,
      y: 10 + rnd() * 14,
      ph: rnd() * 10,
      rot: s.side < 0 ? 1 : -1,
    };
  });
  signGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage)
  );
  signGeo.setAttribute('uv', new THREE.BufferAttribute(sUv, 2));
  signGeo.setAttribute(
    'color',
    new THREE.BufferAttribute(sCol, 4).setUsage(THREE.DynamicDrawUsage)
  );
  signGeo.setIndex(sIdx);
  const signMesh = add(
    new THREE.Mesh(
      signGeo,
      new THREE.MeshBasicMaterial({
        map: signTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        vertexColors: true,
      })
    )
  );
  signMesh.frustumCulled = false;
  signMesh.userData.part = 'Papan neon & layar kecil';
  const quadAt = (arr, k, cx, cy, cz, hw, hh, rot) => {
    const o = k * 12,
      zA = cz + hw * rot,
      zB = cz - hw * rot;
    arr[o] = cx;
    arr[o + 1] = cy + hh;
    arr[o + 2] = zA;
    arr[o + 3] = cx;
    arr[o + 4] = cy + hh;
    arr[o + 5] = zB;
    arr[o + 6] = cx;
    arr[o + 7] = cy - hh;
    arr[o + 8] = zA;
    arr[o + 9] = cx;
    arr[o + 10] = cy - hh;
    arr[o + 11] = zB;
  };
  __S('Menara LED');
  const TZ = -160,
    TW = 54,
    TH = 104,
    SBOT = 15;
  const tower = new THREE.Group();
  add(tower);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x0c0a1c,
    roughness: 0.6,
    metalness: 0.5,
  });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, 20), towerMat);
  tb.position.y = TH / 2;
  tower.add(tb);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(TW * 0.6, 14, 14), towerMat);
  crown.position.y = TH + 7;
  tower.add(crown);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 24, 6), towerMat);
  ant.position.y = TH + 26;
  tower.add(ant);
  const beacon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(255,40,80,1)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  beacon.scale.set(8, 8, 1);
  beacon.position.y = TH + 38;
  tower.add(beacon);
  const board = makeBoard(43, 24, (x, w, h, info) => {
    const t = performance.now() / 1000;
    x.fillStyle = '#05020f';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) {
      const v = eqVal(info, 2 + i * 2, t);
      for (let k = 0; k < Math.round(v * 12); k++) {
        x.fillStyle = lane[i % 4];
        x.globalAlpha = 0.4 + k / 14;
        x.fillRect(10 + (i * (w - 20)) / 20, h - 14 - k * 9, (w - 20) / 20 - 3, 6);
      }
    }
    x.globalAlpha = 1;
    x.fillStyle = '#fff';
    x.font = "26px 'Do Hyeon', sans-serif";
    x.textAlign = 'center';
    x.shadowColor = lane[0];
    x.shadowBlur = 10;
    x.fillText('소리RUSH', w / 2, 30);
    x.shadowBlur = 0;
  });
  tower.add(board.group);
  const frameMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(lane[0]),
    fog: false,
  });
  const frameBars = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.6), frameMat);
    tower.add(m);
    return m;
  });
  const scan = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: canvasTex(4, 64, (x) => {
        for (let y = 0; y < 64; y += 2) {
          x.fillStyle = 'rgba(0,0,0,0.28)';
          x.fillRect(0, y, 4, 1);
        }
      }),
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  scan.material.map.wrapT = THREE.RepeatWrapping;
  scan.material.map.repeat.set(1, 40);
  tower.add(scan);
  function layoutTower() {
    const w = board.w,
      h = board.h,
      cy = SBOT + h / 2;
    board.group.position.set(0, cy, 10.2);
    scan.position.set(0, cy, 10.3);
    scan.scale.set(w, h, 1);
    frameBars[0].scale.set(w + 2, 1, 1);
    frameBars[0].position.set(0, cy + h / 2 + 0.5, 10.2);
    frameBars[1].scale.set(w + 2, 1, 1);
    frameBars[1].position.set(0, cy - h / 2 - 0.5, 10.2);
    frameBars[2].scale.set(1, h + 2, 1);
    frameBars[2].position.set(-w / 2 - 0.5, cy, 10.2);
    frameBars[3].scale.set(1, h + 2, 1);
    frameBars[3].position.set(w / 2 + 0.5, cy, 10.2);
  }
  board.group.userData.onFit = layoutTower;
  layoutTower();
  tower.position.set(0, 0, TZ);
  const ledMat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      time: {
        value: 0,
      },
      c1: {
        value: new THREE.Color(lane[0]),
      },
      c2: {
        value: new THREE.Color(lane[2]),
      },
      k: {
        value: 1,
      },
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: `uniform float time, k; uniform vec3 c1, c2; varying vec2 vUv; void main(){ float y = vUv.y*60.0; float seg = step(0.25, fract(y));
      float chase = pow(0.5 + 0.5*sin(floor(y)*0.6 - time*8.0), 6.0); vec3 c = mix(c1, c2, vUv.y)*(0.25 + chase*1.6)*seg*k; gl_FragColor = vec4(c, 1.0); }`,
  });
  for (const sx of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.9, TH - 8), ledMat);
      st.position.set(sx * (TW / 2 - 2.5 - j * 2.4), TH / 2, 10.1);
      tower.add(st);
    }
  const crownSign = new THREE.Mesh(
    new THREE.PlaneGeometry(TW * 0.56, 7),
    new THREE.MeshBasicMaterial({
      fog: false,
      transparent: true,
      map: canvasTex(512, 64, (x, w, h) => {
        x.fillStyle = 'rgba(5,2,15,0.9)';
        x.fillRect(0, 0, w, h);
        x.font = "50px 'Do Hyeon', sans-serif";
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.shadowColor = lane[0];
        x.shadowBlur = 18;
        x.fillStyle = '#fff';
        x.fillText('소리 RUSH  ·  24H', w / 2, h / 2 + 3);
        x.strokeStyle = lane[2];
        x.lineWidth = 3;
        x.strokeRect(3, 3, w - 6, h - 6);
      }),
    })
  );
  crownSign.position.set(0, TH + 7, 7.1);
  tower.add(crownSign);
  const ringHolo = new THREE.Mesh(
    new THREE.TorusGeometry(16, 0.6, 8, 64),
    fresnelMat(lane[2], 1.2, 1.6, {
      fog: false,
    })
  );
  ringHolo.position.y = TH + 22;
  ringHolo.rotation.x = Math.PI / 2.4;
  tower.add(ringHolo);
  const ringHolo2 = new THREE.Mesh(
    new THREE.TorusGeometry(11, 0.4, 8, 64),
    fresnelMat(lane[0], 1.2, 1.6, {
      fog: false,
    })
  );
  ringHolo2.position.y = TH + 22;
  ringHolo2.rotation.x = Math.PI / 2.1;
  tower.add(ringHolo2);
  const grade = {
    tint: [0.97, 0.97, 1.07],
    sat: 1.26,
    con: 1.12,
    vig: 0.4,
    ca: 0,
    flash: [0, 0, 0],
    lift: [0.004, 0.003, 0.026],
    th: 0.7,
  };
  let glitchK = 0;
  __S('Papan neon & layar kecil');
  const miniSlots = slots.filter((s, i) => i % 7 === 3).slice(0, 6),
    MNN = miniSlots.length;
  const miniGeo = new THREE.BufferGeometry(),
    mPos = new Float32Array(MNN * 12),
    mUv = new Float32Array(MNN * 8),
    mIdx = [];
  const minis = miniSlots.map((s, k) => {
    mUv.set([0, 1, 1, 1, 0, 0, 1, 0], k * 8);
    const b = k * 4;
    mIdx.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
    return {
      slot: s,
      y: 16 + rnd() * 10,
      rot: s.side < 0 ? 1 : -1,
    };
  });
  miniGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(mPos, 3).setUsage(THREE.DynamicDrawUsage)
  );
  miniGeo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
  miniGeo.setIndex(mIdx);
  const miniMesh = add(new THREE.Mesh(miniGeo, board.screen.material));
  miniMesh.frustumCulled = false;
  miniMesh.userData.part = 'Papan neon & layar kecil';
  __S('Mobil terbang');
  const CARN = q === 'high' ? 12 : 7;
  const carBody = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.4, 0.7, 1.2),
    new THREE.MeshStandardMaterial({
      color: 0x22203a,
      metalness: 0.6,
      roughness: 0.4,
    }),
    CARN
  );
  const carTl = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.2, 0.25, 1.0),
    new THREE.MeshBasicMaterial({
      color: 0xff2a4a,
    }),
    CARN
  );
  const carHl = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.2, 0.25, 1.0),
    new THREE.MeshBasicMaterial({
      color: 0xcff8ff,
    }),
    CARN
  );
  const carGlowMat = new THREE.MeshBasicMaterial({
    map: glowTex('rgba(255,60,90,0.9)'),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  carGlowMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <project_vertex>',
      'vec4 mvPosition = viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz, 1.0); mvPosition.xy += position.xy*length(instanceMatrix[0].xyz); gl_Position = projectionMatrix*mvPosition;'
    );
  };
  carGlowMat.customProgramCacheKey = () => 'carGlowBB';
  const carGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(4, 2), carGlowMat, CARN);
  [carBody, carTl, carHl, carGlow].forEach((m) => {
    m.frustumCulled = false;
    m.userData.part = 'Mobil terbang';
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
  });
  const cars = [];
  for (let i = 0; i < CARN; i++) {
    const dir = rnd() < 0.5 ? 1 : -1,
      side = rnd() < 0.5 ? -1 : 1;
    cars.push({
      ry: dir > 0 ? -Math.PI / 2 : Math.PI / 2,
      position: new THREE.Vector3(side * (6.8 + rnd() * 2.2), 16 + rnd() * 18, -20 - rnd() * 220),
      v: (22 + rnd() * 18) * dir,
      visible: true,
    });
  }
  const _cm = new THREE.Matrix4(),
    _cr = new THREE.Matrix4(),
    _co = new THREE.Matrix4(),
    _cz = new THREE.Matrix4().makeScale(0, 0, 0);
  const placeCars = () => {
    cars.forEach((c, i) => {
      if (!c.visible) {
        [carBody, carTl, carHl, carGlow].forEach((m) => m.setMatrixAt(i, _cz));
        return;
      }
      _cm.makeRotationY(c.ry).setPosition(c.position);
      carBody.setMatrixAt(i, _cm);
      carTl.setMatrixAt(i, _co.multiplyMatrices(_cm, _cr.makeTranslation(-1.25, 0, 0)));
      carHl.setMatrixAt(i, _co.multiplyMatrices(_cm, _cr.makeTranslation(1.25, 0, 0)));
      carGlow.setMatrixAt(i, _co.multiplyMatrices(_cm, _cr.makeTranslation(-1.6, 0, 0)));
    });
    [carBody, carTl, carHl, carGlow].forEach((m) => (m.instanceMatrix.needsUpdate = true));
  };
  placeCars();
  __S('Paus hologram');
  const whaleA = makeHoloWhale(
    '#2f8fe8',
    '#0f2f86',
    '#f2dca6',
    q === 'high' ? 300 : 160,
    '#7ff8ff'
  );
  scene.add(whaleA.group);
  const whaleB = makeHoloWhale(
    '#c34fd8',
    '#3a1680',
    '#ffd0ee',
    q === 'high' ? 220 : 120,
    '#ff8ff0'
  );
  scene.add(whaleB.group);
  whaleB.group.visible = false;
  whaleB.k = 0;
  const TCX = 0,
    TCZ = -160;
  let wA = 0,
    wBa = Math.PI,
    feverW0 = -99,
    wDanceUntil = 0;
  const FEVER_W = 3.4;
  const wPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6, 8, -118),
    new THREE.Vector3(0, 18, -78),
    new THREE.Vector3(3, 32, -60),
    new THREE.Vector3(6, 58, -72),
    new THREE.Vector3(9, 88, -98),
    new THREE.Vector3(42, 98, -145),
    new THREE.Vector3(18, 106, -200),
    new THREE.Vector3(-36, 100, -178),
    new THREE.Vector3(-38, 94, -128),
  ]);
  const _wp = new THREE.Vector3(),
    _wv = new THREE.Vector3(),
    _wl = new THREE.Vector3();
  const circlePos = (a, R, y, out) => out.set(TCX + Math.sin(a) * R, y, TCZ + Math.cos(a) * R);
  function orientWhale(w, pos, vel, bank) {
    w.group.position.copy(pos);
    _wl.copy(pos).add(vel);
    w.group.lookAt(_wl);
    w.group.rotateZ(bank);
  }
  __S('Lalu lintas udara');
  const TRN = q === 'high' ? 90 : 50,
    trafGeo = new THREE.BoxGeometry(1.6, 0.35, 0.35);
  const trafXV = new Float32Array(TRN * 4),
    trafU = {
      value: 0,
    };
  const trafMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  trafMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTraf = trafU;
    sh.vertexShader =
      'attribute vec2 aXV; uniform float uTraf;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x += mod(aXV.x + aXV.y*uTraf + 200.0, 400.0) - 200.0;'
      );
  };
  trafMat.customProgramCacheKey = () => 'sibTraf';
  const trafM = new THREE.InstancedMesh(trafGeo, trafMat, TRN * 2);
  trafM.frustumCulled = false;
  trafM.userData.part = 'Lalu lintas udara';
  {
    const o3 = new THREE.Object3D(),
      cols = [new THREE.Color('#fff4e0'), new THREE.Color('#ff2a50')];
    for (let dir = 0; dir < 2; dir++)
      for (let i = 0; i < TRN; i++) {
        const n = dir * TRN + i,
          lane3 = i % 3;
        trafXV[n * 2] = -200 + rnd() * 400;
        trafXV[n * 2 + 1] = (18 + rnd() * 10) * (dir ? 1 : -1);
        o3.position.set(0, 88 + lane3 * 7 + dir * 2.2, -70 - lane3 * 25);
        o3.updateMatrix();
        trafM.setMatrixAt(n, o3.matrix);
        trafM.setColorAt(n, cols[dir]);
      }
  }
  trafGeo.setAttribute('aXV', new THREE.InstancedBufferAttribute(trafXV.subarray(0, TRN * 4), 2));
  add(trafM);
  __S('Jalan basah');
  const roadTex = canvasTex(64, 256, (x, w, h) => {
    x.fillStyle = '#07041a';
    x.fillRect(0, 0, w, h);
    [
      [8, lane[0]],
      [56, lane[2]],
      [32, '#ffffff'],
    ].forEach(([px, c], k) => {
      const g = x.createLinearGradient(px - 6, 0, px + 6, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = k === 2 ? 0.25 : 0.5;
      x.fillStyle = g;
      for (let y = 0; y < h; y += k === 2 ? 32 : 4) x.fillRect(px - 6, y, 12, k === 2 ? 16 : 4);
    });
    x.globalAlpha = 1;
  });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(6, 40);
  const road = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(240, 600),
      new THREE.MeshBasicMaterial({
        map: roadTex,
        color: 0x8c8c8c,
      })
    )
  );
  road.rotation.x = -Math.PI / 2;
  road.position.z = -250;
  __S('Hujan');
  const rainN = q === 'high' ? 900 : 400,
    rainGeo = new THREE.BufferGeometry(),
    rainPos = new Float32Array(rainN * 6);
  for (let i = 0; i < rainN; i++) {
    const x = -40 + rnd() * 80,
      y = rnd() * 50,
      z = -rnd() * 120;
    rainPos.set([x, y, z, x - 0.25, y - 1.6, z], i * 6);
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({
      color: 0x9fdcff,
      transparent: true,
      opacity: 0.35,
    })
  );
  rain.frustumCulled = false;
  scene.add(rain);
  __S('Sorot & laser');
  const beamMat = (c) => {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        col: {
          value: new THREE.Color(c),
        },
        opacity: {
          value: 0,
        },
      },
      vertexShader:
        'varying float vA; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix)*normal); vec3 v = normalize(cameraPosition - w.xyz); vA = pow(uv.y, 1.6)*pow(abs(dot(n, v)), 1.5); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader:
        'uniform vec3 col; uniform float opacity; varying float vA; void main(){ gl_FragColor = vec4(col*vA*opacity*1.6, 1.0); }',
    });
    Object.defineProperty(m, 'opacity', {
      get() {
        return m.uniforms.opacity.value;
      },
      set(v) {
        m.uniforms.opacity.value = v;
      },
    });
    return m;
  };
  const beams = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(7, 90, 24, 10, true), beamMat(lane[i]));
    m.position.set(-30 + i * 30, 45, -90);
    scene.add(m);
    return m;
  });
  const lasers = Array.from(
    {
      length: 10,
    },
    (_, i) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 160, 6, 1, true),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(lane[i % 4]),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      m.geometry.translate(0, 80, 0);
      m.position.set(
        (i % 2 ? 1 : -1) * (16 + (i >> 1) * 9),
        40 + (i % 3) * 8,
        -100 - (i >> 1) * 10
      );
      scene.add(m);
      return m;
    }
  );
  __S('Huruf Hangul (OD)');
  const hangul = ['소', '리', '러', '시', '빛', '밤', '꿈', '별'].map((ch, k) => {
    const n = q === 'high' ? 60 : 30,
      g = new THREE.BufferGeometry(),
      p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([-50 + rnd() * 100, rnd() * 60, -22 - rnd() * 78], i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const tex = canvasTex(64, 64, (x) => {
      x.font = "52px 'Do Hyeon', sans-serif";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.shadowColor = '#00ffd5';
      x.shadowBlur = 10;
      x.fillStyle = k % 2 ? '#00ffd5' : '#e6fffb';
      x.fillText(ch, 32, 34);
    });
    const m = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 2.6,
        map: tex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    m.frustumCulled = false;
    scene.add(m);
    return {
      m,
      p,
      n,
    };
  });
  __S('Drone tulisan (combo)');
  const DN = q === 'high' ? 420 : 240,
    dGeo = new THREE.BufferGeometry(),
    dPos = new Float32Array(DN * 3),
    dCol = new Float32Array(DN * 3),
    dHome = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) {
    const x = -60 + rnd() * 120,
      y = 30 + rnd() * 30,
      z = -60 - rnd() * 60;
    dHome.set([x, y, z], i * 3);
    const c = new THREE.Color(lane[i % 4]);
    dCol.set([c.r, c.g, c.b], i * 3);
  }
  dPos.set(dHome);
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  const drones = new THREE.Points(
    dGeo,
    new THREE.PointsMaterial({
      size: 0.85,
      map: glowTex('rgba(255,255,255,1)'),
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  drones.frustumCulled = false;
  scene.add(drones);
  let dTarget = null,
    dT0 = -99;
  try {
    ['소리RUSH', '200 COMBO', '300 COMBO', '400 COMBO', '500 COMBO'].forEach((s) =>
      textPoints(s, DN, 70)
    );
  } catch (e) {}
  __S('Cincin gelombang (combo)');
  const waves = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.012, 4, 96),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(i === 1 ? lane[0] : '#00ffd5'),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(0, SBOT + 30, TZ + 12);
    m.visible = false;
    scene.add(m);
    return m;
  });
  let waveT0 = -99,
    partyT0 = -99,
    crownT0 = -99,
    crownN = 100;
  __S('Papan takeover (combo)');
  const ticker = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      transparent: true,
      fog: false,
      depthWrite: false,
    })
  );
  ticker.visible = false;
  tower.add(ticker);
  const crownBase = crownSign.material.map,
    crownTex = {};
  [100, 200, 300, 400, 500].forEach((n) => {
    crownTex[n] = canvasTex(512, 64, (x, w, h) => {
      x.fillStyle = 'rgba(5,2,15,0.92)';
      x.fillRect(0, 0, w, h);
      x.font = "50px 'Do Hyeon', sans-serif";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.shadowColor = lane[0];
      x.shadowBlur = 18;
      x.fillStyle = '#fff';
      x.fillText(n + '  COMBO!', w / 2, h / 2 + 3);
      x.strokeStyle = '#00ffd5';
      x.lineWidth = 4;
      x.strokeRect(4, 4, w - 8, h - 8);
    });
  });
  ticker.material.map = crownTex[100];
  __S('Drone teman');
  const buddy = makeCuteDrone();
  const drone = buddy.group;
  scene.add(drone);
  scene.userData.preTex = (scene.userData.preTex || []).concat(
    Object.values(crownTex),
    buddy.faceList
  );
  let dizzyUntil = 0;
  let droneSpin = 0,
    droneSad = 0,
    hitFlash = 0;
  let surgeUntil = 0,
    laserUntil = 0,
    worldZ = 0,
    hackK = 0;
  const _o = new THREE.Object3D();
  function update(info) {
    const t = performance.now() / 1000,
      dt = info.dt;
    aimCamera(camera, info, {});
    const speed = (info.menu ? 10 : 16) + (info.combo || 0) * 0.12;
    worldZ += speed * dt;
    slots.forEach((s) => {
      let z = (s.z + worldZ) % SPAN;
      if (z > 20) z -= SPAN;
      s.cz = z;
      _o.position.set(s.x, s.h / 2, z);
      _o.scale.set(1, s.h, 1);
      _o.rotation.set(0, 0, 0);
      _o.updateMatrix();
      blds[s.kind].setMatrixAt(s.ii, _o.matrix);
    });
    blds.forEach((b) => (b.instanceMatrix.needsUpdate = true));
    signs.forEach((g, k) => {
      const s = g.slot,
        kd = KINDS[s.kind];
      quadAt(
        sPos,
        k,
        s.x - s.side * (kd.w / 2 + 0.15),
        Math.min(g.y, s.h - 3),
        s.cz,
        3.5,
        1.75,
        g.rot
      );
      const a = Math.sin(t * 9 + g.ph) > -0.88 ? 0.55 + 0.45 * info.pulse : 0.2;
      for (let v = 0; v < 4; v++) sCol[k * 16 + v * 4 + 3] = a;
    });
    signGeo.attributes.position.needsUpdate = true;
    signGeo.attributes.color.needsUpdate = true;
    minis.forEach((g, k) => {
      const s = g.slot,
        kd = KINDS[s.kind],
        on = !info.menu && Math.abs(s.cz) > 6;
      quadAt(
        mPos,
        k,
        s.x - s.side * (kd.w / 2 + 0.2),
        Math.min(g.y, s.h - 4),
        s.cz,
        on ? 4 : 0,
        on ? 2.25 : 0,
        g.rot
      );
    });
    miniGeo.attributes.position.needsUpdate = true;
    let bass = 0.5,
      mid = 0.5,
      hi = 0.5;
    if (info.eq) {
      const avg = (a, b) => {
        let s = 0;
        for (let i = a; i < b; i++) s += info.eq[i];
        return s / (b - a) / 255;
      };
      bass = avg(1, 6);
      mid = avg(8, 22);
      hi = avg(26, 48);
    }
    const surge = t < surgeUntil ? 1 : 0;
    hitFlash = Math.max(0, hitFlash - dt * 4);
    const boost =
      (info.od ? 1.5 : 1) *
      (1 + surge * (0.8 + 1.2 * info.pulse)) *
      (info.fever ? 1.2 : 1) *
      (1 + hitFlash * 0.5) *
      (1 + Math.min(1, (info.combo || 0) / 150) * 0.4);
    mats[0].uniforms.boost.value = (0.6 + 0.9 * bass) * boost;
    mats[1].uniforms.boost.value = (0.6 + 0.9 * mid) * boost;
    mats[2].uniforms.boost.value = (0.6 + 0.9 * hi) * boost;
    mats.forEach((m) => {
      m.uniforms.time.value = t % 1000;
      if (scene.fog) m.uniforms.fogC.value.copy(scene.fog.color);
    });
    skyline.material.uniforms.time.value = t % 1000;
    skyline.material.uniforms.boost.value = 0.8 + 0.4 * info.pulse + (info.fever ? 0.4 : 0);
    hackK += ((info.od ? 1 : 0) - hackK) * Math.min(1, dt * 3);
    const hack = hackK > 0.5;
    mats.forEach((m) => (m.uniforms.hack.value = hackK));
    road.material.map.offset.y = -worldZ / 15;
    road.material.color.setScalar(0.5 + 0.45 * info.pulse);
    if (scene.fog) scene.fog.color.setHex(hack ? 0x2a0510 : 0x1a0a36);
    const hr = info.hasVideo && hackK > 0.02 ? boardNdc(board, camera) : null;
    hangul.forEach(({ m, p, n }) => {
      m.material.opacity = hackK * 0.95;
      if (hackK < 0.02) return;
      for (let i = 0; i < n; i++) {
        p[i * 3 + 1] -= dt * (14 + (i % 5) * 4);
        if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 60;
        if (hr) {
          _v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
          if (inNdc(_v, camera, hr))
            p[i * 3] = Math.sign(p[i * 3] || 1) * (Math.abs(p[i * 3]) + 18);
        }
      }
      m.geometry.attributes.position.needsUpdate = true;
    });
    frameMat.color.set(lane[Math.floor(t * 2) % 4]);
    const glitch = Math.random() < (info.od ? 0.25 : 0.03);
    board.screen.position.x = glitch ? (Math.random() - 0.5) * 1.5 : 0;
    board.screen.material.color.setRGB(glitch ? 1.3 : 1, glitch ? 0.7 : 1, 1);
    beacon.material.opacity = 0.4 + 0.6 * info.pulse;
    ledMat.uniforms.time.value = t % 1000;
    ledMat.uniforms.k.value = 0.7 + 0.6 * info.pulse + (info.fever ? 0.5 : 0);
    ringHolo.rotation.z += dt * 0.6;
    ringHolo2.rotation.z -= dt * 0.9;
    ringHolo.position.y = ringHolo2.position.y = TH + 22 + Math.sin(t * 1.2) * 1.5;
    glitchK = Math.max(0, glitchK - dt * 2);
    if (info.od && Math.random() < dt * 3) glitchK = 1;
    grade.tint[0] = 0.97 + hackK * 0.25;
    grade.tint[1] = 0.97 - hackK * 0.3;
    grade.tint[2] = 1.07 - hackK * 0.25;
    grade.con = 1.12 + hackK * 0.12;
    grade.ca = glitchK * 1.6 + (t < surgeUntil ? 0.4 * info.pulse : 0);
    grade.sat = 1.26 + (info.fever ? 0.1 : 0);
    const showB = !info.menu;
    board.group.visible = scan.visible = showB;
    frameBars.forEach((f) => (f.visible = showB));
    board.update(info);
    const nr = info.hasVideo ? boardNdc(board, camera) : null;
    cars.forEach((c) => {
      c.position.z += c.v * dt;
      if (c.position.z > 12) c.position.z = -240;
      if (c.position.z < -240) c.position.z = 12;
      c.visible = !nr || !inNdc(c.position, camera, nr);
    });
    placeCars();
    const fk = (t - feverW0) / FEVER_W,
      dancing = t < wDanceUntil;
    whaleA.U.glitch.value += ((info.od ? 1 : 0) - whaleA.U.glitch.value) * Math.min(1, dt * 4);
    whaleB.U.glitch.value = whaleA.U.glitch.value;
    whaleA.U.k.value = 0.85 + 0.35 * info.pulse;
    if (fk >= 0 && fk < 1) {
      const e = fk < 0.5 ? 2 * fk * fk : 1 - Math.pow(-2 * fk + 2, 2) / 2;
      wPath.getPointAt(e, _wp);
      wPath.getTangentAt(e, _wv);
      orientWhale(whaleA, _wp, _wv, -0.25 * Math.sin(Math.PI * fk));
      wA = Math.atan2(_wp.x - TCX, _wp.z - TCZ);
    } else {
      wA += dt * (dancing ? 0.95 : 0.22);
      circlePos(
        wA,
        dancing ? 40 : 45,
        (dancing ? 96 : 94) + Math.sin(t * 0.5) * 4 + (dancing ? Math.sin(wA * 2) * 6 : 0),
        _wv
      );
      if (whaleA.group.position.lengthSq() < 1) whaleA.group.position.copy(_wv);
      _wp.copy(whaleA.group.position).lerp(_wv, Math.min(1, dt * 2.5));
      circlePos(wA + 0.05, dancing ? 40 : 45, _wv.y, _wl);
      _wl.sub(_wv);
      orientWhale(whaleA, _wp, _wl, 0.18);
    }
    whaleA.animate(t, dt, camera, fk >= 0 && fk < 1 ? 1.8 : dancing ? 1.5 : 1);
    whaleB.k += ((dancing ? 1 : 0) - whaleB.k) * Math.min(1, dt * 1.5);
    whaleB.U.k.value = whaleB.k * (0.85 + 0.35 * info.pulse);
    whaleB.group.visible = whaleB.k > 0.02;
    if (whaleB.group.visible) {
      wBa = wA + Math.PI;
      circlePos(wBa, 54, 90 + Math.sin(t * 0.7 + 1) * 5 - Math.sin(wBa * 2) * 6, _wp);
      if (whaleB.k < 0.05) whaleB.group.position.copy(_wp);
      _wv.copy(whaleB.group.position).lerp(_wp, Math.min(1, dt * 2.5));
      circlePos(wBa + 0.05, 54, _wp.y, _wl);
      _wl.sub(_wp);
      orientWhale(whaleB, _wv, _wl, 0.22);
      whaleB.animate(t, dt, camera, 1.5);
    }
    trafU.value = (trafU.value + dt) % 2000;
    for (let i = 0; i < rainN; i++) {
      const o = i * 6;
      let y = rainPos[o + 1] - 60 * dt,
        z = rainPos[o + 2] + speed * dt;
      if (y < 0) {
        y += 50;
      }
      if (z > 5) z -= 120;
      rainPos[o + 1] = y;
      rainPos[o + 2] = z;
      rainPos[o + 4] = y - 1.6;
      rainPos[o + 5] = z;
    }
    rainGeo.attributes.position.needsUpdate = true;
    beams.forEach((b, i) => {
      b.material.opacity =
        surge || info.fever
          ? (surge ? 0.18 : 0.08) + 0.1 * info.pulse
          : Math.max(0, b.material.opacity - dt);
      b.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.5;
      b.rotation.x = 0.2 + Math.cos(t * 1.1 + i) * 0.2;
    });
    const lz = t < laserUntil ? 1 : info.fever ? 0.45 : 0;
    lasers.forEach((m, i) => {
      if (m.userData.x0 == null) m.userData.x0 = m.position.x;
      m.position.x = m.userData.x0 + (info.hasVideo ? Math.sign(m.userData.x0) * 16 : 0);
      m.material.opacity = lz * (0.5 + 0.5 * info.pulse);
      m.rotation.z = Math.sin(t * (1.2 + i * 0.13) + i) * 0.9;
      m.rotation.x = -0.5 + Math.cos(t * 0.9 + i) * 0.35;
    });
    const dk = t - dT0;
    if (dTarget && dk < 9 && !info.hasVideo) {
      drones.material.opacity =
        Math.min(1, dk * 2) *
        (dk > 8 ? 9 - dk : 1) *
        (0.82 + 0.18 * (Math.sin(t * 22) > 0 ? 1 : 0));
      const k = smooth(dk / 1.8) * (dk > 6.5 ? 1 - smooth((dk - 6.5) / 1.5) : 1);
      const dy = info.hasVideo ? 66 : 40;
      for (let i = 0; i < DN; i++) {
        const tx = dTarget[i][0],
          ty = dy + dTarget[i][1],
          tz = -90;
        dPos[i * 3] = dHome[i * 3] + (tx - dHome[i * 3]) * k;
        dPos[i * 3 + 1] =
          dHome[i * 3 + 1] + (ty - dHome[i * 3 + 1]) * k + Math.sin(t * 3 + i) * 0.15;
        dPos[i * 3 + 2] = dHome[i * 3 + 2] + (tz - dHome[i * 3 + 2]) * k;
      }
      dGeo.attributes.position.needsUpdate = true;
    } else drones.material.opacity = 0;
    drone.visible = !!info.inGame;
    if (info.inGame) {
      screenPoint(camera, 0.7, 0.1, 24, drone.position);
      droneSpin = Math.max(0, droneSpin - dt * 1.5);
      droneSad = Math.max(0, droneSad - dt * 1.2);
      drone.position.y += Math.sin(t * 2.2) * 0.5 - droneSad * 2;
      drone.lookAt(camera.position);
      buddy.tilt.rotation.set(
        0.12 + droneSad * 0.35,
        droneSpin * Math.PI * 2 + Math.sin(t * 0.7) * 0.35,
        Math.sin(t * 1.3) * 0.12 +
          (t < dizzyUntil ? Math.sin(t * 14) * 0.25 : (Math.random() - 0.5) * droneSad * 0.4)
      );
      buddy.face(
        t < dizzyUntil ? 'dizzy' : droneSad > 0.3 ? 'sad' : droneSpin > 0.12 ? 'sparkle' : 'happy'
      );
      buddy.animate(t, dt);
      buddy.glow.material.opacity = droneSad > 0.3 ? 0.25 : 0.45 + 0.35 * info.pulse;
    }
    const wk = t - waveT0;
    waves.forEach((m, i) => {
      const k = (wk - i * 0.45) / 2.4;
      m.visible = k > 0 && k < 1;
      if (!m.visible) return;
      const R = 6 + k * 150;
      m.scale.set(R, R, R * 0.6);
      m.material.opacity = (1 - k) * (0.9 + 0.1 * info.pulse);
    });
    const pk = t - partyT0;
    const party =
      pk < 2.4
        ? (pk < 1.2 ? 1 : 1 - (pk - 1.2) / 1.2) * (0.6 + 0.4 * (Math.sin(pk * 18) > 0 ? 1 : 0))
        : 0;
    mats.forEach((m) => (m.uniforms.party.value = party));
    const ck = t - crownT0,
      take = ck >= 0 && ck < 4.2;
    crownSign.material.map = take ? crownTex[crownN] : crownBase;
    ticker.visible = take;
    if (take) {
      const bw = board.w,
        by = SBOT + board.h + 4.2;
      ticker.material.map = crownTex[crownN];
      ticker.scale.set(bw * 0.9, (bw * 0.9) / 8, 1);
      ticker.position.set(0, by, 10.6);
      waves.forEach((m) => (m.position.y = SBOT + board.h * 0.5));
    }
    const cg = take && (ck < 0.6 || ck > 3.8) && Math.random() < 0.6;
    crownSign.position.x = ticker.position.x = cg ? (Math.random() - 0.5) * 3 : 0;
    crownSign.material.color.setRGB(cg ? 1.4 : 1, cg ? 0.6 : 1, 1);
    ticker.material.color.copy(crownSign.material.color);
  }
  const cinePos = new THREE.Vector3(),
    cineLook = new THREE.Vector3();
  function cineTarget(k) {
    const e = Math.sin(Math.PI * Math.min(1, k)),
      wp = whaleA.group.position;
    cinePos.set(Math.max(-8, Math.min(8, wp.x * 0.2)), 14 + 22 * e, -40 * e);
    cineLook.copy(wp);
    return {
      pos: cinePos,
      look: cineLook,
      w: 0.85 * e,
    };
  }
  function trigger(kind, data) {
    const t = performance.now() / 1000;
    if (kind === 'hit') {
      hitFlash = data && data.j === 'perfect' ? 1 : 0.5;
      if (data && data.j === 'perfect') droneSpin = Math.min(1, droneSpin + 0.3);
    }
    if (kind === 'miss') {
      droneSad = 1;
      if (data && data.combo >= 10) dizzyUntil = t + 1.6;
    }
    if (kind === 'fever') {
      surgeUntil = t + 3.5;
      laserUntil = t + 4.5;
      feverW0 = t;
    }
    if (kind === 'milestone') {
      const n = (data && data.combo) || 100;
      dTarget = textPoints(n === 100 ? '소리RUSH' : n + ' COMBO', DN, 70).map((p) => p.slice());
      dT0 = t;
      wDanceUntil = t + 9;
      laserUntil = t + 9;
      waveT0 = t;
      partyT0 = t;
      crownT0 = t;
      crownN = Math.min(500, Math.max(100, Math.round(n / 100) * 100));
    }
  }
  lowq(scene, q);
  if (window.__ultra3d)
    godRays(
      scene,
      new THREE.Vector3(0, TH + 16, TZ),
      new THREE.Vector3(0, -10, -40),
      4,
      0xff5fe0,
      0.14,
      30,
      170
    );
  __S(null);
  return {
    scene,
    camera,
    update,
    trigger,
    env,
    board,
    cineTarget,
    cineLen: FEVER_W,
    grade,
    intro: {
      x: -26,
      y: 22,
      z: 24,
      yaw: -0.5,
    },
  };
};
function makeCosmicPhoenix(q) {
  const hi = q === 'high',
    g = new THREE.Group();
  const U = {
    uTime: {
      value: 0,
    },
    uFlap: {
      value: 0.3,
    },
    uK: {
      value: 1,
    },
    cA: {
      value: new THREE.Color('#b84dff'),
    },
    cB: {
      value: new THREE.Color('#ff5fd2'),
    },
    cC: {
      value: new THREE.Color('#ffd8ff'),
    },
    cF: {
      value: new THREE.Color('#ff7a2e'),
    },
    bCore: {
      value: new THREE.Color('#ff6ad8'),
    },
    bEdge: {
      value: new THREE.Color('#9a45ff'),
    },
    bStar: {
      value: new THREE.Color('#7fc8ff'),
    },
  };
  const prof = [
    [-3.2, 0.25],
    [-2.2, 0.62],
    [-0.6, 0.95],
    [0.6, 0.85],
    [1.5, 0.48],
    [2.6, 0.3],
    [3.8, 0.27],
    [4.6, 0.34],
    [5.15, 0.4],
    [5.6, 0.22],
    [6.4, 0.02],
  ];
  const R = (z) => {
    for (let i = 0; i < prof.length - 1; i++) {
      const [z0, r0] = prof[i],
        [z1, r1] = prof[i + 1];
      if (z <= z1) {
        const f = Math.max(0, (z - z0) / (z1 - z0)),
          s = f * f * (3 - 2 * f);
        return r0 + (r1 - r0) * s;
      }
    }
    return 0.02;
  };
  const YC = (z) =>
    z < 1.2 ? 0 : z < 4.6 ? -Math.sin(((z - 1.2) / 3.4) * Math.PI) * 0.45 : -(z - 4.6) * 0.32;
  const NZ = hi ? 48 : 32,
    NA = hi ? 14 : 10,
    bp = [],
    bz = [],
    bi = [];
  for (let i = 0; i <= NZ; i++) {
    const z = -3.2 + (i * 9.6) / NZ,
      r = R(z),
      yc = YC(z);
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA) * Math.PI * 2;
      bp.push(Math.cos(a) * r, yc + Math.sin(a) * r, z);
      bz.push(z);
    }
  }
  for (let i = 0; i < NZ; i++)
    for (let j = 0; j < NA; j++) {
      const a = i * (NA + 1) + j,
        b = a + NA + 1;
      bi.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const bG = new THREE.BufferGeometry();
  bG.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bG.setAttribute('aZ', new THREE.Float32BufferAttribute(bz, 1));
  bG.setIndex(bi);
  bG.computeVertexNormals();
  const bodyMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: U,
    vertexShader: `attribute float aZ; varying float vZ; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ vZ = aZ; vL = position; vec4 w = modelMatrix*vec4(position, 1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, uK; uniform vec3 bCore, bEdge, bStar, cF; varying float vZ; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719)))*43758.5453); }
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), vV)), 1.8);
        float chest = exp(-pow((vZ + 0.2)/1.6, 2.0));
        vec3 c = mix(bEdge, bCore, 0.4 + 0.6*f)*(0.42 + 1.0*f);
        vec3 sp = floor(vL*7.0); float st = step(0.93, h3(sp))*(0.6 + 0.4*sin(uTime*4.0 + h3(sp + 3.0)*30.0));
        c += bStar*chest*(0.35 + st*1.6);
        c = mix(c, cF*0.9, smoothstep(5.75, 6.2, vZ));
        gl_FragColor = vec4(c*uK, 1.0); }`,
  });
  g.add(new THREE.Mesh(bG, bodyMat));
  const fp = [],
    fuv = [],
    fs = [],
    fu = [],
    fi = [],
    fk = [],
    fx = [];
  const quad = (B, D, L, w, side, kind, uVal) => {
    const Sx = D[2],
      Sz = -D[0],
      n = fp.length / 3;
    [
      [-0.5, 0, 0],
      [0.5, 1, 0],
      [-0.5, 0, 1],
      [0.5, 1, 1],
    ].forEach(([o, u, v]) => {
      const x = B[0] + D[0] * L * v + Sx * w * o,
        y = B[1] + D[1] * L * v,
        z = B[2] + D[2] * L * v + Sz * w * o;
      fp.push(x, y, z);
      fuv.push(u, v);
      fs.push(side);
      fu.push(uVal != null ? uVal : Math.min(1, Math.abs(x) / 12));
      fi.push(0);
      fk.push(kind);
    });
    fx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  };
  for (const s of [-1, 1]) {
    const rows = [
      [
        hi ? 18 : 12,
        0.8,
        10.8,
        0.0,
        0.0,
        (u) => 3.4 + 3.6 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5),
        1.5,
        1.5,
      ],
      [hi ? 14 : 10, 0.7, 8.8, 0.65, 0.06, (u) => 2.3 + 1.3 * u, 1.4, 1.15],
      [hi ? 11 : 8, 0.6, 6.6, 1.2, 0.12, () => 1.5, 1.25, 0.85],
      [hi ? 8 : 6, 0.6, 4.6, 1.6, 0.18, () => 0.95, 0.9, 0.6],
    ];
    rows.forEach(([n, x0, x1, dz, dy, len, w, fan]) => {
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1),
          x = x0 + (x1 - x0) * u,
          a = fan * Math.pow(u, 1.15) * 1.1;
        quad(
          [s * x, 0.1 + dy, 0.7 + dz + x * 0.34 + x * x * 0.02],
          [s * Math.sin(a), -0.03, -Math.cos(a)],
          len(u),
          w,
          s,
          0
        );
      }
    });
  }
  for (let k = 0; k < 5; k++) {
    const a = (k - 2) * 0.32;
    quad(
      [0, YC(5.0) + 0.3, 5.0 - Math.abs(k - 2) * 0.12],
      [Math.sin(a) * 0.5, 0.78, -0.38],
      1.0 + (2 - Math.abs(k - 2)) * 0.3,
      0.32,
      0,
      2,
      0
    );
  }
  const TN = hi ? 16 : 12,
    TS = hi ? 12 : 9;
  for (let ti = 0; ti < TN; ti++) {
    const r1 = Math.sin(ti * 12.9898) * 0.5 + 0.5,
      r2 = Math.sin(ti * 78.233) * 0.5 + 0.5;
    const ang = (ti / (TN - 1) - 0.5) * 0.85 + (r1 - 0.5) * 0.15,
      Lt = 15 + r2 * 11 - Math.abs(ang) * 8,
      dx = Math.sin(ang),
      dz = -Math.cos(ang),
      wt = 0.3 + r1 * 0.45;
    for (let k = 0; k < TS; k++) {
      const s0 = k / TS,
        s1 = (k + 1) / TS,
        n = fp.length / 3;
      for (const sv of [s0, s1]) {
        const wv = wt * (0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, sv * 1.1)));
        for (const side of [-0.5, 0.5]) {
          fp.push(
            dx * Lt * sv + side * wv * -dz,
            -0.2 - sv * sv * 1.5,
            -3.0 + dz * Lt * sv + side * wv * dx
          );
          fuv.push(side + 0.5, sv);
          fs.push(0);
          fu.push(sv);
          fi.push(ti * 1.7 + r2 * 6.0);
          fk.push(1);
        }
      }
      fx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
  }
  const fG = new THREE.BufferGeometry();
  fG.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fG.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  fG.setAttribute('aSide', new THREE.Float32BufferAttribute(fs, 1));
  fG.setAttribute('aU', new THREE.Float32BufferAttribute(fu, 1));
  fG.setAttribute('aI', new THREE.Float32BufferAttribute(fi, 1));
  fG.setAttribute('aKind', new THREE.Float32BufferAttribute(fk, 1));
  fG.setIndex(fx);
  const featherMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: U,
    vertexShader: `attribute float aSide, aU, aI, aKind; uniform float uFlap, uTime; varying vec2 vUv; varying float vU, vKind;
      void main(){ vec3 p = position; vUv = uv; vU = aU; vKind = aKind;
        if (aKind < 0.5){ if (abs(aSide) > 0.5){ vec2 rel = vec2(p.x - aSide*0.6, p.y - 0.1); float th = aSide*uFlap*(0.5 + 0.8*aU); float c = cos(th), s = sin(th);
            p.x = aSide*0.6 + rel.x*c - rel.y*s; p.y = 0.1 + rel.x*s + rel.y*c; p.z += abs(uFlap)*aU*aU*0.7; } }
        else if (aKind < 1.5){ float s = aU; p.x += sin(uTime*1.7 - s*4.2 + aI)*s*s*2.2; p.y += sin(uTime*2.3 - s*5.0 + aI*1.3)*s*1.3; }
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 cA, cB, cC, cF; uniform float uK, uTime; varying vec2 vUv; varying float vU, vKind;
      void main(){ float y = vUv.y, x = abs(vUv.x - 0.5)*2.0; vec3 col; float a;
        if (vKind > 0.5 && vKind < 1.5){
          float core = 1.0 - smoothstep(0.0, 0.85, x); float spark = step(0.985, fract(sin(floor(y*60.0)*91.7 + vUv.x)*4375.5))*0.8;
          col = mix(cB, cA, y*0.8) + cC*core*core*0.3; a = (core*0.32 + spark)*(1.0 - smoothstep(0.75, 1.0, y))*smoothstep(0.0, 0.08, y);
        } else {
          float w = 1.0 - pow(y, 2.4)*0.82;
          float inside = 1.0 - smoothstep(w*0.9, w, x);
          float rim = smoothstep(w*0.6, w*0.9, x)*inside + smoothstep(0.88, 1.0, y)*inside*0.6;
          float vein = (1.0 - smoothstep(0.0, 0.07, x))*inside*0.55;
          float barbs = step(0.72, fract(y*16.0 - x*3.0))*inside*0.18;
          col = mix(cA, cB, clamp(vU*1.1 + y*0.3, 0.0, 1.0));
          if (vKind > 1.5) col = mix(col, cF*1.4, smoothstep(0.35, 0.9, y));
          a = inside*0.13 + rim*0.75 + vein + barbs;
          col = mix(col, cC, rim*0.45);
        }
        gl_FragColor = vec4(col*a*uK, 1.0); }`,
  });
  const feathers = new THREE.Mesh(fG, featherMat);
  feathers.frustumCulled = false;
  g.add(feathers);
  const heart = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(120,170,255,1)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.35,
    })
  );
  heart.position.set(0, -0.1, 0);
  heart.scale.set(5, 5, 1);
  g.add(heart);
  const DN = hi ? 260 : 140,
    dPos = new Float32Array(DN * 3),
    dB = new Float32Array(DN).fill(-99),
    dS = new Float32Array(DN);
  for (let i = 0; i < DN; i++) dS[i] = Math.random();
  const dG = new THREE.BufferGeometry();
  dG.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dG.setAttribute('aBirth', new THREE.BufferAttribute(dB, 1));
  dG.setAttribute('aSeed', new THREE.BufferAttribute(dS, 1));
  const dustU = {
    uSuck: {
      value: 0,
    },
    uC: {
      value: new THREE.Vector3(),
    },
  };
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: U.uTime,
      cA: U.cA,
      cB: U.cB,
      cC: U.cC,
      uK: U.uK,
      uSuck: dustU.uSuck,
      uC: dustU.uC,
    },
    vertexShader: `attribute float aBirth, aSeed; uniform float uTime, uSuck; uniform vec3 uC; varying float vA; varying float vS;
      void main(){ float age = uTime - aBirth; vS = aSeed; vA = clamp(1.0 - age/2.0, 0.0, 1.0);
        vec3 p = position + vec3(sin(aSeed*40.0), cos(aSeed*23.0) - 0.8, sin(aSeed*71.0))*age*1.2;
        p = mix(p, uC, smoothstep(0.0, 1.8, age)*uSuck*0.9);
        vec4 mv = modelViewMatrix*vec4(p, 1.0); gl_PointSize = clamp((0.35 + aSeed*0.7)*(0.3 + vA)*900.0/max(-mv.z, 1.0), 0.0, 28.0)*step(0.001, vA);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 cA, cB, cC; uniform float uK; varying float vA; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d)*vA; vec3 c = vS < 0.4 ? cB : vS < 0.8 ? cA : cC; gl_FragColor = vec4(c*a*1.2*uK, 1.0); }`,
  });
  const dust = new THREE.Points(dG, dustMat);
  dust.frustumCulled = false;
  let di = 0,
    phase = 0,
    roll = 0;
  const _tl = new THREE.Vector3(),
    _pd = new THREE.Vector3(),
    _qa = new THREE.Quaternion();
  const Q_UP = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(0, 1, 0)
    )
  );
  function fly(pos, look, t, dt, pulse, flapBoost, poseW) {
    const pw = poseW || 0;
    phase += dt * ((2.4 + 6 * pulse + (flapBoost || 0)) * (1 - pw * 0.55));
    U.uFlap.value = (0.25 + 0.55 * Math.sin(phase)) * (1 - pw * 0.55) + pw * 0.12;
    U.uTime.value = t % 1000;
    _pd.subVectors(look, pos).normalize();
    if (!g.userData.dir) g.userData.dir = _pd.clone();
    const prev = g.userData.dir;
    const turn = prev.x * _pd.z - prev.z * _pd.x;
    prev.copy(_pd);
    roll += (Math.max(-0.7, Math.min(0.7, -turn * 25)) - roll) * Math.min(1, dt * 3);
    g.position.copy(pos);
    g.lookAt(look);
    g.rotateZ(roll * (1 - pw));
    if (pw > 0) {
      _qa.copy(g.quaternion).slerp(Q_UP, pw);
      g.quaternion.copy(_qa);
    }
    heart.material.opacity = 0.2 + 0.2 * pulse;
    g.updateMatrixWorld();
    const ne = (hi ? 3 : 2) + (g.userData.emit || 0);
    for (let k = 0; k < ne; k++) {
      const s = Math.random();
      _tl
        .set((Math.random() - 0.5) * (1 + s * 8), -0.2 - s * s * 1.5, -3.0 - s * 20)
        .applyMatrix4(g.matrixWorld);
      dPos[di * 3] = _tl.x;
      dPos[di * 3 + 1] = _tl.y;
      dPos[di * 3 + 2] = _tl.z;
      dB[di] = t % 1000;
      di = (di + 1) % DN;
    }
    dG.attributes.position.needsUpdate = true;
    dG.attributes.aBirth.needsUpdate = true;
  }
  return {
    group: g,
    dust,
    U,
    dustU,
    fly,
  };
}
let _alienFaceTex = null;
function alienFaceTex() {
  if (_alienFaceTex) return _alienFaceTex;
  _alienFaceTex = canvasTex(384, 128, (x) => {
    for (let f = 0; f < 3; f++) {
      const ox = f * 128;
      x.save();
      x.translate(ox, 0);
      for (const s of [-1, 1]) {
        const gr = x.createRadialGradient(64 + s * 34, 82, 0, 64 + s * 34, 82, 14);
        gr.addColorStop(0, 'rgba(255,120,150,0.75)');
        gr.addColorStop(1, 'rgba(255,120,150,0)');
        x.fillStyle = gr;
        x.fillRect(64 + s * 34 - 16, 66, 32, 32);
      }
      if (f === 1) {
        x.strokeStyle = '#1a2440';
        x.lineWidth = 6;
        x.lineCap = 'round';
        for (const s of [-1, 1]) {
          x.beginPath();
          x.arc(64 + s * 24, 66, 13, Math.PI * 1.1, Math.PI * 1.9);
          x.stroke();
        }
        x.fillStyle = '#6a1020';
        x.beginPath();
        x.moveTo(46, 84);
        x.quadraticCurveTo(64, 112, 82, 84);
        x.closePath();
        x.fill();
        x.fillStyle = '#ff6b8a';
        x.beginPath();
        x.ellipse(64, 98, 8, 5, 0, 0, Math.PI * 2);
        x.fill();
      } else {
        const big = f === 2;
        for (const s of [-1, 1]) {
          const ex = 64 + s * 24,
            ey = 60,
            rx = big ? 17 : 15,
            ry = big ? 20 : 18;
          x.fillStyle = '#0d1430';
          x.beginPath();
          x.ellipse(ex, ey, rx + 2, ry + 2, 0, 0, Math.PI * 2);
          x.fill();
          const ir = x.createRadialGradient(ex, ey + 4, 2, ex, ey, ry);
          ir.addColorStop(0, '#9fe4ff');
          ir.addColorStop(0.55, '#2b8cff');
          ir.addColorStop(1, '#123a8a');
          x.fillStyle = ir;
          x.beginPath();
          x.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = '#060a1a';
          x.beginPath();
          x.ellipse(ex, ey + 2, big ? 5 : 8, big ? 6 : 10, 0, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = '#ffffff';
          x.beginPath();
          x.ellipse(ex - s * 5 - 3, ey - 7, 5, 6, 0, 0, Math.PI * 2);
          x.fill();
          x.beginPath();
          x.arc(ex + 5, ey + 7, 2.5, 0, Math.PI * 2);
          x.fill();
          x.strokeStyle = '#0d1430';
          x.lineWidth = 3;
          x.beginPath();
          x.moveTo(ex - s * 6, ey - ry - 2);
          x.lineTo(ex + s * 14, ey - ry - 7);
          x.stroke();
        }
        x.strokeStyle = '#2a3a2a';
        x.lineWidth = 2.5;
        for (const s of [-1, 1]) {
          x.beginPath();
          x.arc(64 + s * 24, 34, 12, Math.PI * 1.2, Math.PI * 1.8);
          x.stroke();
        }
        if (big) {
          x.fillStyle = '#4a0c18';
          x.beginPath();
          x.ellipse(64, 96, 7, 9, 0, 0, Math.PI * 2);
          x.fill();
        } else {
          x.fillStyle = '#6a1020';
          x.beginPath();
          x.moveTo(52, 88);
          x.quadraticCurveTo(64, 102, 76, 88);
          x.quadraticCurveTo(64, 93, 52, 88);
          x.fill();
        }
      }
      x.restore();
    }
  });
  return _alienFaceTex;
}
function mergeColored(parts) {
  const pos = [],
    nor = [],
    col = [],
    idx = [];
  let off = 0;
  const c = new THREE.Color();
  parts.forEach(([geo, color, mtx]) => {
    const gg = geo.index ? geo : geo;
    gg.applyMatrix4(mtx);
    const p = gg.attributes.position,
      n = gg.attributes.normal;
    c.set(color);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    if (gg.index) for (let i = 0; i < gg.index.count; i++) idx.push(gg.index.getX(i) + off);
    else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
const _M4 = (x, y, z, rx, rz) =>
  new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(rx || 0, 0, rz || 0))
    .setPosition(x, y, z);
let _ufoShared = null;
function ufoShared() {
  if (_ufoShared) return _ufoShared;
  const prof = [
    [0.0, -0.95],
    [0.75, -0.95],
    [0.85, -0.7],
    [1.2, -0.6],
    [2.6, -0.42],
    [3.6, -0.18],
    [4.0, 0.0],
    [3.96, 0.12],
    [3.5, 0.3],
    [2.4, 0.52],
    [1.8, 0.6],
    [1.78, 0.68],
    [0.0, 0.68],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const saucer = new THREE.LatheGeometry(prof, 48);
  const chrome = new THREE.ShaderMaterial({
    uniforms: {
      uK: {
        value: 1,
      },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vY = position.y; vec4 w = modelMatrix*vec4(position, 1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); float up = r.y*0.5 + 0.5;
        vec3 env = mix(vec3(0.07, 0.07, 0.15), vec3(0.86, 0.87, 0.95), smoothstep(0.3, 0.75, up));
        env += vec3(1.0)*pow(max(dot(r, normalize(vec3(-0.45, 0.65, 0.6))), 0.0), 22.0)*1.1;
        float dif = 0.35 + 0.55*max(dot(n, normalize(vec3(-0.3, 0.8, 0.5))), 0.0);
        vec3 c = env*0.7 + vec3(0.72, 0.74, 0.8)*dif*0.35;
        c = mix(c, vec3(0.45, 0.28, 0.95), smoothstep(-0.25, -0.55, vY)*0.45);
        c *= 1.0 - 0.6*(1.0 - smoothstep(0.0, 0.025, abs(vY - 0.06)));
        c = mix(c, vec3(0.32, 0.33, 0.42), smoothstep(-0.65, -0.75, vY));
        gl_FragColor = vec4(c*uK, 1.0); }`,
  });
  const dome = new THREE.SphereGeometry(1.78, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const glass = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uK: {
        value: 1,
      },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uK; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); float f = pow(1.0 - abs(dot(n, v)), 2.4);
        float hl = pow(max(dot(r, normalize(vec3(-0.5, 0.6, 0.6))), 0.0), 30.0)*1.4 + smoothstep(0.92, 1.0, dot(r, normalize(vec3(0.6, 0.5, 0.6))))*0.35;
        gl_FragColor = vec4(vec3(0.72, 0.76, 1.0)*(f*0.85 + 0.04) + vec3(1.0)*hl, 1.0)*uK; }`,
  });
  const ring = new THREE.TorusGeometry(3.1, 0.1, 6, 48);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, -0.47, 0);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7a5cff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const skin = '#8fd9a8',
    skinD = '#6fbf8e',
    bulb = '#7dff6a';
  const alienG = mergeColored([
    [new THREE.SphereGeometry(0.8, 20, 16), skin, _M4(0, 1.45, 0)],
    [new THREE.CylinderGeometry(0.42, 0.55, 0.75, 14), skinD, _M4(0, 0.78, 0)],
    [new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), '#c8f5d4', _M4(-0.22, 2.42, 0, 0, 0.35)],
    [new THREE.SphereGeometry(0.1, 8, 6), bulb, _M4(-0.33, 2.7, 0)],
    [new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), '#c8f5d4', _M4(0.22, 2.42, 0, 0, -0.35)],
    [new THREE.SphereGeometry(0.1, 8, 6), bulb, _M4(0.33, 2.7, 0)],
    [new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), '#c8f5d4', _M4(0, 2.45, 0)],
    [new THREE.SphereGeometry(0.1, 8, 6), bulb, _M4(0, 2.72, 0)],
  ]);
  const armG = mergeColored([
    [new THREE.CylinderGeometry(0.11, 0.13, 0.62, 8), skin, _M4(0, 0.31, 0)],
    [new THREE.SphereGeometry(0.17, 10, 8), skin, _M4(0, 0.66, 0)],
  ]);
  const toon = new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      uK: {
        value: 1,
      },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vC;
      void main(){ vC = color; vec4 w = modelMatrix*vec4(position, 1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vC;
      void main(){ vec3 n = normalize(vN); float d = max(dot(n, normalize(vec3(-0.3, 0.75, 0.6))), 0.0); float f = pow(1.0 - max(dot(n, normalize(vV)), 0.0), 3.0);
        float glow = step(0.95, vC.g)*step(vC.r, 0.6);
        vec3 c = vC*(0.55 + 0.5*d) + vec3(0.7, 1.0, 0.85)*f*0.35 + vC*glow*0.8;
        gl_FragColor = vec4(c*uK, 1.0); }`,
  });
  const faceG = new THREE.PlaneGeometry(1.3, 1.3);
  const beamG = new THREE.ConeGeometry(3.0, 13, 24, 1, true);
  beamG.translate(0, -0.95 - 6.5, 0);
  const sN = 36,
    sp = new Float32Array(sN * 3),
    ss = new Float32Array(sN);
  for (let i = 0; i < sN; i++) {
    const a = Math.random() * 6.283,
      r = Math.random() * 2.2;
    sp.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3);
    ss[i] = Math.random();
  }
  const sparkG = new THREE.BufferGeometry();
  sparkG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sparkG.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
  return (_ufoShared = {
    saucer,
    chrome,
    dome,
    glass,
    ring,
    ringMat,
    alienG,
    armG,
    toon,
    faceG,
    beamG,
    sparkG,
  });
}
function makeUFO() {
  const S = ufoShared(),
    g = new THREE.Group(),
    U = {
      uTime: {
        value: 0,
      },
      uPulse: {
        value: 0,
      },
      uBeam: {
        value: 0,
      },
      uFace: {
        value: 0,
      },
    };
  g.add(new THREE.Mesh(S.saucer, S.chrome));
  const LN = 8,
    lp = new Float32Array(LN * 3),
    lc = new Float32Array(LN * 3),
    lph = new Float32Array(LN),
    cols = ['#c85bff', '#5bff7a', '#ff6bd6', '#ffd24a', '#6bd0ff', '#ff8a3d', '#5bff7a', '#ff6bd6'];
  for (let i = 0; i < LN; i++) {
    const a = (i / LN) * Math.PI * 2;
    lp.set([Math.sin(a) * 4.04, 0.04, Math.cos(a) * 4.04], i * 3);
    const c = new THREE.Color(cols[i]);
    lc.set([c.r, c.g, c.b], i * 3);
    lph[i] = i * 0.9;
  }
  const lG = new THREE.BufferGeometry();
  lG.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  lG.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  lG.setAttribute('aPh', new THREE.BufferAttribute(lph, 1));
  const lights = new THREE.Points(
    lG,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: U,
      vertexShader: `attribute float aPh; uniform float uTime, uPulse; varying vec3 vC; varying float vB;
      void main(){ vC = color; vB = 0.45 + 0.4*sin(uTime*4.0 + aPh) + uPulse*0.6; vec4 mv = modelViewMatrix*vec4(position, 1.0); gl_PointSize = clamp(2.2*900.0/max(-mv.z, 1.0), 3.0, 30.0); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vB; void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.22, 0.12, d), halo = smoothstep(0.5, 0.0, d)*0.5; gl_FragColor = vec4((vC*(core + halo) + vec3(1.0)*core*0.5)*vB, 1.0); }`,
    })
  );
  g.add(lights);
  const alien = new THREE.Group();
  alien.position.y = 0.2;
  g.add(alien);
  alien.add(new THREE.Mesh(S.alienG, S.toon));
  const armPiv = new THREE.Group();
  armPiv.position.set(-0.5, 0.98, 0.05);
  alien.add(armPiv);
  armPiv.add(new THREE.Mesh(S.armG, S.toon));
  const faceMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      map: {
        value: alienFaceTex(),
      },
      uFace: U.uFace,
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader:
      'uniform sampler2D map; uniform float uFace; varying vec2 vUv; void main(){ vec4 t = texture2D(map, vec2((vUv.x + uFace)/3.0, vUv.y)); gl_FragColor = t; }',
  });
  const face = new THREE.Mesh(S.faceG, faceMat);
  face.position.set(0, 1.42, 0.83);
  alien.add(face);
  const dome = new THREE.Mesh(S.dome, S.glass);
  dome.position.y = 0.66;
  dome.renderOrder = 2;
  g.add(dome);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: U,
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uBeam; varying vec2 vUv; void main(){ float stripes = 0.6 + 0.4*sin(vUv.y*40.0 - uTime*8.0); float a = smoothstep(0.0, 0.5, vUv.y)*(0.35 + 0.65*vUv.y)*stripes;
      gl_FragColor = vec4(vec3(0.55, 1.0, 0.75)*a*0.45*uBeam, 1.0); }`,
  });
  const beam = new THREE.Mesh(S.beamG, beamMat);
  g.add(beam);
  const sparks = new THREE.Points(
    S.sparkG,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: U,
      vertexShader: `attribute float aSeed; uniform float uTime, uBeam; varying float vA;
      void main(){ float k = fract(uTime*0.35 + aSeed); vec3 p = position*(1.0 - k*0.7); p.y = -13.5 + k*12.0; vA = sin(k*3.14159)*uBeam;
        vec4 mv = modelViewMatrix*vec4(p, 1.0); gl_PointSize = clamp(0.9*900.0/max(-mv.z, 1.0), 1.0, 18.0)*step(0.01, vA); gl_Position = projectionMatrix*mv; }`,
      fragmentShader:
        'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.8, 1.0, 0.9)*smoothstep(0.5, 0.0, d)*vA, 1.0); }',
    })
  );
  sparks.frustumCulled = false;
  g.add(sparks);
  let bob = Math.random() * 6,
    wave = 0,
    cheer = 0,
    shock = 0;
  function update(t, dt, pulse, st, camPos) {
    U.uTime.value = t % 1000;
    U.uPulse.value = pulse;
    U.uBeam.value = st.beam || 0;
    beam.visible = sparks.visible = U.uBeam.value > 0.01;
    wave += ((st.wave ? 1 : 0) - wave) * Math.min(1, dt * 4);
    cheer += ((st.cheer ? 1 : 0) - cheer) * Math.min(1, dt * 6);
    shock += ((st.shock ? 1 : 0) - shock) * Math.min(1, dt * 8);
    U.uFace.value = st.shock ? 2 : st.cheer ? 1 : 0;
    bob += dt;
    alien.position.y = 0.2 + Math.abs(Math.sin(bob * 7)) * 0.25 * cheer + shock * 0.18;
    alien.rotation.z = Math.sin(bob * 5) * 0.08 * cheer;
    armPiv.rotation.z =
      -(0.25 + wave * 1.9 + cheer * 0.6) +
      Math.sin(t * 9) * 0.45 * Math.max(wave, cheer) -
      shock * 0.4;
    if (camPos) {
      const yaw = Math.atan2(camPos.x - g.position.x, camPos.z - g.position.z);
      g.rotation.set(0, yaw, 0);
    }
  }
  return {
    group: g,
    update,
    U,
  };
}
SCENES.galaxy = function (th, q) {
  const scene = new THREE.Scene(),
    env = [];
  const __S = partSections(scene);
  scene.background = skyTex('#010008', '#120830');
  const camera = new THREE.PerspectiveCamera(60, W / H, 1, 900);
  camera.position.set(0, 6, 20);
  scene.add(new THREE.AmbientLight(0x403060, 0.7));
  const coreLight = new THREE.PointLight(0xffe2b0, 2.2, 400);
  coreLight.position.set(0, 40, -150);
  scene.add(coreLight);
  const keyL = new THREE.DirectionalLight(0xbfd8ff, 0.9);
  keyL.position.set(30, 30, 20);
  scene.add(keyL);
  const add = (o, isEnv = true) => {
    scene.add(o);
    if (isEnv) env.push(o);
    return o;
  };
  const rnd = mulberry32(33);
  __S('Bintang & langit');
  const sN = q === 'high' ? 3000 : 1400,
    sGeo = new THREE.BufferGeometry(),
    sPos = new Float32Array(sN * 3),
    sCol = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) {
    const u = rnd() * 2 - 1,
      a = rnd() * Math.PI * 2,
      r = 320,
      s = Math.sqrt(1 - u * u);
    sPos.set([Math.cos(a) * s * r, u * r * 0.6 + 60, Math.sin(a) * s * r - 80], i * 3);
    const c = rnd();
    sCol.set(c > 0.9 ? [0.8, 0.75, 1] : c > 0.8 ? [0.7, 0.85, 1] : [1, 1, 1], i * 3);
  }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  __S('Nebula');
  const nebTex = bakeTex(
    1536,
    768,
    `void main(){ float a = (vUv.x - 0.5)*6.2831853, y = vUv.y*2.0 - 1.0; vec2 uv = vec2(a, y*1.8);
      float n1 = fbm(uv*1.6); float n2 = fbm(uv*3.1 + n1); float band = exp(-pow((y - 0.28 - 0.18*sin(uv.x*1.3))*3.2, 2.0));
      vec3 c = vec3(0.01, 0.0, 0.035);
      c += vec3(0.55, 0.2, 0.85)*smoothstep(0.42, 0.85, n2)*band*0.55;
      c += vec3(0.15, 0.55, 0.95)*smoothstep(0.5, 0.9, n1*n2*1.6)*band*0.5;
      c += vec3(1.0, 0.35, 0.7)*smoothstep(0.62, 0.95, n2)*band*0.35;
      c *= 1.0 - smoothstep(0.55, 0.8, fbm(uv*5.0 + 9.0))*band*0.6;
      gl_FragColor = vec4(c, 1.0); }`
  );
  const nebDome = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(480, 40, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          time: {
            value: 0,
          },
          k: {
            value: 1,
          },
          neb: {
            value: nebTex,
          },
        },
        vertexShader:
          'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
        fragmentShader:
          'uniform float time, k; uniform sampler2D neb; varying vec3 vP; void main(){ vec3 c = texture2D(neb, vec2(atan(vP.x, -vP.z)/6.2831853 + 0.5, vP.y*0.5 + 0.5)).rgb; gl_FragColor = vec4(c*k, 1.0); }',
      })
    )
  );
  nebDome.renderOrder = -10;
  const stars = add(
    new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        size: 1.6,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
      })
    )
  );
  const gN = q === 'high' ? 14000 : 6000,
    gGeo = new THREE.BufferGeometry(),
    gPos = new Float32Array(gN * 3),
    gCol = new Float32Array(gN * 3);
  const cIn = new THREE.Color('#ffe9b0'),
    cA = new THREE.Color('#7a8cff'),
    cB = new THREE.Color('#ff6bd6'),
    tmpC = new THREE.Color();
  for (let i = 0; i < gN; i++) {
    const arm = i % 3,
      r = Math.pow(rnd(), 1.6) * 70,
      ang = r * 0.09 + (arm * Math.PI * 2) / 3 + (rnd() - 0.5) * (0.6 - r / 250);
    const sp = (rnd() - 0.5) * (4 + r * 0.12);
    gPos.set(
      [Math.cos(ang) * r + sp, (rnd() - 0.5) * (6 - r * 0.05), Math.sin(ang) * r + sp],
      i * 3
    );
    tmpC.copy(cIn).lerp(arm === 1 ? cB : cA, Math.min(1, r / 50));
    gCol.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
  }
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  const galaxy = new THREE.Points(
    gGeo,
    new THREE.PointsMaterial({
      size: 0.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const galGroup = add(new THREE.Group());
  galGroup.add(galaxy);
  galGroup.position.set(70, 70, -300);
  galGroup.rotation.x = 1.12;
  galGroup.scale.setScalar(0.7);
  const core = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(255,236,190,1)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  core.scale.set(40, 40, 1);
  galGroup.add(core);
  const nebs = [
    ['rgba(184,107,255,0.8)', -70, 30, -200, 120],
    ['rgba(107,208,255,0.7)', 70, 50, -220, 110],
    ['rgba(255,107,214,0.6)', 10, 70, -240, 140],
    ['rgba(125,255,176,0.45)', -50, 60, -180, 80],
    ['rgba(184,107,255,0.6)', 60, 20, -160, 90],
  ].map(([c, x, y, z, s]) => {
    s *= 0.75;
    const m = add(
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex(c),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.32,
        })
      )
    );
    m.position.set(x, y, z);
    m.scale.set(s, s, 1);
    m.userData.s = s;
    return m;
  });
  const bandTex = canvasTex(64, 256, (x, w, h) => {
    const cols = ['#5a2a8a', '#9a4ab8', '#e08ad0', '#ffd0a0', '#c06a9a', '#7a3aa8'];
    for (let y = 0; y < h; y += 8) {
      x.fillStyle = cols[Math.floor(rnd() * cols.length)];
      x.fillRect(0, y, w, 8 + rnd() * 6);
    }
  });
  const giant = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 40, 30),
      new THREE.MeshStandardMaterial({
        map: bandTex,
        roughness: 0.85,
      })
    )
  );
  giant.position.set(-44, 30, -110);
  giant.rotation.z = 0.3;
  const giantRim = add(
    new THREE.Mesh(new THREE.SphereGeometry(10.6, 40, 30), fresnelMat('#ffb0e0', 2.5, 1.4))
  );
  giantRim.position.copy(giant.position);
  const ringTex = canvasTex(512, 8, (x, w) => {
    for (let i = 0; i < w; i++) {
      const u = i / w,
        a =
          (0.25 + 0.6 * Math.abs(Math.sin(u * 37) * Math.sin(u * 11 + 1))) *
          Math.sin(u * Math.PI) *
          (u > 0.62 && u < 0.67 ? 0.08 : 1);
      const c = [255 - u * 60, 200 + 30 * Math.sin(u * 20), 230 + 25 * Math.cos(u * 13)].map(
        (v) => v | 0
      );
      x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
      x.fillRect(i, 0, 1, 8);
    }
  });
  const ringGeo = new THREE.RingGeometry(13, 22, 96);
  const rp = ringGeo.attributes.position,
    ruv = ringGeo.attributes.uv;
  for (let i = 0; i < rp.count; i++) {
    const r = Math.hypot(rp.getX(i), rp.getY(i));
    ruv.setXY(i, (r - 13) / 9, 0.5);
  }
  const ring = add(
    new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  ring.position.copy(giant.position);
  ring.rotation.x = 1.25;
  ring.rotation.y = 0.3;
  const blue = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0x4fa8ff,
        roughness: 0.6,
        emissive: 0x0a2040,
      })
    )
  );
  blue.position.set(48, 40, -120);
  const moon = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0xcfc8e8,
      })
    )
  );
  __S('Stasiun & layar hologram');
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb8c2dc,
    metalness: 0.85,
    roughness: 0.3,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x2a3048,
    metalness: 0.6,
    roughness: 0.5,
  });
  const station = add(new THREE.Group());
  const sRing = new THREE.Mesh(new THREE.TorusGeometry(15, 1.3, 12, 64), metal);
  station.add(sRing);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 7, 16), dark);
  hub.rotation.x = Math.PI / 2;
  station.add(hub);
  for (let k = 0; k < 4; k++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 15, 6), metal);
    sp.rotation.z = ((k * Math.PI) / 4) * 2;
    sp.position.set(Math.cos((k * Math.PI) / 2) * 7.5, Math.sin((k * Math.PI) / 2) * 7.5, 0);
    sp.rotation.z = (k * Math.PI) / 2 + Math.PI / 2;
    station.add(sp);
  }
  const winStrip = canvasTex(256, 8, (x, w, h) => {
    x.fillStyle = '#20263a';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) {
      x.fillStyle = Math.random() < 0.7 ? '#bff4ff' : '#ffd27a';
      x.fillRect(i, 2, 2, 4);
    }
  });
  winStrip.wrapS = THREE.RepeatWrapping;
  winStrip.repeat.set(6, 1);
  const sRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(19, 0.9, 10, 96),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: winStrip,
      emissive: 0xffffff,
      emissiveMap: winStrip,
      emissiveIntensity: 0.32,
      metalness: 0.6,
      roughness: 0.35,
    })
  );
  station.add(sRing2);
  station.position.set(0, 21, -172);
  station.scale.setScalar(1.2);
  mergeStatic(station, {
    skip: (ch) => ch === sRing || ch === sRing2,
  });
  const board = makeBoard(43, 24, (x, w, h, info) => {
    const t = performance.now() / 1000;
    x.fillStyle = 'rgba(4,10,30,1)';
    x.fillRect(0, 0, w, h);
    const cx = w / 2,
      cy = h / 2 + 4;
    for (let i = 0; i < 48; i++) {
      const v = eqVal(info, 2 + i, t),
        a = (i / 48) * Math.PI * 2 + t * 0.3,
        r0 = 26,
        r1 = r0 + v * 36;
      x.strokeStyle = `hsl(${190 + i * 3},100%,${55 + v * 25}%)`;
      x.lineWidth = 2.5;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      x.stroke();
    }
    x.fillStyle = '#bff4ff';
    x.font = "20px 'Do Hyeon', sans-serif";
    x.textAlign = 'center';
    x.fillText('소리RUSH', cx, cy + 7);
  });
  const holo = add(new THREE.Group());
  holo.add(board.group);
  board.screen.material.transparent = true;
  board.screen.material.opacity = 0.92;
  const holoEdge = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: canvasTex(128, 72, (x, w, h) => {
        const g = x.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.62);
        g.addColorStop(0, 'rgba(80,220,255,0)');
        g.addColorStop(0.75, 'rgba(80,220,255,0.15)');
        g.addColorStop(1, 'rgba(120,240,255,0.9)');
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(180,250,255,1)';
        x.lineWidth = 2;
        x.strokeRect(1, 1, w - 2, h - 2);
      }),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  holoEdge.position.z = 0.05;
  holoEdge.material.opacity = 0.6;
  holo.add(holoEdge);
  function layoutHolo() {
    const w = board.w,
      h = board.h;
    holoEdge.scale.set(w * 1.06, h * 1.08, 1);
  }
  board.group.userData.onFit = layoutHolo;
  layoutHolo();
  holo.position.set(0, 21, -150);
  __S('Sabuk asteroid');
  const astGeo = new THREE.IcosahedronGeometry(1, 1);
  const ap = astGeo.attributes.position;
  for (let i = 0; i < ap.count; i++) {
    const f = 0.75 + rnd() * 0.5;
    ap.setXYZ(i, ap.getX(i) * f, ap.getY(i) * f, ap.getZ(i) * f);
  }
  astGeo.computeVertexNormals();
  const AN = q === 'high' ? 90 : 45;
  const asts = new THREE.InstancedMesh(
    astGeo,
    new THREE.MeshPhongMaterial({
      color: 0x8a7f8e,
      shininess: 0,
      specular: 0x000000,
      flatShading: true,
    }),
    AN
  );
  add(asts);
  asts.frustumCulled = false;
  const astData = Array.from(
    {
      length: AN,
    },
    () => ({
      x: (rnd() < 0.5 ? -1 : 1) * (26 + rnd() * 40),
      y: 2 + rnd() * 30,
      z: -rnd() * 200,
      s: 0.6 + rnd() * 2.6,
      r: rnd() * 6,
      v: 0.3 + rnd(),
    })
  );
  __S('Bintang jatuh');
  const shoot = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 0.5),
    new THREE.MeshBasicMaterial({
      map: canvasTex(128, 4, (x, w) => {
        const g = x.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(255,255,255,1)');
        x.fillStyle = g;
        x.fillRect(0, 0, w, 4);
      }),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0,
    })
  );
  add(shoot);
  let shootT = 2,
    shootK = -1,
    shootA = {
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
    };
  __S('Lorong warp (FEVER)');
  const wN = 360,
    wGeo = new THREE.BufferGeometry(),
    wPos = new Float32Array(wN * 6),
    wSeed = Array.from(
      {
        length: wN,
      },
      () => [rnd() * Math.PI * 2, 4 + rnd() * 40, rnd()]
    );
  wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
  const warp = new THREE.LineSegments(
    wGeo,
    new THREE.LineBasicMaterial({
      color: 0xdfe8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  );
  warp.frustumCulled = false;
  scene.add(warp);
  let warpT0 = -99;
  const tunTex = canvasTex(64, 64, (x, w, h) => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 26; k++) {
      const cx = rnd() * w,
        cy = rnd() * h,
        r = 6 + rnd() * 16,
        a = 0.12 + rnd() * 0.22;
      for (const ox of [-w, 0, w])
        for (const oy of [-h, 0, h]) {
          const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
          g.addColorStop(0, `rgba(255,255,255,${a})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g;
          x.fillRect(cx + ox - r, cy + oy - r, r * 2, r * 2);
        }
    }
  });
  tunTex.encoding = THREE.LinearEncoding;
  tunTex.wrapS = tunTex.wrapT = THREE.RepeatWrapping;
  const tunMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: {
      time: {
        value: 0,
      },
      opacity: {
        value: 0,
      },
      nTex: {
        value: tunTex,
      },
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader:
      GLSL_NOISE +
      `uniform float time, opacity; uniform sampler2D nTex; varying vec2 vUv;
      void main(){ vec2 g = vec2(vUv.x*64.0, vUv.y*6.0 + time*3.0); float col = floor(g.x); float r = h21(vec2(col, 1.0));
        float streak = smoothstep(0.0, 0.2, fract(g.y + r*7.0))*(1.0 - smoothstep(0.2, 1.0, fract(g.y + r*7.0)))*step(0.55, r);
        vec3 c = mix(vec3(0.4, 0.7, 1.0), vec3(1.0, 0.45, 0.9), h21(vec2(col, 5.0)))*streak*1.6 + vec3(0.25, 0.15, 0.6)*texture2D(nTex, vec2(vUv.x*4.0, vUv.y*1.5 + time*0.5)).r*0.9;
        float ends = smoothstep(0.0, 0.25, vUv.y)*smoothstep(1.0, 0.7, vUv.y);
        gl_FragColor = vec4(c*opacity*ends, 1.0); }`,
  });
  Object.defineProperty(tunMat, 'opacity', {
    get() {
      return tunMat.uniforms.opacity.value;
    },
    set(v) {
      tunMat.uniforms.opacity.value = v;
    },
  });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 300, 48, 1, true), tunMat);
  tunnel.rotation.x = Math.PI / 2;
  tunnel.position.set(0, 12, -130);
  scene.add(tunnel);
  __S('Lubang hitam (OD)');
  const bh = new THREE.Group();
  bh.position.set(-16, 23, -100);
  bh.visible = false;
  scene.add(bh);
  bh.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
      })
    )
  );
  const dGeo = new THREE.RingGeometry(5, 16, 128);
  const dp = dGeo.attributes.position,
    duv = dGeo.attributes.uv;
  for (let i = 0; i < dp.count; i++) {
    const r = Math.hypot(dp.getX(i), dp.getY(i));
    duv.setXY(i, (r - 5) / 11, 0.5);
  }
  const diskMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: {
      time: {
        value: 0,
      },
      k: {
        value: 1,
      },
    },
    vertexShader:
      'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader:
      GLSL_NOISE +
      `uniform float time, k; varying vec2 vP;
      void main(){ float r = length(vP); float a = atan(vP.y, vP.x); float u = (r - 5.0)/11.0;
        float sw = fbm(vec2(a*3.0 + time*1.5 - u*6.0, u*8.0)); float dop = 0.55 + 0.45*sin(a + 0.6);
        vec3 hot = vec3(1.0, 0.95, 0.8), mid = vec3(1.0, 0.55, 0.25), cool = vec3(0.65, 0.3, 1.0);
        vec3 c = mix(hot, mid, smoothstep(0.0, 0.35, u)); c = mix(c, cool, smoothstep(0.4, 1.0, u));
        float alpha = smoothstep(0.0, 0.05, u)*(1.0 - smoothstep(0.7, 1.0, u))*(0.45 + 0.9*sw)*(0.4 + 1.0*dop);
        gl_FragColor = vec4(c*alpha*1.6*k, 1.0); }`,
  });
  const disk = new THREE.Mesh(dGeo, diskMat);
  disk.rotation.x = 1.3;
  bh.add(disk);
  const photon = new THREE.Mesh(
    new THREE.TorusGeometry(4.6, 0.25, 8, 64),
    new THREE.MeshBasicMaterial({
      color: 0xfff0c0,
    })
  );
  bh.add(photon);
  const bhGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(255,170,100,0.9)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bhGlow.scale.set(46, 46, 1);
  bh.add(bhGlow);
  const iN = 400,
    iGeo = new THREE.BufferGeometry(),
    iPos = new Float32Array(iN * 3),
    iSeed = Array.from(
      {
        length: iN,
      },
      () => [rnd() * Math.PI * 2, 8 + rnd() * 40, (rnd() - 0.5) * 6]
    );
  iGeo.setAttribute('position', new THREE.BufferAttribute(iPos, 3));
  const infall = new THREE.Points(
    iGeo,
    new THREE.PointsMaterial({
      color: 0xffc890,
      size: 0.5,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  infall.frustumCulled = false;
  bh.add(infall);
  __S('Supernova (combo)');
  const nova = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(255,255,255,1)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0,
    })
  );
  nova.position.set(-30, 50, -200);
  scene.add(nova);
  let novaT0 = -99;
  const shock = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1, 96),
    new THREE.MeshBasicMaterial({
      color: 0xbfe8ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shock.position.copy(nova.position);
  shock.rotation.x = 0.4;
  scene.add(shock);
  __S('Planet raksasa');
  const planetTex = bakeTex(
    2048,
    1024,
    `void main(){ float lon = vUv.x*6.2831853, lat = vUv.y; vec3 cy = vec3(cos(lon), sin(lon), 0.0);
      float w = fbm3d(vec3(cy.xy*0.57, lat*28.0) + fbm3d(vec3(cy.xy*1.9, lat*6.0))*1.5);
      vec3 c = mix(vec3(0.22, 0.12, 0.5), vec3(0.6, 0.35, 0.85), w); c = mix(c, vec3(0.95, 0.65, 0.85), smoothstep(0.62, 0.8, w)*0.6);
      c = mix(c, vec3(0.2, 0.5, 0.9), smoothstep(0.55, 0.7, fbm3d(vec3(cy.xy*2.9, lat*9.0)))*0.35);
      float city = step(0.86, h21(floor(vUv*vec2(900.0, 300.0))))*smoothstep(0.5, 0.7, fbm3d(vec3(cy.xy*3.8, lat*12.0)));
      gl_FragColor = vec4(c, city); }`
  );
  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      time: {
        value: 0,
      },
      sun: {
        value: new THREE.Vector3(0.35, 0.55, -0.75).normalize(),
      },
      glow: {
        value: 0,
      },
      pTex: {
        value: planetTex,
      },
    },
    vertexShader: VS_WORLD,
    fragmentShader: `uniform float time, glow; uniform vec3 sun; uniform sampler2D pTex; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
      void main(){ vec3 n = normalize(vN); vec4 tx = texture2D(pTex, vUv); vec3 c = tx.rgb; float city = tx.a;
        float d = dot(n, sun); float lit = smoothstep(-0.15, 0.4, d);
        vec3 col = c*(0.05 + 0.62*lit) + vec3(1.0, 0.7, 0.4)*city*(1.0 - lit)*0.9;
        vec3 v = normalize(cameraPosition - vW); float rim = pow(1.0 - max(dot(n, v), 0.0), 6.0);
        col += vec3(0.45, 0.65, 1.0)*rim*(0.25 + 0.35*lit + glow*0.5);
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const planet = add(new THREE.Mesh(new THREE.SphereGeometry(170, 96, 56), planetMat));
  planet.position.set(0, -188, -120);
  const atmo = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(181, 96, 56),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        uniforms: {
          k: {
            value: 1,
          },
        },
        vertexShader: VS_WORLD,
        fragmentShader:
          'uniform float k; varying vec3 vW; varying vec3 vN; void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), v)), 1.4); float a = smoothstep(0.0, 1.0, f)*(1.0 - pow(f, 8.0)); gl_FragColor = vec4(vec3(0.4, 0.6, 1.0)*pow(a, 3.0)*0.5*k, 1.0); }',
      })
    )
  );
  atmo.position.copy(planet.position);
  __S('Ledakan bintang');
  const bursts = Array.from(
    {
      length: 12,
    },
    () => {
      const b = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex('rgba(255,255,255,1)'),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0,
        })
      );
      b.userData.k = 1;
      scene.add(b);
      return b;
    }
  );
  let burstIdx = 0;
  let bhK = 0;
  __S('Phoenix Kosmik');
  const phx = makeCosmicPhoenix(q);
  phx.group.scale.setScalar(1.2);
  add(phx.group);
  add(phx.dust);
  const _pp = new THREE.Vector3(),
    _pl = new THREE.Vector3(),
    _pb = new THREE.Vector3(),
    _pn2 = new THREE.Vector3();
  const SW = [
    new THREE.Vector3(-36, -3, -125),
    new THREE.Vector3(-20, -8, -56),
    new THREE.Vector3(18, -7, -52),
    new THREE.Vector3(36, -2, -120),
  ];
  let phxDrop = 0;
  const _br = {
    x0: 0,
    x1: 0,
    y0: 0,
    y1: 0,
  };
  let _brT = -9;
  function keepOffBoard(pos, t) {
    if (t - _brT > 0.5 || t < _brT) {
      _brT = t;
      const b = boardNdc(board, camera);
      _br.x0 = b.x0;
      _br.x1 = b.x1;
      _br.y0 = b.y0;
      _br.y1 = b.y1;
    }
    const r = _br;
    _pn2.copy(pos).project(camera);
    const dist = Math.max(10, camera.position.distanceTo(pos)),
      half = 16 / (dist * Math.tan(Math.PI / 6));
    let need = 0;
    if (_pn2.x > r.x0 - half * 1.2 && _pn2.x < r.x1 + half * 1.2 && _pn2.y + half * 1.0 > r.y0)
      need = (_pn2.y + half * 1.0 - r.y0) * dist * Math.tan(Math.PI / 6);
    phxDrop += (need - phxDrop) * 0.12;
    pos.y -= Math.max(0, phxDrop);
    return pos;
  }
  __S('UFO teman');
  const ufo = makeUFO();
  ufo.group.scale.setScalar(0.4);
  add(ufo.group);
  const ufoSt = {
    wave: false,
    cheer: false,
    shock: false,
    beam: 0,
  };
  let ufoSpin = 0,
    ufoWob = 0,
    ufoBeamUntil = 0,
    cheerUntil = 0,
    shockUntil = 0,
    lastCombo = 0;
  function ufoUpdate(t, dt, info) {
    ufo.group.visible = !!info.inGame;
    if (!info.inGame) return;
    const c = info.combo || 0;
    if (c > lastCombo && Math.floor(c / 25) > Math.floor(lastCombo / 25)) cheerUntil = t + 1.6;
    lastCombo = c;
    screenPoint(camera, 0.8, 0.16, 26, ufo.group.position);
    ufoSpin = Math.max(0, ufoSpin - dt * 1.4);
    ufoWob = Math.max(0, ufoWob - dt * 1.2);
    ufo.group.position.y += Math.sin(t * 1.8) * 0.5 - ufoWob * 1.2;
    const beam = t < ufoBeamUntil ? Math.min(1, (ufoBeamUntil - t) * 2.5, 1) : 0;
    ufoSt.wave = t % 9 < 1.8;
    ufoSt.cheer = t < cheerUntil;
    ufoSt.shock = t < shockUntil;
    ufoSt.beam = beam;
    ufo.update(t, dt, info.pulse, ufoSt, camera.position);
    ufo.group.rotation.y += ufoSpin * Math.PI * 2 * Math.min(1, ufoSpin * 1.5);
    ufo.group.rotation.z = Math.sin(t * 1.1) * 0.08 + Math.sin(t * 22) * 0.25 * ufoWob;
  }
  const HOVER = new THREE.Vector3(0, -7, -95);
  let phxPose = 0,
    phxEv = '',
    phxMarkT = -9;
  let phxFevT0 = -99,
    phxRebT0 = -99,
    phxFlap = 0,
    phxKmul = 1,
    phxEmit = 0,
    odW = 0,
    lastVideo = false,
    flapKickAt = -99;
  const F_A = new THREE.Vector3(0, -8, -235),
    F_P = new THREE.Vector3(0, -6, -76),
    F_D = new THREE.Vector3(0, -3, -265),
    _cx = new THREE.Vector3(),
    _cc = new THREE.Vector3();
  const ez = (k) => {
    k = Math.max(0, Math.min(1, k));
    return k * k * (3 - 2 * k);
  };
  function phxChoreo(T, out) {
    phxFlap = 0;
    phxKmul = 1;
    phxEmit = 0;
    const fk = T - phxFevT0;
    if (fk >= 0 && fk < 6.6) {
      let W,
        pw = 0;
      if (fk < 1.3) {
        _cx.lerpVectors(F_A, F_P, ez(fk / 1.3));
        _cx.x += Math.sin(fk * 3) * 3;
        W = ez(fk / 0.5);
        pw = ez((fk - 0.9) / 0.4);
      } else if (fk < 3.0) {
        _cx.copy(F_P);
        _cx.y += Math.sin(T * 1.6) * 0.6;
        W = 1;
        pw = 1;
        if (fk > 1.55 && fk < 1.95) phxFlap = 9;
      } else {
        const u = ez((fk - 3.0) / 1.6);
        _cx.lerpVectors(F_P, F_D, u);
        W = fk < 4.6 ? 1 : 1 - ez((fk - 4.6) / 2.0);
        pw = 1 - ez((fk - 3.0) / 0.35);
      }
      out.lerp(_cx, W);
      phxPose = phxPose * (1 - W) + pw * W;
      phxKmul = 1.15;
      phxEmit = 2;
      phxEv = 'Phoenix FEVER';
      return;
    }
    const rk = T - phxRebT0;
    if (rk >= 0 && rk < 3.6) {
      phxEv = 'Phoenix lahir kembali';
      if (rk < 0.35) {
        phxKmul = 1 - rk / 0.35;
        phxEmit = 4;
        return;
      }
      if (rk < 0.6) {
        phxKmul = 0;
        out.copy(HOVER);
        return;
      }
      const W = rk < 2.6 ? 1 : 1 - ez((rk - 2.6) / 1.0);
      _cx.copy(HOVER);
      _cx.y += (rk - 0.6) * 0.8;
      out.lerp(_cx, W);
      phxPose = phxPose * (1 - W) + W * ez((rk - 0.6) / 0.3);
      phxKmul = rk < 1.0 ? ((rk - 0.6) / 0.4) * 1.6 : 1 + 0.6 * Math.max(0, 1 - (rk - 1.0));
      phxEmit = 3;
      return;
    }
    if (odW > 0.02) {
      const a = T * 1.5;
      _cx.copy(bh.position);
      _cx.x += Math.cos(a) * 13;
      _cx.y += Math.sin(a) * 13 * 0.45;
      _cx.z += Math.sin(a) * 13 * 0.85;
      out.lerp(_cx, odW);
      phxPose *= 1 - odW;
      phxEmit = 3;
      phxEv = 'Phoenix Overdrive';
    }
  }
  function phxPos(T, out) {
    phxPath(T, out);
    phxChoreo(T, out);
    return out;
  }
  function phxPath(T, out) {
    const a = T * 0.24;
    out.set(Math.sin(a) * 26, -4 + Math.sin(a * 2) * 3, -108 + Math.cos(a) * 14);
    const cyc = Math.floor(T / 26),
      sc = (((T % 26) + 26) % 26) - 18;
    phxPose = 0;
    phxEv = sc > 0 && sc < 7 ? (cyc % 2 === 0 ? 'Phoenix menukik' : 'Phoenix pose megah') : '';
    if (sc > 0 && sc < 7) {
      const u = sc / 7;
      if (cyc % 2 === 0) {
        const v = 1 - u,
          w = Math.pow(Math.sin(Math.PI * u), 2);
        _pb
          .set(0, 0, 0)
          .addScaledVector(SW[0], v * v * v)
          .addScaledVector(SW[1], 3 * v * v * u)
          .addScaledVector(SW[2], 3 * v * u * u)
          .addScaledVector(SW[3], u * u * u);
        out.lerp(_pb, w);
      } else {
        const w = Math.min(1, u * 4, (1 - u) * 4),
          e = w * w * (3 - 2 * w);
        _pb.copy(HOVER);
        _pb.y += Math.sin(T * 1.3) * 0.8;
        out.lerp(_pb, e);
        phxPose = e;
      }
    }
    return out;
  }
  function update(info) {
    const t = performance.now() / 1000,
      dt = info.dt;
    aimCamera(camera, info, {});
    camera.position.x = Math.sin(t * 0.1) * 2;
    galaxy.rotation.y += dt * 0.03;
    stars.rotation.y += dt * 0.004;
    giant.rotation.y += dt * 0.08;
    ring.rotation.z += dt * 0.02;
    station.rotation.z += dt * 0.08;
    sRing.rotation.z += dt * 0.12;
    sRing2.rotation.z -= dt * 0.2;
    moon.position.set(
      blue.position.x + Math.cos(t * 0.6) * 8,
      blue.position.y + Math.sin(t * 0.6) * 2,
      blue.position.z + Math.sin(t * 0.6) * 8
    );
    let bass = 0.4;
    if (info.eq) {
      let s = 0;
      for (let i = 1; i < 7; i++) s += info.eq[i];
      bass = s / 6 / 255;
    }
    nebs.forEach((m, i) => {
      const k = 1 + 0.25 * bass + 0.06 * Math.sin(t * 0.5 + i);
      m.scale.set(m.userData.s * k, m.userData.s * k, 1);
      m.material.opacity = 0.3 + 0.4 * bass;
    });
    core.scale.setScalar(36 + 14 * info.pulse);
    holo.position.y = 21 + Math.sin(t * 0.8) * 0.5;
    board.screen.material.opacity =
      0.86 + 0.08 * Math.sin(t * 23) + (Math.random() < 0.02 ? -0.3 : 0);
    holoEdge.material.opacity = 0.45 + 0.2 * info.pulse;
    holo.visible = !info.menu && !info.full;
    board.update(info);
    astData.forEach((a, i) => {
      a.z += dt * (6 + (info.fever ? 30 : 0)) * a.v;
      if (a.z > 25) a.z -= 220;
      a.r += dt * 0.4 * a.v;
      _v.set(a.x, a.y, a.z);
      _q.setFromEuler(_eu.set(a.r, a.r * 0.7, 0));
      const dc = _v.distanceTo(camera.position);
      _s.setScalar(a.s * Math.min(1, Math.max(0.001, (dc - 24) / 22)));
      _m4.compose(_v, _q, _s);
      asts.setMatrixAt(i, _m4);
    });
    asts.instanceMatrix.needsUpdate = true;
    shootT -= dt;
    if (shootT < 0) {
      shootT = 2.5 + Math.random() * 4;
      shootK = 0;
      shootA = {
        x: -60 + Math.random() * 120,
        y: 60 + Math.random() * 20,
        dx: (Math.random() < 0.5 ? -1 : 1) * 90,
        dy: -35,
      };
    }
    if (shootK >= 0) {
      shootK += dt;
      const k = shootK / 0.9;
      if (k > 1) shootK = -1;
      shoot.material.opacity = k < 1 ? Math.sin(k * Math.PI) : 0;
      shoot.position.set(shootA.x + shootA.dx * k, shootA.y + shootA.dy * k, -160);
      shoot.rotation.z = Math.atan2(shootA.dy, shootA.dx);
    }
    const wk = (t - warpT0) / 3.2;
    const wo = wk >= 0 && wk < 1 ? Math.min(1, (1 - wk) * 3, wk * 5) : 0;
    warp.visible = tunnel.visible = wo > 0;
    warp.material.opacity = wo * (info.hasVideo ? 0.6 : 1);
    tunnel.material.opacity = wo * (info.hasVideo ? 0.3 : 0.8);
    tunMat.uniforms.time.value = t % 1000;
    if (wo > 0) {
      wSeed.forEach(([a, r, ph], i) => {
        const z = -200 + ((t * 160 + ph * 200) % 220);
        const len = 6 + (z + 200) * 0.1;
        const x = Math.cos(a) * r,
          y = Math.sin(a) * r * 0.6 + 14;
        wPos.set([x, y, z, x * 1.04, y * 1.04, z + len], i * 6);
      });
      wGeo.attributes.position.needsUpdate = true;
    }
    bhK += ((info.od ? 1 : 0) - bhK) * Math.min(1, dt * 3);
    bh.visible = bhK > 0.02;
    bh.scale.setScalar(bhK * (info.hasVideo ? 0.5 : 0.8));
    if (info.hasVideo) bh.position.set(28, 37, -120);
    else bh.position.set(-16, 23, -100);
    diskMat.uniforms.time.value = t % 1000;
    diskMat.uniforms.k.value = 0.9 + 0.4 * info.pulse;
    bhGlow.material.opacity = 0.6 + 0.3 * info.pulse;
    if (bh.visible) {
      iSeed.forEach((s, i) => {
        s[1] -= dt * (6 + 60 / s[1]);
        s[0] += dt * (1.5 + 30 / s[1]);
        if (s[1] < 4.5) {
          s[1] = 30 + Math.random() * 20;
        }
        iPos.set([Math.cos(s[0]) * s[1], (s[2] * s[1]) / 40, Math.sin(s[0]) * s[1]], i * 3);
      });
      iGeo.attributes.position.needsUpdate = true;
      infall.rotation.x = 1.3 - Math.PI / 2;
    }
    const nk = (t - novaT0) / 1.8;
    if (nk >= 0 && nk < 1) {
      nova.material.opacity = 1 - nk;
      nova.scale.setScalar(20 + nk * 300);
      shock.material.opacity = (1 - nk) * 0.8;
      shock.scale.setScalar(10 + nk * 220);
    } else {
      nova.material.opacity = 0;
      shock.material.opacity = 0;
    }
    planet.rotation.y += dt * 0.01;
    planetMat.uniforms.time.value = t % 1000;
    planetMat.uniforms.glow.value = (info.fever ? 0.6 : 0) + 0.3 * info.pulse;
    atmo.material.uniforms.k.value = 0.8 + 0.4 * info.pulse + (info.fever ? 0.5 : 0);
    nebDome.material.uniforms.time.value = t % 1000;
    nebDome.material.uniforms.k.value = 0.85 + 0.3 * bass;
    bursts.forEach((b) => {
      if (b.userData.k < 1) {
        b.userData.k += dt * 1.8;
        const k = b.userData.k;
        b.material.opacity = 1 - k;
        b.scale.setScalar(4 + k * 22);
      } else b.material.opacity = 0;
    });
    grade.ca = wo * 0.9 + (nk >= 0 && nk < 1 ? (1 - nk) * 1.2 : 0);
    grade.flash[0] = grade.flash[1] = grade.flash[2] = nk >= 0 && nk < 0.25 ? (0.25 - nk) * 0.6 : 0;
    grade.tint[0] = 1.0 + bhK * 0.06;
    grade.tint[2] = 1.1 - bhK * 0.06;
    ufoUpdate(t, dt, info);
    if (phxEv && window.DIAG && DIAG.on && t - phxMarkT > 2) {
      phxMarkT = t;
      DIAG.mark(phxEv);
    }
    lastVideo = !!info.hasVideo;
    odW += ((info.od && !info.hasVideo ? 1 : 0) - odW) * Math.min(1, dt * 2);
    phxPos(t + 0.08, _pl);
    phxPos(t, _pp);
    if (odW < 0.5) {
      keepOffBoard(_pp, t);
      _pl.y -= Math.max(0, phxDrop);
    }
    if (t >= flapKickAt && flapKickAt > 0) {
      flapKickAt = -99;
      BG3D.kick(10);
    }
    phx.group.userData.emit = phxEmit;
    phx.group.visible = phxKmul > 0.01;
    phx.fly(_pp, _pl, t, dt, info.pulse, (info.fever ? 3 : 0) + phxFlap, phxPose);
    phx.U.uK.value = (info.hasVideo ? 0.7 : 1) * phxKmul;
    phx.dustU.uSuck.value = bhK * (info.hasVideo ? 0 : 1);
    phx.dustU.uC.value.copy(bh.position);
  }
  const grade = {
    tint: [1.0, 0.94, 1.1],
    sat: 1.2,
    con: 1.08,
    vig: 0.45,
    ca: 0,
    flash: [0, 0, 0],
    lift: [0.01, 0.0, 0.022],
    th: 0.82,
  };
  function cineTarget(k) {
    if (lastVideo)
      return {
        pos: camera.position,
        look: _cc.set(0, 0, -100),
        w: 0,
      };
    const e = Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
    _cx.set(camera.position.x * 0.5, 3.2, 9);
    _cc.copy(phx.group.position);
    return {
      pos: _cx,
      look: _cc,
      w: 0.55 * e,
    };
  }
  function trigger(kind, data) {
    const t = performance.now() / 1000;
    if (kind === 'hit') {
      const b = bursts[(burstIdx = (burstIdx + 1) % bursts.length)];
      screenPoint(
        camera,
        (Math.random() < 0.5 ? -1 : 1) * (0.66 + Math.random() * 0.3),
        0.3 + Math.random() * 0.65,
        140,
        b.position
      );
      b.userData.k = 0;
      b.material.color.set(th.lanes[(data && data.lane) || 0]);
      if (data && data.j === 'perfect') ufoSpin = Math.min(1, ufoSpin + 0.25);
    }
    if (kind === 'miss') {
      ufoWob = 1;
      shockUntil = t + 1.2;
    }
    if (kind === 'fever') {
      phxFevT0 = t;
      warpT0 = t + 1.75;
      flapKickAt = t + 1.6;
      BG3D.kick(4);
    }
    if (kind === 'milestone') {
      const n = (data && data.combo) || 100;
      if (n >= 300) {
        phxRebT0 = t;
        novaT0 = t + 0.35;
        nova.position.copy(HOVER);
        shock.position.copy(HOVER);
        warpT0 = t + 0.8;
        flapKickAt = t + 0.6;
      } else {
        novaT0 = t;
        nova.position.set(-30, 50, -200);
        shock.position.copy(nova.position);
        ufoSpin = 1;
        ufoBeamUntil = t + 2.5;
        cheerUntil = t + 2.5;
      }
    }
  }
  lowq(scene, q);
  if (window.__ultra3d) godRays(scene, galGroup.position.clone(), null, 6, 0xffe6c0, 0.12, 42, 220);
  __S(null);
  return {
    scene,
    camera,
    update,
    trigger,
    env,
    board,
    cineTarget,
    cineLen: 3.0,
    grade,
    bloomMul: 0.65,
    bloomThin: true,
    simClock: true,
    rehLen: 6.8,
    rehMile: 300,
    intro: {
      x: 0,
      y: 30,
      z: 60,
      yaw: 0,
    },
  };
};
let RAY_TEX = null;
function rayTex() {
  if (RAY_TEX) return RAY_TEX;
  RAY_TEX = canvasTex(64, 256, (x, w, h) => {
    const img = x.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const u = i / (w - 1),
          v = j / (h - 1),
          a = Math.pow(1 - v, 1.6) * Math.pow(Math.sin(Math.PI * u), 2.2);
        const o = (j * w + i) * 4;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
        img.data[o + 3] = Math.round(a * 255);
      }
    x.putImageData(img, 0, 0);
  });
  return RAY_TEX;
}
function godRays(scene, origin, toward, n, color, alpha, width, len) {
  const g = new THREE.Group();
  g.position.copy(origin);
  scene.add(g);
  const mat = new THREE.MeshBasicMaterial({
    map: rayTex(),
    color,
    transparent: true,
    opacity: alpha,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0, -0.5, 0);
  const base = toward ? toward.clone().sub(origin).normalize() : null,
    up = new THREE.Vector3(0, -1, 0);
  for (let i = 0; i < n; i++) {
    let dir;
    if (base) {
      dir = base
        .clone()
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.9,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.4
          )
        )
        .normalize();
    } else {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      dir = new THREE.Vector3(
        Math.cos(a),
        Math.sin(a) * 0.8,
        (Math.random() - 0.5) * 0.3
      ).normalize();
    }
    const holder = new THREE.Group();
    holder.quaternion.setFromUnitVectors(up, dir);
    g.add(holder);
    const w = width * (0.5 + Math.random() * 0.8),
      L = len * (0.6 + Math.random() * 0.5);
    for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(w, L, 1);
      m.rotation.y = (k * Math.PI) / 2;
      m.renderOrder = 2;
      m.frustumCulled = false;
      holder.add(m);
    }
  }
  const t0 = Math.random() * 10;
  g.children[0].children[0].onBeforeRender = () => {
    const t = performance.now() / 1000 + t0;
    mat.opacity = alpha * (0.75 + 0.25 * Math.sin(t * 0.7) + 0.1 * Math.sin(t * 2.3));
  };
  return g;
}
const WHALE_VS = `attribute vec3 aC; uniform float time, glitch, swim, shrink; uniform vec3 cSide, cBack, cBelly; varying vec3 vW; varying vec2 vUv; varying vec3 vBase; varying vec3 vDF;
  float h1(float n){ return fract(sin(n)*43758.5453); }
  void main(){ vUv = uv; vec3 p = aC + (position - aC)*shrink;
    float tailW = smoothstep(4.0, -18.0, p.x); p.y += sin(time*1.6*swim - p.x*0.2)*1.6*tailW;
    if (glitch > 0.001){ float band = floor(p.x*0.6); float tk = floor(time*14.0); float g = step(0.55, h1(band + tk))*glitch; p.y += (h1(band*3.1 + tk) - 0.5)*3.0*g; p.z += (h1(band*7.7 + tk) - 0.5)*4.0*g; }
    vec4 w = modelMatrix*vec4(p, 1.0); vW = w.xyz; vec3 n = normalize(mat3(modelMatrix)*normal); vec3 v = normalize(cameraPosition - w.xyz);
    float a = uv.x, along = uv.y;
    float belly = smoothstep(0.2, 0.02, abs(a - 0.5)), back = smoothstep(0.26, 0.0, min(a, 1.0 - a));
    vBase = mix(mix(cSide, cBack, back), cBelly, belly);
    float dif = 0.5 + 0.5*max(dot(n, normalize(vec3(0.25, 1.0, 0.45))), 0.0);
    float f = pow(1.0 - max(dot(n, v), 0.0), 2.6);
    vDF = vec3(dif, f, (0.75 + 0.25*sin(along*30.0 - time*2.2))*(1.0 - belly*0.85));
    gl_Position = projectionMatrix*viewMatrix*w; }`;
const WHALE_FS = `uniform float time, k, glitch; uniform vec3 cRim, red; uniform sampler2D orn; varying vec3 vW; varying vec2 vUv; varying vec3 vBase; varying vec3 vDF;
  void main(){ float a = vUv.x, along = vUv.y, dif = vDF.x, f = vDF.y;
    float groove = smoothstep(0.7, 0.95, fract(a*64.0))*smoothstep(0.17, 0.05, abs(a - 0.5))*smoothstep(0.56, 0.66, along)*smoothstep(0.99, 0.92, along);
    float om = texture2D(orn, vUv).a*vDF.z;
    float scan = 0.96 + 0.04*step(0.5, fract(vW.y*1.2 - time*1.6));
    vec3 c = vBase*dif*scan + cRim*f*1.5 + vec3(0.85, 0.97, 1.0)*om*0.85 + vec3(1.0, 0.97, 0.88)*groove*0.5;
    if (glitch > 0.001){ float fl = step(0.5, fract(time*9.0)); c = mix(c, red*(0.35 + dif*0.5 + f*1.4)*(0.6 + 0.4*fl), glitch*0.85); }
    gl_FragColor = vec4(c*k, 1.0); }`;
let WHALE_ORN = null;
function whaleOrnTex() {
  if (WHALE_ORN) return WHALE_ORN;
  const rr = mulberry32(5150);
  WHALE_ORN = canvasTex(1024, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.strokeStyle = '#fff';
    x.fillStyle = '#fff';
    x.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const cx = rr() * w,
        cy = rr() * h,
        len = 60 + rr() * 140,
        a0 = (rr() - 0.5) * 0.8 + Math.PI / 2;
      x.lineWidth = 1.2 + rr() * 1.6;
      x.globalAlpha = 0.55 + rr() * 0.4;
      x.beginPath();
      for (let k = 0; k <= 30; k++) {
        const t = k / 30,
          a = a0 + Math.sin(t * Math.PI * 1.6 + i) * 0.9;
        x.lineTo(
          cx + Math.cos(a) * len * t * 0.35 + Math.sin(t * 6) * 6,
          cy + Math.sin(a0) * len * t
        );
      }
      x.stroke();
      if (rr() < 0.5) {
        x.beginPath();
        for (let k = 0; k <= 36; k++) {
          const t = (k / 36) * Math.PI * 3.2,
            r = 2 + k * 0.45;
          x.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
        }
        x.stroke();
      }
    }
    for (let i = 0; i < 14; i++) {
      const cx = rr() * w,
        cy = rr() * h,
        r = 6 + rr() * 9;
      x.globalAlpha = 0.75;
      x.lineWidth = 1.4;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        x.beginPath();
        x.ellipse(
          cx + Math.cos(a) * r * 0.7,
          cy + Math.sin(a) * r * 0.7,
          r * 0.42,
          r * 0.16,
          a,
          0,
          Math.PI * 2
        );
        x.stroke();
      }
      x.beginPath();
      x.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
      x.fill();
    }
    for (let i = 0; i < 140; i++) {
      x.globalAlpha = 0.4 + rr() * 0.5;
      x.beginPath();
      x.arc(rr() * w, rr() * h, 0.8 + rr() * 1.6, 0, Math.PI * 2);
      x.fill();
    }
    x.globalAlpha = 1;
  });
  WHALE_ORN.encoding = THREE.LinearEncoding;
  WHALE_ORN.wrapS = THREE.RepeatWrapping;
  return WHALE_ORN;
}
function makeHoloWhale(cSide, cBack, cBelly, nPts, cRim) {
  const g = new THREE.Group(),
    inner = new THREE.Group();
  inner.rotation.y = -Math.PI / 2;
  g.add(inner);
  const U = {
    time: {
      value: 0,
    },
    glitch: {
      value: 0,
    },
    k: {
      value: 1,
    },
    swim: {
      value: 1,
    },
    shrink: {
      value: 1,
    },
    orn: {
      value: whaleOrnTex(),
    },
    cSide: {
      value: new THREE.Color(cSide),
    },
    cBack: {
      value: new THREE.Color(cBack),
    },
    cBelly: {
      value: new THREE.Color(cBelly),
    },
    cRim: {
      value: new THREE.Color(cRim || '#7ff8ff'),
    },
    red: {
      value: new THREE.Color('#ff2a4a'),
    },
  };
  const L = 37,
    R = [
      0.3, 0.42, 0.6, 0.9, 1.35, 2.0, 2.8, 3.7, 4.5, 5.2, 5.7, 6.0, 6.1, 6.0, 5.6, 5.0, 4.2, 3.2,
      1.9, 0.5,
    ];
  const rad = (x) => {
    const u = ((x + L / 2) / L) * (R.length - 1),
      i = Math.max(0, Math.min(R.length - 2, Math.floor(u))),
      f = u - i;
    return R[i] * (1 - f) + R[i + 1] * f;
  };
  const yc = (x) =>
    (x < -4 ? 0.03 * (x + 4) * (x + 4) : 0) -
    (x > 9 ? 0.016 * (x - 9) * (x - 9) : 0) +
    (x > -3 && x < 3 ? 0.35 * Math.cos((x * Math.PI) / 6) : 0);
  const topK = (x) => (x > 8 ? 0.66 : 0.84),
    hump = (x) => Math.exp(-Math.pow((x + 8) / 1.4, 2)) * 0.9;
  const surf = (x, a, out) => {
    const r = rad(x),
      ca = Math.cos(a),
      sa = Math.sin(a);
    return out.set(
      x,
      yc(x) + r * ca * (ca > 0 ? topK(x) : 0.92) + (ca > 0.8 ? hump(x) * ca : 0),
      r * sa * 0.92
    );
  };
  const NX = 60,
    NA = 36,
    pos = [],
    cen = [],
    uv = [],
    idx = [],
    _s = new THREE.Vector3();
  for (let i = 0; i <= NX; i++) {
    const x = -L / 2 + (i * L) / NX;
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA) * Math.PI * 2;
      surf(x, a, _s);
      pos.push(_s.x, _s.y, _s.z);
      cen.push(x, yc(x), 0);
      uv.push(j / NA, i / NX);
    }
  }
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NA; j++) {
      const a = i * (NA + 1) + j,
        b = a + NA + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const bodyG = new THREE.BufferGeometry();
  bodyG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bodyG.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 3));
  bodyG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  bodyG.setIndex(idx);
  bodyG.computeVertexNormals();
  const skin = new THREE.ShaderMaterial({
    side: THREE.FrontSide,
    fog: false,
    uniforms: U,
    vertexShader: WHALE_VS,
    fragmentShader: WHALE_FS,
  });
  inner.add(new THREE.Mesh(bodyG, skin));
  const partMat = (span) =>
    new THREE.ShaderMaterial({
      side: THREE.FrontSide,
      fog: false,
      uniforms: Object.assign(
        {
          span: {
            value: span,
          },
        },
        U
      ),
      vertexShader: `uniform float span; uniform vec3 cSide, cBack, cBelly; varying vec3 vL; varying vec3 vBase; varying vec2 vDF;
     void main(){ vL = position; vec4 w = modelMatrix*vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix)*normal); vec3 v = normalize(cameraPosition - w.xyz);
       float dif = 0.5 + 0.5*max(dot(n, normalize(vec3(0.25, 1.0, 0.45))), 0.0); float f = pow(1.0 - max(dot(n, v), 0.0), 2.4);
       float edge = span > 0.0 ? smoothstep(0.2, 0.9, position.z/span) : 0.0; vBase = mix(mix(cBack, cSide, 0.55), cBelly*0.95, edge); vDF = vec2(dif, f);
       gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float k, glitch, time; uniform vec3 cRim, red; varying vec3 vL; varying vec3 vBase; varying vec2 vDF;
      void main(){ float dif = vDF.x, f = vDF.y; float vein = smoothstep(0.92, 1.0, sin(vL.x*2.2 + vL.z*1.3 - time*1.5))*0.25;
        vec3 c = vBase*dif + cRim*f*1.0 + vec3(0.8, 0.95, 1.0)*vein;
        if (glitch > 0.001) c = mix(c, red*(0.4 + dif*0.4 + f), glitch*0.85); gl_FragColor = vec4(c*k, 1.0); }`,
    });
  const finM = partMat(1.6),
    tailM = partMat(0),
    knobM = partMat(0);
  const finShape = () => {
    const s = new THREE.Shape(),
      Lf = 13,
      top = [],
      bot = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48,
        w = 3.0 * Math.pow(1 - t, 0.55) + 0.3;
      top.push([t * Lf, w * 0.55 + (t < 0.94 ? Math.abs(Math.sin(t * Math.PI * 8)) * 0.32 : 0)]);
      bot.push([t * Lf, -w * 0.45]);
    }
    s.moveTo(0, 0);
    top.forEach(([x, y]) => s.lineTo(x, y));
    for (let i = bot.length - 1; i >= 0; i--) s.lineTo(bot[i][0], bot[i][1]);
    s.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
      curveSegments: 4,
    });
    geo.translate(0, 0, -0.11);
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  const fins = [-1, 1].map((sd) => {
    const piv = new THREE.Group();
    const fx = 8.4,
      r = rad(fx);
    piv.position.set(fx, yc(fx) - r * 0.55, sd * r * 0.72);
    piv.rotation.y = -sd * (Math.PI / 2 + 0.45);
    inner.add(piv);
    const tilt = new THREE.Group();
    tilt.rotation.z = -0.5;
    piv.add(tilt);
    const fm = new THREE.Mesh(finShape(), finM);
    fm.scale.z = -1 * sd * 0 + 1;
    tilt.add(fm);
    return tilt;
  });
  const fk = new THREE.Shape();
  fk.moveTo(0, 0);
  const lobe = (sd) => {
    [
      [-1.2, sd * 2.3],
      [-2.6, sd * 5.4],
      [-3.7, sd * 7.7],
      [-4.5, sd * 8.2],
    ].forEach(([x, y]) => fk.lineTo(x, y));
    for (let i = 1; i <= 24; i++) {
      const t = i / 24,
        xx = -4.5 + t * 2.8 + Math.sin(t * Math.PI * 5) * 0.12,
        yy = sd * 8.2 * (1 - t) + sd * 0.35;
      fk.lineTo(xx, yy);
    }
  };
  lobe(1);
  fk.lineTo(-1.6, 0.15);
  fk.lineTo(-1.6, -0.15);
  lobe(-1);
  fk.lineTo(0, 0);
  const fkG = new THREE.ExtrudeGeometry(fk, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 2,
    curveSegments: 4,
  });
  fkG.translate(0, 0, -0.13);
  fkG.rotateX(Math.PI / 2);
  const tailPiv = new THREE.Group();
  inner.add(tailPiv);
  tailPiv.add(new THREE.Mesh(fkG, tailM));
  const knobs = new THREE.Group();
  inner.add(knobs);
  const kG = new THREE.SphereGeometry(0.24, 10, 8);
  for (let i = 0; i < 24; i++) {
    const x = 11.5 + (i % 12) * 0.55,
      a = (i < 12 ? -1 : 1) * (0.16 + ((i * 7) % 5) * 0.06);
    surf(x, a, _s);
    const m = new THREE.Mesh(kG, knobM);
    m.position.copy(_s);
    m.scale.set(1, 0.6, 1);
    knobs.add(m);
  }
  for (let i = 0; i < 7; i++)
    for (const sd of [-1, 1]) {
      surf(16.6 - i * 1.2, sd * Math.PI * 0.64, _s);
      const m = new THREE.Mesh(kG, knobM);
      m.position.copy(_s);
      m.scale.setScalar(0.8);
      knobs.add(m);
    }
  if (window.mergeStatic) window.mergeStatic(knobs);
  for (const sd of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const x = 18.3 - i * 0.6;
      surf(x, sd * Math.PI * 0.6, _s);
      pts.push(_s.clone().multiplyScalar(1.012));
    }
    inner.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 5, false),
        new THREE.MeshBasicMaterial({
          color: 0x0b1b44,
          fog: false,
        })
      )
    );
  }
  const eyes = [],
    _q = new THREE.Quaternion(),
    _z = new THREE.Vector3(0, 0, 1),
    _n = new THREE.Vector3();
  for (const sd of [-1, 1]) {
    const x = 9.2;
    surf(x, sd * Math.PI * 0.6, _s);
    const sock = new THREE.Group();
    sock.position.copy(_s);
    _n.set(0.25, _s.y - yc(x), _s.z).normalize();
    _q.setFromUnitVectors(_z, _n);
    sock.quaternion.copy(_q);
    sock.scale.setScalar(1.6);
    inner.add(sock);
    const lid = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.16, 10, 28),
      new THREE.MeshBasicMaterial({
        color: 0x0a1f5c,
        fog: false,
      })
    );
    lid.scale.set(1.35, 0.72, 1);
    sock.add(lid);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0x03060f,
        fog: false,
      })
    );
    ball.scale.set(1.3, 0.7, 0.45);
    sock.add(ball);
    const piv = new THREE.Group();
    piv.position.z = 0.02;
    sock.add(piv);
    const irisG = new THREE.Group();
    irisG.position.z = 0.27;
    piv.add(irisG);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.045, 6, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cRim || '#7ff8ff'),
        fog: false,
      })
    );
    irisG.add(ring);
    const hl = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        fog: false,
      })
    );
    hl.position.set(0.16, 0.12, 0.06);
    irisG.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), hl.material);
    hl2.position.set(-0.12, -0.1, 0.06);
    irisG.add(hl2);
    eyes.push({
      sock,
      piv,
      irisG,
    });
  }
  const P = new Float32Array(nPts * 3),
    B = new Float32Array(nPts * 3);
  for (let i = 0; i < nPts; i++) {
    surf(-17 + Math.random() * 35, Math.random() * Math.PI * 2, _s);
    B.set([_s.x, _s.y * 1.06, _s.z * 1.08], i * 3);
  }
  P.set(B);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const ptMat = new THREE.PointsMaterial({
    color: new THREE.Color(cRim || '#7ff8ff'),
    size: 0.24,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  ptMat.onBeforeCompile = (sh) => {
    sh.uniforms.time = U.time;
    sh.uniforms.swim = U.swim;
    sh.vertexShader =
      'uniform float time, swim;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.y += sin(time*1.6*swim - transformed.x*0.2)*1.6*clamp((4.0 - transformed.x)/22.0, 0.0, 1.0);'
      );
  };
  ptMat.customProgramCacheKey = () => 'whalePts';
  inner.add(new THREE.Points(pg, ptMat));
  const wave = (x, t, sw) =>
    Math.sin(t * 1.6 * sw - x * 0.2) * 1.6 * Math.min(1, Math.max(0, (4 - x) / 22));
  const _c = new THREE.Vector3();
  return {
    group: g,
    U,
    eyes,
    k: 1,
    animate(t, dt, cam, swim) {
      U.time.value = t % 1000;
      U.swim.value = swim;
      const tx = -L / 2,
        ty = yc(tx) + wave(tx, t, swim),
        slope = wave(tx + 0.5, t, swim) - wave(tx - 0.5, t, swim) + (yc(tx + 0.5) - yc(tx - 0.5));
      tailPiv.position.set(tx + 0.25, ty, 0);
      tailPiv.rotation.z = -Math.atan(slope) * 1.3;
      fins[0].rotation.z = -0.5 + Math.sin(t * 1.1 * swim) * 0.22;
      fins[1].rotation.z = -0.5 + Math.sin(t * 1.1 * swim + 0.4) * 0.22;
      eyes.forEach((e) => {
        e.sock.worldToLocal(_c.copy(cam.position));
        _c.normalize();
        e.irisG.position.set(
          Math.max(-0.32, Math.min(0.32, _c.x * 0.4)),
          Math.max(-0.14, Math.min(0.14, _c.y * 0.25)),
          0.27
        );
      });
    },
  };
}
function faceTexDrone(kind) {
  return canvasTex(128, 96, (x, w, h) => {
    x.fillStyle = '#081024';
    x.beginPath();
    if (x.roundRect) x.roundRect(4, 4, w - 8, h - 8, 22);
    else x.rect(4, 4, w - 8, h - 8);
    x.fill();
    x.strokeStyle = 'rgba(95,247,255,0.15)';
    x.lineWidth = 1;
    for (let i = 12; i < h; i += 6) {
      x.beginPath();
      x.moveTo(10, i);
      x.lineTo(w - 10, i);
      x.stroke();
    }
    const C = kind === 'sad' ? '#7fb6ff' : kind === 'dizzy' ? '#ffd23f' : '#5ff7ff';
    x.strokeStyle = C;
    x.fillStyle = C;
    x.shadowColor = C;
    x.shadowBlur = 10;
    x.lineCap = 'round';
    x.lineWidth = 7;
    const E = [
      [42, 40],
      [86, 40],
    ];
    if (kind === 'happy') {
      E.forEach(([ex, ey]) => {
        x.beginPath();
        if (x.roundRect) x.roundRect(ex - 7, ey - 13, 14, 26, 7);
        else x.rect(ex - 7, ey - 13, 14, 26);
        x.fill();
      });
      x.beginPath();
      x.arc(64, 58, 14, 0.2 * Math.PI, 0.8 * Math.PI);
      x.stroke();
    } else if (kind === 'sparkle') {
      E.forEach(([ex, ey]) => {
        x.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 - Math.PI / 2,
            r = i % 2 ? 5 : 15;
          x.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r);
        }
        x.closePath();
        x.fill();
      });
      x.beginPath();
      x.moveTo(48, 60);
      x.quadraticCurveTo(64, 82, 80, 60);
      x.closePath();
      x.fill();
    } else if (kind === 'sad') {
      E.forEach(([ex, ey]) => {
        x.beginPath();
        x.arc(ex, ey + 8, 11, 1.15 * Math.PI, 1.85 * Math.PI);
        x.stroke();
      });
      x.fillStyle = '#7fb6ff';
      [
        [34, 56],
        [94, 58],
      ].forEach(([tx, ty]) => {
        x.beginPath();
        x.moveTo(tx, ty - 7);
        x.quadraticCurveTo(tx + 6, ty + 2, tx, ty + 5);
        x.quadraticCurveTo(tx - 6, ty + 2, tx, ty - 7);
        x.fill();
      });
      x.beginPath();
      x.arc(64, 78, 12, 1.2 * Math.PI, 1.8 * Math.PI);
      x.stroke();
    } else {
      E.forEach(([ex, ey]) => {
        x.lineWidth = 4;
        x.beginPath();
        for (let i = 0; i < 40; i++) {
          const a = i * 0.45,
            r = 2 + i * 0.3;
          x.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r);
        }
        x.stroke();
      });
      x.lineWidth = 5;
      x.beginPath();
      for (let i = 0; i <= 10; i++) x.lineTo(46 + i * 3.6, 70 + Math.sin(i * 1.4) * 4);
      x.stroke();
    }
  });
}
function makeCuteDrone() {
  const g = new THREE.Group(),
    tilt = new THREE.Group();
  g.add(tilt);
  const shell = new THREE.MeshStandardMaterial({
    color: 0x2fd6ec,
    emissive: 0x0b3f4a,
    roughness: 0.32,
    metalness: 0.12,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x101a33,
    roughness: 0.4,
    metalness: 0.5,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), shell);
  body.scale.set(1.25, 0.92, 1.15);
  tilt.add(body);
  const faces = {
    happy: faceTexDrone('happy'),
    sparkle: faceTexDrone('sparkle'),
    sad: faceTexDrone('sad'),
    dizzy: faceTexDrone('dizzy'),
  };
  const faceMat = new THREE.MeshBasicMaterial({
    map: faces.happy,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  body.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1.006, 24, 16, Math.PI / 2 - 0.72, 1.44, Math.PI / 2 - 0.52, 1.04),
      faceMat
    )
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.045, 6, 40),
    new THREE.MeshBasicMaterial({
      color: 0x00ffd5,
      fog: false,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.12;
  body.add(ring);
  const props = [],
    lights = [];
  [0.25, 0.75, 1.25, 1.75].forEach((a, i) => {
    const ang = a * Math.PI,
      arm = new THREE.Group();
    arm.rotation.y = ang;
    tilt.add(arm);
    const ag = new THREE.CapsuleGeometry(0.22, 1.25, 4, 10);
    ag.rotateZ(Math.PI / 2);
    const am = new THREE.Mesh(ag, shell);
    am.position.set(1.35, 0.2, 0);
    arm.add(am);
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.22, 4, 14), shell);
    pod.position.set(2.15, 0.28, 0);
    arm.add(pod);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.22, 12),
      new THREE.MeshStandardMaterial({
        color: 0xd6e6ff,
        metalness: 0.9,
        roughness: 0.2,
      })
    );
    cap.position.set(2.15, 0.72, 0);
    arm.add(cap);
    const pr = new THREE.Group();
    pr.position.set(2.15, 0.84, 0);
    arm.add(pr);
    for (const s of [0, Math.PI]) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.035, 0.2), dark);
      bl.position.x = 0.5;
      bl.rotation.x = 0.12;
      const h = new THREE.Group();
      h.rotation.y = s;
      h.add(bl);
      pr.add(h);
    }
    const blur = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 28),
      new THREE.MeshBasicMaterial({
        color: 0xb8ecff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      })
    );
    blur.rotation.x = -Math.PI / 2;
    blur.position.set(2.15, 0.85, 0);
    arm.add(blur);
    const nl = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 ? 0xff2fd6 : 0x00ffd5,
        fog: false,
      })
    );
    nl.position.set(2.15, 0.05, 0.38);
    arm.add(nl);
    props.push(pr);
    lights.push(nl);
  });
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.55, 0.6), dark);
  cam.position.set(0, -0.95, 0.35);
  tilt.add(cam);
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xff2a3a,
      fog: false,
    })
  );
  lens.position.set(0, -0.95, 0.68);
  tilt.add(lens);
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6),
    new THREE.MeshStandardMaterial({
      color: 0xcfd8e8,
      metalness: 0.9,
      roughness: 0.25,
    })
  );
  rod.position.set(0, -1.45, 0.3);
  tilt.add(rod);
  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.045, 6, 14, Math.PI * 1.4),
    rod.material
  );
  hook.position.set(0, -1.82, 0.3);
  hook.rotation.set(0, Math.PI / 2, Math.PI * 0.8);
  tilt.add(hook);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex('rgba(0,255,213,1)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  glow.scale.set(5, 4, 1);
  glow.position.z = -0.3;
  tilt.add(glow);
  if (window.mergeStatic) {
    const keep = new Set([...props, ...lights, lens, body]);
    window.mergeStatic(tilt, {
      recursive: true,
      skip: (ch) => keep.has(ch),
    });
  }
  g.scale.setScalar(0.74);
  return {
    group: g,
    tilt,
    glow,
    faceList: Object.values(faces),
    face(kind) {
      if (faces[kind] && faceMat.map !== faces[kind]) {
        faceMat.map = faces[kind];
      }
    },
    animate(t, dt) {
      props.forEach((p, i) => (p.rotation.y += dt * (48 + i * 3)));
      lights.forEach((l, i) => (l.visible = Math.sin(t * 6 + i * 1.6) > -0.2));
      lens.material.color.setHex(Math.sin(t * 4) > 0 ? 0xff2a3a : 0x5a0a12);
    },
  };
}
