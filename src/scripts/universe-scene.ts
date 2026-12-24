import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ColorManagement,
  Fog,
  Group,
  IcosahedronGeometry,
  LinearSRGBColorSpace,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Spherical,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WireframeGeometry,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { iconPath } from '../data/icons';
import { rings, type Ring, type Skill } from '../data/universe';

ColorManagement.enabled = false;

export interface UniverseHandle {
  setActive(active: boolean): void;
  focus(index: number | null): void;
  dispose(): void;
}

interface Options {
  reducedMotion: boolean;
  tooltip: HTMLElement;
  onFocusChange(index: number | null): void;
}

const RADII = [2.3, 3.3, 4.3, 5.3, 6.3];
const PERIODS = [34, 44, 54, 64, 74]; // seconds per revolution
const TILTS: [number, number][] = [
  [0.1, -0.06],
  [-0.08, 0.07],
  [0.06, 0.05],
  [-0.05, -0.06],
  [0.04, 0.04],
];
const CHIP_HEIGHT = 0.5;
const BG = new Color('#070a14');

/* ----------------------------------------------------------------- shaders */
const ringVert = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const ringFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uDir;
  uniform float uOpacity;
  uniform float uGlow;
  uniform float uCamDist;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    float t = fract(vUv.x * 4.0 - uTime * 0.12 * uDir);
    float pulse = pow(smoothstep(0.0, 1.0, t), 14.0);
    float dashes = step(0.5, fract(vUv.x * 160.0)) * 0.25;
    float depth = 1.0 - smoothstep(uCamDist - 5.0, uCamDist + 6.0, vDepth) * 0.7;
    float a = (0.42 + dashes + pulse * 1.6) * uGlow * depth * uOpacity;
    vec3 col = mix(uColor, vec3(1.0), pulse * 0.6);
    gl_FragColor = vec4(col * a, a);
  }
`;
const coreVert = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const coreFrag = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = 1.0 - max(dot(vNormal, vView), 0.0);
    vec3 deep = vec3(0.11, 0.06, 0.38);
    vec3 mid = vec3(0.45, 0.30, 0.95);
    vec3 hot = vec3(0.95, 0.91, 1.0);
    float light = max(dot(vNormal, normalize(vec3(-0.4, 0.6, 0.7))), 0.0);
    vec3 col = mix(deep, mid, light);
    col = mix(col, hot, pow(light, 6.0) * 0.8);
    col += vec3(0.78, 0.7, 1.0) * pow(f, 2.5) * (0.9 + 0.1 * sin(uTime * 2.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const starVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.5 + aSeed * 2.0) + aSeed * 30.0));
    gl_PointSize = (1.5 + aSeed * 2.5) * uPixelRatio * (40.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const starFrag = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 2.0) * vA;
    gl_FragColor = vec4(vec3(a), a);
  }
`;
const trailVert = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aFade;
  varying float vFade;
  void main() {
    vFade = aFade;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (2.0 + aFade * 9.0) * uPixelRatio * (12.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const trailFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vFade * uOpacity;
    vec3 col = mix(uColor, vec3(1.0), smoothstep(0.7, 1.0, vFade));
    gl_FragColor = vec4(col * a, a);
  }
`;

/* ----------------------------------------------------------------- textures */
function radialTexture(stops: [number, string][], size = 256): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(c);
}

function chipTexture(skill: Skill, ring: Ring): { tex: CanvasTexture; aspect: number } {
  const S = 3; // supersampling
  const H = 34 * S;
  const m = 3 * S;
  const font = `600 ${14.5 * S}px "Inter Variable", "Segoe UI", system-ui, sans-serif`;
  const d = iconPath(skill.slug);
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const textW = probe.measureText(skill.label).width;
  const padL = 12 * S;
  const icon = 18 * S;
  const gap = 8 * S;
  const padR = 14 * S;
  const W = Math.ceil(padL + (d ? icon + gap : 0) + textW + padR);

  const c = document.createElement('canvas');
  c.width = W + m * 2;
  c.height = H + m * 2;
  const ctx = c.getContext('2d')!;
  const r = H / 2;
  const pill = () => {
    ctx.beginPath();
    ctx.roundRect(m, m, W, H, r);
  };
  pill();
  const bg = ctx.createLinearGradient(0, m, 0, m + H);
  bg.addColorStop(0, 'rgba(24, 29, 48, 0.96)');
  bg.addColorStop(1, 'rgba(10, 13, 24, 0.96)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 1.6 * S;
  ctx.strokeStyle = ring.color;
  ctx.globalAlpha = 0.85;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // glossy top band
  ctx.beginPath();
  ctx.roundRect(m + 5 * S, m + 2.5 * S, W - 10 * S, H * 0.36, H * 0.18);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();

  let x = m + padL;
  if (d) {
    ctx.save();
    ctx.translate(x, m + (H - icon) / 2);
    ctx.scale(icon / 24, icon / 24);
    ctx.fillStyle = skill.color;
    ctx.fill(new Path2D(d));
    ctx.restore();
    x += icon + gap;
  }
  ctx.font = font;
  ctx.fillStyle = '#e6edf3';
  ctx.textBaseline = 'middle';
  ctx.fillText(skill.label, x, m + H / 2 + S);

  const tex = new CanvasTexture(c);
  tex.anisotropy = 4;
  return { tex, aspect: c.width / c.height };
}

function textTexture(text: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '700 72px "JetBrains Mono Variable", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(210, 190, 255, 0.9)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 128, 68);
  return new CanvasTexture(c);
}

/* ---------------------------------------------------------------- the scene */
export async function createUniverse(
  container: HTMLElement,
  canvas: HTMLCanvasElement,
  opts: Options,
): Promise<UniverseHandle> {
  // chip labels are drawn to canvas, so wait (briefly) for the webfonts
  await Promise.race([
    Promise.allSettled([
      document.fonts.load('600 16px "Inter Variable"'),
      document.fonts.load('700 16px "JetBrains Mono Variable"'),
    ]),
    new Promise((r) => setTimeout(r, 1500)),
  ]);

  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = LinearSRGBColorSpace;

  const scene = new Scene();
  scene.fog = new Fog(BG, 12, 26);
  const camera = new PerspectiveCamera(40, 1, 0.1, 200);
  const time = { value: 0 };
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  /* ---- controls ---- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const controls = new OrbitControls(camera, canvas);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.55;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = 1.4;
  controls.autoRotate = !opts.reducedMotion;
  controls.autoRotateSpeed = 0.35;
  if (!fine) {
    // keep vertical page scrolling on touch screens; taps still select chips
    controls.enableRotate = false;
    canvas.style.touchAction = 'pan-y';
  }

  /* ---- background stars ---- */
  const STARS = 900;
  const sp = new Float32Array(STARS * 3);
  const ss = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    const v = new Vector3().randomDirection().multiplyScalar(30 + Math.random() * 40);
    sp.set([v.x, v.y, v.z], i * 3);
    ss[i] = Math.random();
  }
  const starGeo = track(new BufferGeometry());
  starGeo.setAttribute('position', new BufferAttribute(sp, 3));
  starGeo.setAttribute('aSeed', new BufferAttribute(ss, 1));
  const starMat = track(
    new ShaderMaterial({
      vertexShader: starVert,
      fragmentShader: starFrag,
      uniforms: { uTime: time, uPixelRatio: { value: pixelRatio } },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  /* ---- core ---- */
  const core = new Group();
  scene.add(core);
  const coreMat = track(new ShaderMaterial({ vertexShader: coreVert, fragmentShader: coreFrag, uniforms: { uTime: time } }));
  const coreMesh = new Mesh(track(new SphereGeometry(1, 64, 64)), coreMat);
  core.add(coreMesh);
  const wireMat = track(new LineBasicMaterial({ color: '#c9b6ff', transparent: true, opacity: 0.22, depthWrite: false }));
  const wire = new LineSegments(track(new WireframeGeometry(track(new IcosahedronGeometry(1.22, 2)))), wireMat);
  core.add(wire);
  const outerWire = new LineSegments(
    track(new WireframeGeometry(track(new IcosahedronGeometry(1.55, 1)))),
    track(new LineBasicMaterial({ color: '#58a6ff', transparent: true, opacity: 0.08, depthWrite: false })),
  );
  core.add(outerWire);
  const haloTex = track(
    radialTexture([
      [0, 'rgba(160,130,255,0.85)'],
      [0.25, 'rgba(124,92,255,0.35)'],
      [0.6, 'rgba(91,140,255,0.08)'],
      [1, 'rgba(91,140,255,0)'],
    ]),
  );
  const haloMat = track(new SpriteMaterial({ map: haloTex, blending: AdditiveBlending, depthWrite: false, fog: false }));
  const halo = new Sprite(haloMat);
  halo.scale.setScalar(6.5);
  core.add(halo);
  const glyphMat = track(new SpriteMaterial({ map: track(textTexture('</>')), depthTest: false, transparent: true, fog: false }));
  const glyph = new Sprite(glyphMat);
  glyph.scale.set(1.1, 0.55, 1);
  glyph.renderOrder = 10;
  core.add(glyph);

  /* ---- rings, chips, comets ---- */
  interface ChipState {
    sprite: Sprite;
    mat: SpriteMaterial;
    base: Vector2;
    aspect: number;
    phase: number;
    hover: number;
    skill: Skill;
    ring: number;
  }
  interface RingState {
    group: Group;
    orbit: Group;
    mats: ShaderMaterial[];
    chips: ChipState[];
    trail: { geo: BufferGeometry; mat: ShaderMaterial; positions: Float32Array };
    radius: number;
    dir: number;
    speed: number;
    opacity: number;
    intro: number;
  }

  const ringStates: RingState[] = [];
  const chipSprites: Sprite[] = [];
  const TRAIL = 28;

  rings.forEach((ring, ri) => {
    const radius = RADII[ri];
    const dir = ri % 2 === 0 ? 1 : -1;
    const group = new Group();
    group.rotation.set(TILTS[ri][0], 0, TILTS[ri][1]);
    scene.add(group);

    const color = new Color(ring.color);
    const makeRingMat = (glow: number) =>
      track(
        new ShaderMaterial({
          vertexShader: ringVert,
          fragmentShader: ringFrag,
          uniforms: {
            uColor: { value: color },
            uTime: time,
            uDir: { value: dir },
            uOpacity: { value: 1 },
            uGlow: { value: glow },
            uCamDist: { value: 15 },
          },
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
    const thinMat = makeRingMat(1);
    const glowMat = makeRingMat(0.18);
    const thin = new Mesh(track(new TorusGeometry(radius, 0.012, 6, 360)), thinMat);
    const thick = new Mesh(track(new TorusGeometry(radius, 0.07, 8, 240)), glowMat);
    thin.rotation.x = thick.rotation.x = Math.PI / 2;
    group.add(thin, thick);

    const orbit = new Group();
    group.add(orbit);

    const chips: ChipState[] = ring.skills.map((skill, si) => {
      const { tex, aspect } = chipTexture(skill, ring);
      track(tex);
      const mat = track(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      const sprite = new Sprite(mat);
      const base = new Vector2(CHIP_HEIGHT * aspect, CHIP_HEIGHT);
      sprite.scale.set(base.x, base.y, 1);
      const phase = (si / ring.skills.length) * Math.PI * 2 + ri * 0.7;
      sprite.position.set(Math.cos(phase) * radius, 0, Math.sin(phase) * radius);
      sprite.userData = { ri, si };
      orbit.add(sprite);
      chipSprites.push(sprite);
      return { sprite, mat, base, aspect, phase, hover: 0, skill, ring: ri };
    });

    // comet: a head plus a fading trail following the orbit
    const positions = new Float32Array(TRAIL * 3);
    const fade = new Float32Array(TRAIL);
    for (let k = 0; k < TRAIL; k++) fade[k] = 1 - k / TRAIL;
    const trailGeo = track(new BufferGeometry());
    trailGeo.setAttribute('position', new BufferAttribute(positions, 3));
    trailGeo.setAttribute('aFade', new BufferAttribute(fade, 1));
    const trailMat = track(
      new ShaderMaterial({
        vertexShader: trailVert,
        fragmentShader: trailFrag,
        uniforms: { uColor: { value: color }, uOpacity: { value: 1 }, uPixelRatio: { value: pixelRatio } },
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    const trail = new Points(trailGeo, trailMat);
    trail.frustumCulled = false;
    group.add(trail);

    ringStates.push({
      group,
      orbit,
      mats: [thinMat, glowMat],
      chips,
      trail: { geo: trailGeo, mat: trailMat, positions },
      radius,
      dir,
      speed: (Math.PI * 2) / PERIODS[ri],
      opacity: 1,
      intro: opts.reducedMotion ? 1 : 0,
    });
  });

  /* ---- camera framing ---- */
  const spherical = new Spherical(15, 1.08, 0.35);
  let camDist = 15;
  let introT = opts.reducedMotion ? 1 : 0;
  const frame = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 50 : 40;
    camera.updateProjectionMatrix();
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const portrait = camera.aspect < 1;
    // on tall screens look down from higher up so the orbits read as circles and fill the height
    spherical.phi = portrait ? 0.48 : 1.08;
    const needW = (portrait ? 7.5 : 7.6) / (halfTan * camera.aspect);
    const needH = (portrait ? 6.6 : 5.4) / halfTan;
    camDist = Math.max(needW, needH, 12.5);
    scene.fog = new Fog(BG, camDist - 4, camDist + 12);
    const chipScale = Math.min(Math.max(camDist / 14, 1), 1.7);
    const h0 = CHIP_HEIGHT * chipScale;
    ringStates.forEach((r) => r.chips.forEach((c) => c.base.set(h0 * c.aspect, h0)));
    ringStates.forEach((r) => r.mats.forEach((m) => (m.uniforms.uCamDist.value = camDist)));
    if (introT >= 1) {
      spherical.radius = camDist;
      camera.position.setFromSpherical(spherical);
      camera.lookAt(0, 0, 0);
      controls.update();
    }
    if (!running) render();
  };
  camera.position.setFromSpherical(new Spherical(30, 0.7, -0.6));
  camera.lookAt(0, 0, 0);

  /* ---- interaction ---- */
  const raycaster = new Raycaster();
  const ndc = new Vector2(10, 10);
  let pointerInside = false;
  let hovered: ChipState | null = null;
  let focused: number | null = null;
  let timeScale = 1;

  const chipFor = (s: Sprite) => ringStates[s.userData.ri].chips[s.userData.si];

  const pick = (clientX: number, clientY: number): ChipState | null => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(chipSprites, false);
    for (const h of hits) {
      const c = chipFor(h.object as Sprite);
      if (focused === null || c.ring === focused) return c;
    }
    return null;
  };

  const showTooltip = (c: ChipState | null) => {
    const tip = opts.tooltip;
    if (!c) {
      tip.dataset.show = 'false';
      return;
    }
    const ring = rings[c.ring];
    tip.style.setProperty('--ring', ring.color);
    tip.querySelector('[data-tip-label]')!.textContent = c.skill.label;
    tip.querySelector('[data-tip-ring]')!.textContent = ring.name;
    tip.dataset.show = 'true';
  };

  const placeTooltip = () => {
    if (!hovered) return;
    const v = new Vector3();
    hovered.sprite.getWorldPosition(v).project(camera);
    const x = (v.x * 0.5 + 0.5) * container.clientWidth;
    const y = (-v.y * 0.5 + 0.5) * container.clientHeight;
    opts.tooltip.style.transform = `translate(${x}px, ${y}px)`;
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointerInside = true;
    const c = pick(e.clientX, e.clientY);
    if (c !== hovered) {
      hovered = c;
      showTooltip(c);
      canvas.style.cursor = c ? 'pointer' : 'grab';
    }
  };
  const onLeave = () => {
    pointerInside = false;
    hovered = null;
    showTooltip(null);
  };
  let downAt = { x: 0, y: 0 };
  const onDown = (e: PointerEvent) => {
    downAt = { x: e.clientX, y: e.clientY };
    if (fine) canvas.style.cursor = 'grabbing';
  };
  const onUp = (e: PointerEvent) => {
    if (fine) canvas.style.cursor = hovered ? 'pointer' : 'grab';
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return; // was a drag
    const c = pick(e.clientX, e.clientY);
    if (c) {
      setFocus(focused === c.ring ? null : c.ring);
      if (e.pointerType !== 'mouse') {
        hovered = c;
        showTooltip(c);
      }
    } else {
      setFocus(null);
      if (e.pointerType !== 'mouse') {
        hovered = null;
        showTooltip(null);
      }
    }
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  if (fine) canvas.style.cursor = 'grab';

  const setFocus = (index: number | null) => {
    if (focused === index) return;
    focused = index;
    if (hovered && index !== null && hovered.ring !== index) {
      hovered = null;
      showTooltip(null);
    }
    opts.onFocusChange(index);
    if (!running) {
      update(opts.reducedMotion ? 1 : 0);
      render();
    }
  };

  /* ---- loop ---- */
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
  const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);
  const tmp = new Vector3();

  const render = () => renderer.render(scene, camera);
  let inUpdate = false;
  const syncControls = () => {
    inUpdate = true;
    controls.update();
    inUpdate = false;
  };

  const update = (dt: number, introDt = dt) => {
    const slow = hovered && pointerInside ? 0.12 : 1;
    timeScale += (slow - timeScale) * Math.min(dt * 6, 1);
    if (!opts.reducedMotion) time.value += dt * timeScale;
    const t = time.value;

    // entrance: camera glides in, rings expand one after another
    if (introT < 1) {
      introT = Math.min(introT + introDt / 2.6, 1);
      const k = easeOut(introT);
      const from = new Spherical(30, 0.7, -0.6);
      const s = new Spherical(
        from.radius + (camDist - from.radius) * k,
        from.phi + (spherical.phi - from.phi) * k,
        from.theta + (spherical.theta - from.theta) * k,
      );
      camera.position.setFromSpherical(s);
      camera.lookAt(0, 0, 0);
      if (introT >= 1) syncControls();
    } else {
      syncControls();
    }

    core.rotation.y = t * 0.15;
    wire.rotation.x = t * 0.07;
    outerWire.rotation.y = -t * 0.05;
    halo.scale.setScalar(6.2 + Math.sin(t * 1.3) * 0.5);
    stars.rotation.y = t * 0.006;

    ringStates.forEach((r, ri) => {
      // intro scale
      if (r.intro < 1) r.intro = Math.min(1, Math.max(0, (introT * 2.6 - ri * 0.18) / 1.4));
      const s = easeOut(r.intro);
      r.group.scale.setScalar(0.001 + s);

      // focus dimming
      const target = focused === null || focused === ri ? 1 : 0.12;
      r.opacity += (target - r.opacity) * Math.min(dt * 5, 1);
      const boost = focused === ri ? 1.6 : 1;
      r.mats[0].uniforms.uOpacity.value = r.opacity * boost;
      r.mats[1].uniforms.uOpacity.value = r.opacity * boost;
      r.trail.mat.uniforms.uOpacity.value = r.opacity;

      const angle = t * r.speed * r.dir;
      for (const c of r.chips) {
        const a = c.phase + angle;
        c.sprite.position.set(Math.cos(a) * r.radius, 0, Math.sin(a) * r.radius);
        const h = hovered === c ? 1 : 0;
        c.hover += (h - c.hover) * Math.min(dt * 10, 1);
        const sc = 1 + c.hover * 0.28 + (focused === ri ? 0.1 : 0);
        c.sprite.scale.set(c.base.x * sc, c.base.y * sc, 1);
        // depth-aware opacity: chips behind the core fade slightly
        c.sprite.getWorldPosition(tmp);
        const depth = tmp.distanceTo(camera.position) - camDist;
        const depthFade = 1 - Math.min(Math.max(depth / 9, 0), 1) * 0.45;
        c.mat.opacity = r.opacity * depthFade * s;
        c.sprite.renderOrder = hovered === c ? 5 : 1;
      }

      // comet trail sits half a step between two chips
      const head = angle + Math.PI / r.chips.length;
      for (let k = 0; k < TRAIL; k++) {
        const a = head - r.dir * k * 0.022;
        r.trail.positions.set([Math.cos(a) * r.radius, 0, Math.sin(a) * r.radius], k * 3);
      }
      (r.trail.geo.attributes.position as BufferAttribute).needsUpdate = true;
    });

    placeTooltip();
  };

  const loop = () => {
    const raw = clock.getDelta();
    update(Math.min(raw, 0.05), Math.min(raw, 0.25));
    render();
    if (running) raf = requestAnimationFrame(loop);
  };

  const setActive = (active: boolean) => {
    if (active === running) return;
    running = active;
    if (active) {
      clock.getDelta();
      raf = requestAnimationFrame(loop);
    } else cancelAnimationFrame(raf);
  };

  // reduced motion: no autoplay, but the scene still re-renders while the user drags it
  if (opts.reducedMotion) {
    controls.enableDamping = false;
    controls.addEventListener('change', () => {
      if (inUpdate) return;
      update(1);
      render();
    });
  }

  const ro = new ResizeObserver(frame);
  ro.observe(container);
  frame();
  if (opts.reducedMotion) {
    spherical.radius = camDist;
    camera.position.setFromSpherical(spherical);
    camera.lookAt(0, 0, 0);
    update(1);
    render();
  }

  return {
    setActive: (a) => setActive(a && !opts.reducedMotion),
    focus: setFocus,
    dispose() {
      setActive(false);
      ro.disconnect();
      controls.dispose();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
