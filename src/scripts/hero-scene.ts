import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  ColorManagement,
  LinearSRGBColorSpace,
  WebGLRenderer,
} from 'three';

// Author colors as plain sRGB hex values, no linear conversion: what is written is what is shown.
ColorManagement.enabled = false;

export interface SceneHandle {
  setActive(active: boolean): void;
  dispose(): void;
}

const PALETTE = {
  sky: new Color('#58a6ff'),
  violet: new Color('#bc8cff'),
  rose: new Color('#ff6b9d'),
  leaf: new Color('#3fb950'),
};

/* ------------------------------------------------------------------ floor */
const floorVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const floorFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
  varying vec3 vWorld;
  float gridLine(vec2 p, float width) {
    vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
    return 1.0 - min(min(g.x, g.y) / width, 1.0);
  }
  void main() {
    vec2 p = vWorld.xz / 2.4;
    p.y += uTime * 0.55;
    float d = length(vWorld.xz - cameraPosition.xz);
    float near = exp(-d * 0.028);
    float line = gridLine(p, 1.25);
    float t = clamp(vWorld.x / 70.0 + 0.5, 0.0, 1.0);
    vec3 col = t < 0.5 ? mix(uA, uB, t * 2.0) : mix(uB, uC, (t - 0.5) * 2.0);
    // a soft wave of light travelling toward the viewer
    float pulse = 0.5 + 0.5 * sin(vWorld.z * 0.12 + uTime * 1.6);
    vec3 glow = col * line * (0.9 + pulse * 0.6) * near * 1.6;
    vec3 base = vec3(0.020, 0.024, 0.055) * near;
    float horizon = pow(1.0 - near, 5.0);
    vec3 haze = mix(uB, vec3(0.95, 0.85, 1.0), 0.25) * horizon * 0.45;
    float alpha = clamp(near * 1.4 + horizon, 0.0, 1.0);
    gl_FragColor = vec4(base + glow + haze, alpha);
  }
`;

/* ----------------------------------------------------------------- aurora */
const auroraVert = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float x = p.x * 0.02;
    float wave = sin(x * 2.1 + uTime * 0.35 + uSeed) * 6.0
               + sin(x * 4.7 - uTime * 0.22 + uSeed * 2.0) * 2.5
               + sin(x * 9.3 + uTime * 0.5) * 0.8;
    p.y += wave * (0.6 + uv.y * 0.4);
    p.z += cos(x * 1.7 + uTime * 0.3 + uSeed) * 8.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const auroraFrag = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uIntensity;
  uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise(float x) { float i = floor(x); float f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  void main() {
    float h = fract(vUv.x * 0.9 + uTime * 0.015 + uSeed * 0.1);
    vec3 col = h < 0.5 ? mix(uA, uB, h * 2.0) : mix(uB, uC, (h - 0.5) * 2.0);
    // curtain: bright lower edge, long fade upward
    float curtain = smoothstep(0.0, 0.08, vUv.y) * pow(1.0 - vUv.y, 2.2);
    // vertical striations drifting sideways
    float rays = 0.55 + 0.45 * noise(vUv.x * 160.0 + uTime * 0.6 + uSeed * 10.0);
    float band = 0.6 + 0.4 * sin(vUv.x * 18.0 + uTime * 0.4 + uSeed);
    float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    float a = curtain * rays * band * edge * uIntensity;
    gl_FragColor = vec4(col * a, a);
  }
`;

/* ------------------------------------------------------------------ stars */
const starVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vTwinkle = 0.45 + 0.55 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
    vColor = aColor;
    gl_PointSize = aSize * uPixelRatio * (90.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const starFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float core = smoothstep(0.5, 0.0, d);
    float a = pow(core, 2.5) * vTwinkle;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

/* ------------------------------------------------------------ horizon glow */
const glowFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.0, 6.0);
    float d = length(p);
    float g = exp(-d * 3.2) * (0.85 + 0.15 * sin(uTime * 0.8));
    float line = exp(-abs(vUv.y - 0.5) * 220.0) * smoothstep(0.5, 0.05, abs(vUv.x - 0.5));
    vec3 col = uColor * g + vec3(0.95, 0.9, 1.0) * line * 0.9;
    float a = clamp(g + line, 0.0, 1.0);
    gl_FragColor = vec4(col * a, a);
  }
`;
const uvVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/* ---------------------------------------------------------------- meteors */
const meteorFrag = /* glsl */ `
  uniform float uLife;
  varying vec2 vUv;
  void main() {
    float tail = pow(vUv.x, 3.0);
    float thick = smoothstep(0.5, 0.0, abs(vUv.y - 0.5));
    float fade = smoothstep(0.0, 0.15, uLife) * smoothstep(1.0, 0.6, uLife);
    float a = tail * thick * fade;
    gl_FragColor = vec4(vec3(1.0) * a, a);
  }
`;

export function createHeroScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }): SceneHandle {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = LinearSRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(60, 1, 0.1, 400);
  camera.position.set(0, 2.4, 10);
  let BASE_PITCH = 0.3;
  camera.rotation.x = BASE_PITCH;

  const gradientUniforms = { uA: { value: PALETTE.sky }, uB: { value: PALETTE.violet }, uC: { value: PALETTE.rose } };
  const time = { value: 0 };

  // floor
  const floorMat = new ShaderMaterial({
    vertexShader: floorVert,
    fragmentShader: floorFrag,
    uniforms: { uTime: time, ...gradientUniforms },
    transparent: true,
    depthWrite: false,
  });
  const floor = new Mesh(new PlaneGeometry(400, 260, 1, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -110;
  scene.add(floor);

  // horizon glow
  const glowMat = new ShaderMaterial({
    vertexShader: uvVert,
    fragmentShader: glowFrag,
    uniforms: { uColor: { value: PALETTE.violet.clone().lerp(new Color('#7c5cff'), 0.4) }, uTime: time },
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const glow = new Mesh(new PlaneGeometry(520, 90), glowMat);
  glow.position.set(0, 0, -235);
  scene.add(glow);

  // aurora ribbons
  const auroraGeo = new PlaneGeometry(420, 70, 220, 1);
  const auroras = [
    { y: 70, z: -200, seed: 0.0, intensity: 0.95, uA: PALETTE.sky, uB: PALETTE.violet, uC: PALETTE.rose },
    { y: 52, z: -170, seed: 2.3, intensity: 0.75, uA: PALETTE.leaf, uB: PALETTE.sky, uC: PALETTE.violet },
    { y: 92, z: -230, seed: 4.1, intensity: 0.55, uA: PALETTE.violet, uB: PALETTE.rose, uC: PALETTE.sky },
  ].map((a) => {
    const mat = new ShaderMaterial({
      vertexShader: auroraVert,
      fragmentShader: auroraFrag,
      uniforms: {
        uTime: time,
        uSeed: { value: a.seed },
        uIntensity: { value: a.intensity },
        uA: { value: a.uA },
        uB: { value: a.uB },
        uC: { value: a.uC },
      },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    });
    const mesh = new Mesh(auroraGeo, mat);
    mesh.position.set(0, a.y, a.z);
    scene.add(mesh);
    return mesh;
  });

  // stars
  const STAR_COUNT = window.innerWidth < 700 ? 900 : 1800;
  const pos = new Float32Array(STAR_COUNT * 3);
  const size = new Float32Array(STAR_COUNT);
  const seed = new Float32Array(STAR_COUNT);
  const color = new Float32Array(STAR_COUNT * 3);
  const tints = [new Color('#ffffff'), new Color('#cfe0ff'), new Color('#e6d8ff'), new Color('#ffd6e6')];
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 80 + Math.random() * 160;
    const theta = (Math.random() - 0.5) * Math.PI * 1.3;
    const phi = Math.random() * Math.PI * 0.48 + 0.02; // above horizon
    pos[i * 3] = Math.sin(theta) * Math.cos(phi) * r;
    pos[i * 3 + 1] = Math.sin(phi) * r + 2;
    pos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r;
    size[i] = Math.random() < 0.06 ? 9 + Math.random() * 6 : 3 + Math.random() * 4;
    seed[i] = Math.random();
    const c = tints[(Math.random() * tints.length) | 0];
    color.set([c.r, c.g, c.b], i * 3);
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(pos, 3));
  starGeo.setAttribute('aSize', new BufferAttribute(size, 1));
  starGeo.setAttribute('aSeed', new BufferAttribute(seed, 1));
  starGeo.setAttribute('aColor', new BufferAttribute(color, 3));
  const starMat = new ShaderMaterial({
    vertexShader: starVert,
    fragmentShader: starFrag,
    uniforms: { uTime: time, uPixelRatio: { value: pixelRatio } },
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  // meteors
  const meteorGeo = new PlaneGeometry(26, 0.35);
  const meteors = [0, 1].map((i) => {
    const mat = new ShaderMaterial({
      vertexShader: uvVert,
      fragmentShader: meteorFrag,
      uniforms: { uLife: { value: 0 } },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new Mesh(meteorGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, mat, start: 3 + i * 5.5, period: 11, from: { x: 0, y: 0 } };
  });

  // interaction
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (!opts.reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the scene feeling wide on portrait screens
    camera.fov = w / h < 0.8 ? 75 : 60;
    BASE_PITCH = w / h < 0.8 ? 0.42 : 0.3;
    camera.updateProjectionMatrix();
    if (!running) renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let last = performance.now();
  const clock = {
    getDelta() {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      return dt;
    },
  };
  let running = false;
  let raf = 0;

  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    time.value += dt;
    const t = time.value;

    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    camera.position.x = pointer.x * 1.2;
    camera.position.y = 2.4 - pointer.y * 0.35;
    camera.rotation.y = -pointer.x * 0.05;
    camera.rotation.x = BASE_PITCH + pointer.y * 0.03;
    stars.rotation.y = t * 0.004;

    for (const m of meteors) {
      const local = (t - m.start) % m.period;
      if (t < m.start || local > 1.6) {
        m.mesh.visible = false;
        continue;
      }
      if (!m.mesh.visible) {
        m.from.x = -60 + Math.random() * 90;
        m.from.y = 70 + Math.random() * 40;
        m.mesh.visible = true;
      }
      const life = local / 1.6;
      m.mat.uniforms.uLife.value = life;
      m.mesh.position.set(m.from.x + life * 55, m.from.y - life * 24, -160);
      m.mesh.rotation.z = -0.41;
    }

    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  };

  const setActive = (active: boolean) => {
    if (opts.reducedMotion) return;
    if (active === running) return;
    running = active;
    if (active) {
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    } else cancelAnimationFrame(raf);
  };

  resize();
  if (opts.reducedMotion) {
    time.value = 12;
    frame();
  }

  return {
    setActive,
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      [floor.geometry, glow.geometry, auroraGeo, starGeo, meteorGeo].forEach((g) => g.dispose());
      [floorMat, glowMat, starMat, ...auroras.map((a) => a.material), ...meteors.map((m) => m.mat)].forEach((m) =>
        m.dispose(),
      );
      renderer.dispose();
    },
  };
}
