// =============================================================
//  Ambientación 3D de la invitación (Three.js) — Gala de graduación
//  Luces bokeh doradas · confeti metálico · birretes lanzados al aire ·
//  brillo dorado que forma "2026" y un corazón · carrusel de fotos ·
//  fuegos artificiales dorados en el cierre.
// =============================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const PHOTOS = [
  { src: 'assets/img/foto1.jpg', caption: 'Aventuras compartidas' },
  { src: 'assets/img/foto2.jpg', caption: 'Comprometidos con el cambio' },
  { src: 'assets/img/foto3.jpg', caption: 'Compartiendo la mesa' },
  { src: 'assets/img/foto4.jpg', caption: 'Orgullo de nuestras raíces' },
  { src: 'assets/img/foto5.jpg', caption: 'Tradición que nos une' },
  { src: 'assets/img/foto6.jpg', caption: 'Días de campo y amistad' },
  { src: 'assets/img/foto7.jpg', caption: 'Celebrando juntos' },
];

const COARSE = matchMedia('(pointer: coarse)').matches;
const LOW = COARSE || Math.min(innerWidth, innerHeight) < 700;
const Q = LOW
  ? { morph: 5200, confetti: 260, bokeh: 26, burstSize: 90, pr: 1.5 }
  : { morph: 8000, confetti: 480, bokeh: 42, burstSize: 150, pr: 2 };
const BURSTS = 10;
const CAPS = 7;
const TAU = Math.PI * 2;

const C = {
  gold: new THREE.Color('#F2D27A'),
  goldHi: new THREE.Color('#FFE9A8'),
  goldDeep: new THREE.Color('#E2B652'),
  cream: new THREE.Color('#FFF6DA'),
  blue: new THREE.Color('#4C7DFF'),
  white: new THREE.Color('#FFFFFF'),
};

// Configuración de cada escena
//  confetti = piezas por segundo que caen del techo
const SCENES = {
  0: { shape: 'dust', pos: [0, 0, 0], alpha: 0.55, size: 1.0, photos: 'hidden', confetti: 3, bloom: 0.75 },
  1: { shape: 'text', pos: null, alpha: 1.15, size: 1.0, photos: 'hidden', confetti: 12, bloom: 0.85 },
  2: { shape: 'dust', pos: [0, 0, 0], alpha: 0.45, size: 1.0, photos: 'drift', confetti: 5, bloom: 0.75 },
  3: { shape: 'dust', pos: [0, 0, 0], alpha: 0.45, size: 1.0, photos: 'drift2', confetti: 5, bloom: 0.75 },
  4: { shape: 'dust', pos: [0, 0, -4], alpha: 0.35, size: 1.0, photos: 'carousel', confetti: 2, bloom: 0.7 },
  5: { shape: 'dust', pos: [0, 0, 0], alpha: 0.45, size: 1.0, photos: 'hidden', confetti: 4, bloom: 0.75 },
  6: { shape: 'heart', pos: [0, 0.6, -5], alpha: 0.5, size: 1.1, photos: 'orbit', confetti: 16, bloom: 0.9, fireworks: true },
};

// ---------- GLSL ----------
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const SOFT_POINT_FRAG = /* glsl */`
varying vec3 vColor; varying float vA;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = 1. - smoothstep(0., .5, d);
  a = a * a * 1.4 + (1. - smoothstep(0., .12, d)) * .6;
  gl_FragColor = vec4(vColor * a * vA, 1.);
}`;

// ---------- utilidades ----------
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

export class World {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sceneId = 0;
    this.cfg = SCENES[0];
    this.time = 0;
    this.pointer = new THREE.Vector2();
    this.pointerS = new THREE.Vector2();
    this.nextFirework = 0;
    this.carAngle = 0;
    this.carVel = 0;
    this.carTarget = 0;
    this.nextFlip = 0;
    this.dragging = false;
    this.lastInteract = -10;
    this.front = -1;
    this.confettiCarry = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    if (!renderer.getContext()) throw new Error('WebGL no disponible');
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr));
    renderer.setClearColor(0x050817, 1);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
    this.camera.position.set(0, 0, 14);
    this.scene.add(this.camera);
    this.baseCam = this.camera.clone();

    // Reflejos suaves para el dorado metálico (birretes y confeti)
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;

    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.5, 0.82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.#buildBackdrop();
    this.#buildLights();
    this.#buildBokeh();
    this.#buildMorph();
    this.#buildConfetti();
    this.#buildCaps();
    this.#buildFireworks();

    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();
    this.#bindEvents();
    this.resize();
  }

  async init() {
    await Promise.all([this.#loadPhotos(), this.#buildTextTarget()]);
    this.renderer.setAnimationLoop(() => this.#frame());
  }

  // ======================= Construcción =======================
  /** Fondo: azul noche elegante con un halo cálido, como un salón iluminado */
  #buildBackdrop() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        cTop: { value: new THREE.Color('#17266B') },
        cMid: { value: new THREE.Color('#0A1236') },
        cBot: { value: new THREE.Color('#050817') },
        cWarm: { value: new THREE.Color('#1C2456') },
      },
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */`
        uniform float uTime; uniform vec3 cTop, cMid, cBot, cWarm; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y * .5 + .5;
          vec3 col = mix(cBot, cMid, smoothstep(.2, .55, h));
          col = mix(col, cTop, smoothstep(.55, .95, h));
          // Halo cálido detrás del contenido
          float glow = pow(max(0., dot(d, normalize(vec3(0., .15, -1.)))), 6.);
          col += cWarm * glow * .7 * (.85 + .15 * sin(uTime * .4));
          gl_FragColor = vec4(col, 1.);
        }`,
    });
    this.backdrop = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), mat);
    this.scene.add(this.backdrop);
  }

  #buildLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight('#FFF1D0', 2.4);
    key.position.set(3, 6, 8);
    const rim = new THREE.DirectionalLight('#7FA0FF', 1.1);
    rim.position.set(-6, -2, -5);
    this.scene.add(key, rim);
  }

  /** Luces desenfocadas (bokeh) que flotan lentamente al fondo */
  #buildBokeh() {
    const n = Q.bokeh;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      pos.set([rand(-30, 30), rand(-11, 11), rand(-30, -10)], i * 3);
      const r = Math.random();
      if (r < 0.6) c.copy(C.gold).lerp(C.goldHi, Math.random());
      else if (r < 0.85) c.copy(C.cream);
      else c.copy(C.blue).lerp(C.white, 0.3);
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = rand(50, 150);
      ph[i] = Math.random() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    this.bokehMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 } },
      vertexShader: /* glsl */`
        uniform float uTime, uPR; attribute vec3 aColor; attribute float aSize, aPhase;
        varying vec3 vColor; varying float vA;
        void main(){
          vec3 p = position;
          p.x += sin(uTime * .07 + aPhase) * 1.2;
          p.y += cos(uTime * .09 + aPhase * 1.7) * .9;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vA = .12 * (.7 + .3 * sin(uTime * .5 + aPhase));
          gl_PointSize = aSize * uPR * (18. / -mv.z);
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vColor; varying float vA;
        void main(){
          float d = length(gl_PointCoord - .5) * 2.;
          float disk = 1. - smoothstep(.82, 1., d);
          float ring = smoothstep(.55, .92, d) * disk;
          gl_FragColor = vec4(vColor * (disk * .55 + ring * .45) * vA, 1.);
        }`,
    });
    const pts = new THREE.Points(g, this.bokehMat);
    pts.frustumCulled = false;
    this.scene.add(pts);
  }

  /** Brillo dorado que flota y se transforma ("2026", corazón) */
  #buildMorph() {
    const n = Q.morph;
    this.N = n;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), rnd = new Float32Array(n);
    this.mSpeed = new Float32Array(n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      pos.set([rand(-10, 10), rand(-9, 9), rand(-10, 2)], i * 3);
      const r = Math.random();
      if (r < 0.7) c.copy(C.gold).lerp(C.goldHi, Math.random() * 0.6);
      else if (r < 0.93) c.copy(C.cream);
      else c.copy(C.blue).lerp(C.white, 0.4);
      col.set([c.r, c.g, c.b], i * 3);
      rnd[i] = Math.random();
      this.mSpeed[i] = rand(0.55, 1.5);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
    this.morphMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uSize: { value: 1 }, uAlpha: { value: 0.55 }, uNoise: { value: 1 } },
      vertexShader: /* glsl */`
        uniform float uTime, uPR, uSize, uAlpha, uNoise;
        attribute vec3 aColor; attribute float aRand;
        varying vec3 vColor; varying float vA;
        void main(){
          vec3 p = position;
          float t = uTime;
          p += uNoise * .09 * vec3(
            sin(t * .6 + aRand * 31. + p.y * 1.3),
            cos(t * .5 + aRand * 17. + p.x * 1.1),
            sin(t * .4 + aRand * 11.));
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          // Destello: cada partícula brilla de a ratos
          float tw = pow(.5 + .5 * sin(t * (1.2 + aRand * 2.) + aRand * 60.), 3.);
          vA = uAlpha * (.35 + .65 * tw);
          gl_PointSize = uSize * (.55 + aRand * .9) * uPR * (34. / -mv.z);
        }`,
      fragmentShader: SOFT_POINT_FRAG,
    });
    this.morph = new THREE.Points(g, this.morphMat);
    this.morph.frustumCulled = false;
    this.morphPivot = new THREE.Group();
    this.morphPivot.add(this.morph);
    this.scene.add(this.morphPivot);
    this.morphPosTarget = new THREE.Vector3();

    this.shapes = {
      dust: this.#shape((i, out) => {
        out.set([rand(-16, 16), rand(-9, 9), rand(-12, 1)], i * 3);
      }),
      heart: this.#shape((i, out) => {
        if (Math.random() < 0.6) {
          // Contorno
          const t = Math.random() * TAU, s = rand(0.94, 1.03);
          const x = 16 * Math.pow(Math.sin(t), 3);
          const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
          out.set([x * s * 0.27, y * s * 0.27 + 0.4, gauss() * 0.3], i * 3);
        } else {
          // Relleno uniforme: (x²+y²−1)³ − x²y³ ≤ 0
          let x, y;
          do { x = rand(-1.15, 1.15); y = rand(-1, 1.3); } while (Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y > 0);
          out.set([x * 3.75, y * 3.45 - 0.75, gauss() * 0.4], i * 3);
        }
      }),
    };
    this.target = this.shapes.dust;
    this.morphRate = 1.5;
  }

  #shape(fn) {
    const out = new Float32Array(this.N * 3);
    for (let i = 0; i < this.N; i++) fn(i, out);
    return out;
  }

  async #buildTextTarget() {
    try { await document.fonts.load('700 200px Cinzel'); } catch { /* fuente por defecto */ }
    const cv = document.createElement('canvas');
    cv.width = 1200; cv.height = 420;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "700 300px Cinzel, 'Times New Roman', serif";
    ctx.fillText('2026', cv.width / 2, cv.height / 2 + 10);
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const pts = [];
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let y = 0; y < cv.height; y += 2) {
      for (let x = 0; x < cv.width; x += 2) {
        if (data[(y * cv.width + x) * 4 + 3] > 140) {
          pts.push(x, y);
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    const w = maxX - minX, cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const count = pts.length / 2;
    const norm = new Float32Array(this.N * 3);
    for (let i = 0; i < this.N; i++) {
      const k = Math.floor(Math.random() * count) * 2;
      norm[i * 3] = (pts[k] - cx + rand(-1, 1)) / w;
      norm[i * 3 + 1] = -(pts[k + 1] - cy + rand(-1, 1)) / w;
      norm[i * 3 + 2] = gauss() * 0.012;
    }
    this.textNorm = norm;
    this.shapes.text = new Float32Array(this.N * 3);
  }

  #layoutText() {
    const slot = document.querySelector('[data-slot="2026"]');
    if (!slot || !this.textNorm) return;
    const r = slot.getBoundingClientRect();
    if (!r.width) return;
    this.#syncBaseCam();
    const y = r.top + r.height / 2;
    const a = this.#worldAt(r.left, y, 0);
    const b = this.#worldAt(r.right, y, 0);
    const c = this.#worldAt(r.left + r.width / 2, y, 0);
    const W = a.distanceTo(b) * 0.95;
    const t = this.shapes.text, n = this.textNorm;
    for (let i = 0; i < t.length; i++) t[i] = n[i] * W;
    this.morphPosTarget.copy(c);
  }

  /** Confeti metálico que cae girando */
  #buildConfetti() {
    const n = Q.confetti;
    const geo = new THREE.PlaneGeometry(0.17, 0.09);
    const mat = new THREE.MeshStandardMaterial({ metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      if (r < 0.55) c.copy(C.goldDeep).lerp(C.gold, Math.random());
      else if (r < 0.75) c.copy(C.cream);
      else if (r < 0.9) c.copy(C.white);
      else c.set('#3D63D6');
      mesh.setColorAt(i, c);
    }
    this.scene.add(mesh);
    this.confetti = {
      mesh, n,
      alive: new Uint8Array(n),
      p: new Float32Array(n * 3), v: new Float32Array(n * 3),
      r: new Float32Array(n * 3), w: new Float32Array(n * 3),
      fall: new Float32Array(n), sway: new Float32Array(n),
      dummy: new THREE.Object3D(),
    };
    for (let i = 0; i < n; i++) this.#parkConfetti(i);
  }

  #parkConfetti(i) {
    const K = this.confetti;
    K.alive[i] = 0;
    K.dummy.position.set(0, -999, 0);
    K.dummy.scale.setScalar(0);
    K.dummy.updateMatrix();
    K.mesh.setMatrixAt(i, K.dummy.matrix);
  }

  #spawnConfetti(x, y, z, vx = 0, vy = 0, vz = 0) {
    const K = this.confetti;
    let i = K.alive.indexOf(0);
    if (i < 0) return;
    K.alive[i] = 1;
    K.p.set([x, y, z], i * 3);
    K.v.set([vx, vy, vz], i * 3);
    K.r.set([rand(0, TAU), rand(0, TAU), rand(0, TAU)], i * 3);
    K.w.set([rand(-5, 5), rand(-4, 4), rand(-6, 6)], i * 3);
    K.fall[i] = rand(0.9, 1.7);
    K.sway[i] = Math.random() * 100;
  }

  /** Birrete de graduación */
  #makeCap() {
    const g = new THREE.Group();
    const navy = new THREE.MeshStandardMaterial({ color: '#0E1846', roughness: 0.75, metalness: 0, envMapIntensity: 0.15 });
    const navySide = new THREE.MeshStandardMaterial({ color: '#0A1238', roughness: 0.8, metalness: 0, envMapIntensity: 0.15, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: '#E2B652', roughness: 0.28, metalness: 0.95 });

    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 1.5), navy);
    board.position.y = 0.24;
    const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.44, 32, 1, true), navySide);
    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16), gold);
    button.position.y = 0.3;

    const cordHolder = new THREE.Group();
    cordHolder.position.y = 0.285;
    cordHolder.rotation.y = -Math.PI / 4;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.06, 8), gold);
    cord.rotation.z = Math.PI / 2;
    cord.position.x = 0.53;
    cordHolder.add(cord);

    const hang = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), gold);
    hang.position.set(0.75, 0.07, 0.75);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.1, 0.3, 12), gold);
    tassel.position.set(0.75, -0.28, 0.75);

    g.add(board, skull, button, cordHolder, hang, tassel);
    g.scale.setScalar(LOW ? 0.85 : 1.05);
    return g;
  }

  #buildCaps() {
    this.caps = [];
    for (let i = 0; i < CAPS; i++) {
      const mesh = this.#makeCap();
      mesh.visible = false;
      this.scene.add(mesh);
      this.caps.push({ mesh, v: new THREE.Vector3(), w: new THREE.Vector3(), delay: 0, active: false });
    }
  }

  /** ¡Lanzamiento de birretes! */
  tossCaps() {
    if (this.reduced) return;
    this.caps.forEach((c, i) => {
      const x = ((i + 0.5) / CAPS - 0.5) * Math.min(this.spanX * 1.5, 18) + rand(-0.5, 0.5);
      c.mesh.position.set(x, -10, rand(-3, 1.5));
      c.mesh.rotation.set(rand(-0.4, 0.4), rand(0, TAU), rand(-0.4, 0.4));
      c.v.set(-x * 0.12 + rand(-0.6, 0.6), rand(14.5, 17), rand(-0.4, 0.4));
      c.w.set(rand(-3, 3), rand(-4, 4), rand(-3, 3));
      c.delay = this.time + rand(0, 0.45);
      c.active = true;
      c.mesh.visible = false;
    });
  }

  #buildFireworks() {
    const n = BURSTS * Q.burstSize;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aVel', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aStart', new THREE.BufferAttribute(new Float32Array(n).fill(-100), 1));
    g.setAttribute('aRand', new THREE.BufferAttribute(Float32Array.from({ length: n }, Math.random), 1));
    this.fwMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 } },
      vertexShader: /* glsl */`
        uniform float uTime, uPR; attribute vec3 aVel, aColor; attribute float aStart, aRand;
        varying vec3 vColor; varying float vA;
        void main(){
          float t = uTime - aStart;
          float life = 2. + aRand * .9;
          if (t < 0. || t > life) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; vColor = vec3(0.); return; }
          float k = 1.7;
          vec3 p = position + aVel * (1. - exp(-k * t)) / k * 2.;
          p.y -= .32 * t * t;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          float f = 1. - t / life;
          vA = f * f * (.65 + .35 * sin(t * 28. + aRand * 50.));
          vColor = aColor;
          gl_PointSize = (1.3 + aRand * 1.7) * uPR * (42. / -mv.z) * (.45 + .55 * f);
        }`,
      fragmentShader: SOFT_POINT_FRAG,
    });
    this.fireworks = new THREE.Points(g, this.fwMat);
    this.fireworks.frustumCulled = false;
    this.scene.add(this.fireworks);
    this.fwSlot = 0;
  }

  async #loadPhotos() {
    const loader = new THREE.ImageLoader();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const maxTex = Math.min(this.renderer.capabilities.maxTextureSize, LOW ? 1600 : 2400);
    // Las fotos originales son de 3200 px; para la GPU se reducen con suavizado de alta
    // calidad (nítidas y livianas en celulares). El visor usa el archivo completo.
    const toTexture = (img) => {
      const s = Math.min(1, maxTex / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      return tex;
    };
    const images = await Promise.all(PHOTOS.map((p) => loader.loadAsync(p.src)));
    this.photos = images.map((img, i) => {
      const tex = toTexture(img);
      const aspect = img.width / img.height;
      const mat = new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex }, uReveal: { value: 0 }, uTime: { value: 0 }, uAspect: { value: aspect },
          uDim: { value: 1 }, uGold: { value: C.gold.clone() }, uSeed: { value: i * 3.7 },
        },
        vertexShader: /* glsl */`
          uniform float uTime, uReveal; varying vec2 vUv;
          void main(){
            vUv = uv; vec3 p = position;
            float w = 1. - uReveal;
            p.z += sin(uv.x * 5. + uTime * 2.) * .06 * w + sin(uv.y * 4. + uTime * 1.3) * .015;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          }`,
        fragmentShader: /* glsl */`
          uniform sampler2D uMap; uniform float uReveal, uAspect, uDim, uSeed, uTime; uniform vec3 uGold;
          varying vec2 vUv;
          ${NOISE}
          float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
          void main(){
            vec2 p = (vUv - .5) * vec2(uAspect, 1.);
            float d = sdRound(p, vec2(uAspect * .5, .5), .055);
            float mask = 1. - smoothstep(-.003, .003, d);
            vec3 col = texture2D(uMap, vUv).rgb;
            float rim = smoothstep(-.03, -.012, d) * mask;
            col = mix(col, uGold * .9, rim * .85);
            float sheen = smoothstep(.0, .5, sin((vUv.x + vUv.y) * 3. - uTime * .7) - .5) * .035;
            col += sheen;
            float n = snoise(vec3(vUv * 3.2, uSeed)) * .5 + .5;
            float th = uReveal * 1.25 - .12;
            float e = th - n;
            float vis = smoothstep(0., .02, e);
            float edge = vis * (1. - smoothstep(.01, .06, e));
            col = col * uDim * (gl_FrontFacing ? 1. : .35) + uGold * edge * 1.5;
            float a = mask * max(vis, edge);
            if (a < .01) discard;
            gl_FragColor = vec4(col, a);
          }`,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 24), mat);
      mesh.userData.index = i;
      mesh.position.set(rand(-6, 6), rand(-4, 4), -20);
      mesh.visible = false;
      this.scene.add(mesh);
      return {
        mesh, mat, aspect,
        t: { pos: new THREE.Vector3(), rotY: 0, rotZ: 0, h: 2.4, reveal: 0, dim: 1 },
        h: 2.4,
      };
    });
  }

  // ======================= API pública =======================
  setScene(n) {
    this.sceneId = n;
    this.cfg = SCENES[n] ?? SCENES[0];
    const cfg = this.cfg;
    if (cfg.shape === 'text') {
      this.#layoutText();
      this.target = this.shapes.text;
      this.morphRate = 1.6;
    } else {
      this.target = this.shapes[cfg.shape];
      this.morphPosTarget.set(...cfg.pos);
      this.morphRate = 1.2;
    }
    if (n === 4) { this.carTarget = Math.round(this.carAngle / (TAU / PHOTOS.length)) * (TAU / PHOTOS.length); this.nextFlip = this.time + 3; }
    if (n === 6) {
      this.nextFirework = this.time + 1.5;
      setTimeout(() => { if (this.sceneId === 6) { this.tossCaps(); this.confettiShower(120); this.hooks.onSound?.('popper'); } }, 600);
    }
  }

  /** Celebración al abrir el sobre: lluvia de confeti y birretes al aire */
  celebrate() {
    this.tossCaps();
    this.confettiShower(LOW ? 160 : 260);
  }

  /** Lluvia inmediata de confeti desde arriba */
  confettiShower(count) {
    if (this.reduced) return;
    for (let i = 0; i < count; i++) {
      this.#spawnConfetti(rand(-this.spanX, this.spanX), rand(6.5, 11), rand(-6, 4), rand(-0.6, 0.6), rand(-0.5, 0.3), 0);
    }
  }

  /** Destello dorado en una posición de pantalla (p. ej. al romper el sello) */
  sparkleAt(x, y, power = 0.9) {
    this.burst(this.#rayPlane(this.camera, x, y, 2), power);
    if (this.reduced) return;
    const p = this.#rayPlane(this.camera, x, y, 2);
    for (let i = 0; i < 26; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 5));
      this.#spawnConfetti(p.x, p.y, p.z, v.x, Math.abs(v.y) + 2, v.z * 0.4);
    }
  }

  /** Estallido de chispas doradas en una posición del mundo */
  burst(origin, power = 1) {
    if (this.reduced) return;
    const M = Q.burstSize, slot = this.fwSlot++ % BURSTS, base = slot * M;
    const g = this.fireworks.geometry;
    const P = g.attributes.position.array, V = g.attributes.aVel.array, Cc = g.attributes.aColor.array, S = g.attributes.aStart.array;
    const palette = Math.random() < 0.7 ? [C.gold, C.goldHi, C.cream] : [C.goldHi, C.white, C.blue];
    const v = new THREE.Vector3();
    for (let j = 0; j < M; j++) {
      const i = base + j;
      v.randomDirection().multiplyScalar(rand(0.7, 1.7) * power);
      P.set([origin.x, origin.y, origin.z], i * 3);
      V.set([v.x, v.y, v.z], i * 3);
      const c = palette[(Math.random() * palette.length) | 0];
      Cc.set([c.r, c.g, c.b], i * 3);
      S[i] = this.time + Math.random() * 0.05;
    }
    for (const k of ['position', 'aVel', 'aColor', 'aStart']) g.attributes[k].needsUpdate = true;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.camera.aspect = w / h;
    this.zoom = w / h < 0.5 ? 1.12 : 1;
    // Ancho visible (en unidades del mundo) a la altura del contenido
    this.spanX = Math.max(7, 14 * Math.tan(THREE.MathUtils.degToRad(25)) * (w / h) + 1.5);
    this.wide = Math.min(2.4, Math.max(1, (w / h) / 0.5));   // 1 en celular vertical, >1 en pantallas anchas
    this.big = w / h > 0.9 ? 1.3 : 1;                          // fotos del carrusel más grandes en horizontal
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    const pr = this.renderer.getPixelRatio();
    for (const m of [this.bokehMat, this.morphMat, this.fwMat]) m.uniforms.uPR.value = pr;
    if (this.sceneId === 1) this.#layoutText();
  }

  /** Solo para pruebas: avanza la simulación n cuadros */
  debugStep(n = 60, dt = 1 / 60) { for (let i = 0; i < n; i++) this.#frame(dt); }

  // ======================= Interacción =======================
  #bindEvents() {
    addEventListener('resize', () => this.resize());
    let down = null, lastX = 0, lastT = 0;
    const c = this.canvas;
    addEventListener('pointermove', (e) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      if (down && this.sceneId === 4) {
        const dx = e.clientX - lastX, now = performance.now();
        this.carAngle += dx * 0.006;
        this.carVel = (dx * 0.006) / Math.max(0.008, (now - lastT) / 1000);
        lastX = e.clientX; lastT = now;
        this.lastInteract = this.time;
        if (Math.abs(e.clientX - down.x) > 8) down.moved = true;
      }
    });
    c.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      lastX = e.clientX; lastT = performance.now();
      if (this.sceneId === 4) { this.carVel = 0; this.dragging = true; this.hooks.onInteract?.(); }
    });
    addEventListener('pointerup', (e) => {
      if (!down) return;
      const tap = !down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && performance.now() - down.t < 450;
      this.dragging = false;
      if (this.sceneId === 4) this.carVel = Math.max(-4, Math.min(4, this.carVel));
      down = null;
      if (tap && e.target === c) this.#tap(e.clientX, e.clientY);
    });
    addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      this.pointer.set(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / -30)));
    });
  }

  #tap(x, y) {
    if (this.sceneId === 4 && this.photos) {
      const ndc = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.camera);
      const hit = this.raycaster.intersectObjects(this.photos.map((p) => p.mesh))[0];
      if (hit) { this.hooks.onPhotoTap?.(hit.object.userData.index); return; }
    }
    if (this.sceneId > 0) { this.sparkleAt(x, y, 0.8); this.hooks.onSound?.('spark', { power: 0.6, far: 0 }); }
  }

  #syncBaseCam() {
    this.baseCam.aspect = this.camera.aspect;
    this.baseCam.fov = 50;
    this.baseCam.position.set(0, 0, 14 * (this.zoom || 1));
    this.baseCam.lookAt(0, 0, 0);
    this.baseCam.updateProjectionMatrix();
    this.baseCam.updateMatrixWorld();
  }

  #rayPlane(cam, x, y, z) {
    const v = new THREE.Vector3((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, 0.5).unproject(cam);
    const dir = v.sub(cam.position).normalize();
    const t = (z - cam.position.z) / dir.z;
    return cam.position.clone().add(dir.multiplyScalar(t));
  }
  #worldAt(x, y, z) { return this.#rayPlane(this.baseCam, x, y, z); }

  // ======================= Bucle =======================
  #frame(fixedDt) {
    const dt = fixedDt ?? Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    const t = this.time, cfg = this.cfg, R = this.reduced ? 0.25 : 1;

    // Cámara con paralaje suave
    this.pointerS.x = damp(this.pointerS.x, this.pointer.x, 2.5, dt);
    this.pointerS.y = damp(this.pointerS.y, this.pointer.y, 2.5, dt);
    const cam = this.camera.position;
    cam.x = damp(cam.x, this.pointerS.x * 0.6 * R, 2.2, dt);
    cam.y = damp(cam.y, this.pointerS.y * 0.4 * R, 2.2, dt);
    cam.z = 14 * (this.zoom || 1);
    this.camera.lookAt(0, 0, 0);

    this.backdrop.material.uniforms.uTime.value = t;
    this.bokehMat.uniforms.uTime.value = t;

    // Brillo que se transforma
    const P = this.morph.geometry.attributes.position.array, T = this.target, S = this.mSpeed;
    const base = 1 - Math.exp(-dt * this.morphRate);
    for (let i = 0, n = this.N; i < n; i++) {
      const k = Math.min(1, base * S[i]), j = i * 3;
      P[j] += (T[j] - P[j]) * k;
      P[j + 1] += (T[j + 1] - P[j + 1]) * k;
      P[j + 2] += (T[j + 2] - P[j + 2]) * k;
    }
    this.morph.geometry.attributes.position.needsUpdate = true;
    const mu = this.morphMat.uniforms;
    mu.uTime.value = t;
    mu.uAlpha.value = damp(mu.uAlpha.value, cfg.alpha, 2, dt);
    mu.uSize.value = damp(mu.uSize.value, cfg.size, 3, dt);
    mu.uNoise.value = damp(mu.uNoise.value, cfg.shape === 'text' ? 0.3 : 1, 2, dt);
    this.morphPivot.position.lerp(this.morphPosTarget, 1 - Math.exp(-2.2 * dt));
    const beat = cfg.shape === 'heart' ? 1 + Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) * 0.06 : 1;
    this.morphPivot.scale.setScalar(damp(this.morphPivot.scale.x, beat, 10, dt));

    this.#updateConfetti(dt, t);
    this.#updateCaps(dt);
    if (this.photos) this.#updatePhotos(dt, t);

    // Fuegos artificiales dorados en el cierre
    this.fwMat.uniforms.uTime.value = t;
    if (cfg.fireworks && t > this.nextFirework && !this.reduced) {
      const fx = rand(-4.5, 4.5) * this.wide;
      this.burst(new THREE.Vector3(fx, rand(1, 5), rand(-7, -4)), rand(0.9, 1.4));
      this.hooks.onSound?.('spark', { power: 0.8, far: 0.6 });
      this.nextFirework = t + rand(0.9, 1.8);
    }

    this.bloom.strength = damp(this.bloom.strength, cfg.bloom ?? 0.8, 3, dt);
    this.composer.render();
  }

  #updateConfetti(dt, t) {
    const K = this.confetti;
    if (!this.reduced && this.sceneId > 0) {
      this.confettiCarry += (this.cfg.confetti || 0) * dt;
      while (this.confettiCarry >= 1) {
        this.confettiCarry -= 1;
        this.#spawnConfetti(rand(-this.spanX, this.spanX), rand(7, 8.5), rand(-6, 4));
      }
    }
    const d = K.dummy, drag = Math.exp(-1.6 * dt);
    let any = false;
    for (let i = 0; i < K.n; i++) {
      if (!K.alive[i]) continue;
      any = true;
      const j = i * 3;
      K.v[j] *= drag; K.v[j + 2] *= drag;
      K.v[j + 1] = damp(K.v[j + 1], -K.fall[i], 1.6, dt);
      K.p[j] += (K.v[j] + Math.sin(t * 1.7 + K.sway[i]) * 0.55) * dt;
      K.p[j + 1] += K.v[j + 1] * dt;
      K.p[j + 2] += K.v[j + 2] * dt;
      K.r[j] += K.w[j] * dt; K.r[j + 1] += K.w[j + 1] * dt; K.r[j + 2] += K.w[j + 2] * dt;
      if (K.p[j + 1] < -9.5) { this.#parkConfetti(i); continue; }
      d.position.set(K.p[j], K.p[j + 1], K.p[j + 2]);
      d.rotation.set(K.r[j], K.r[j + 1], K.r[j + 2]);
      d.scale.setScalar(1);
      d.updateMatrix();
      K.mesh.setMatrixAt(i, d.matrix);
    }
    if (any || this._confettiWasAlive) K.mesh.instanceMatrix.needsUpdate = true;
    this._confettiWasAlive = any;
  }

  #updateCaps(dt) {
    for (const c of this.caps) {
      if (!c.active) continue;
      if (this.time < c.delay) continue;
      const m = c.mesh;
      m.visible = true;
      c.v.y -= 9.5 * dt;
      m.position.addScaledVector(c.v, dt);
      m.rotation.x += c.w.x * dt;
      m.rotation.y += c.w.y * dt;
      m.rotation.z += c.w.z * dt;
      if (m.position.y < -11 && c.v.y < 0) { c.active = false; m.visible = false; }
    }
  }

  #updatePhotos(dt, t) {
    const mode = this.sceneId === 0 ? 'hidden' : this.cfg.photos;
    const n = this.photos.length;

    if (mode === 'carousel') {
      // Avanza de a una foto: pausa con la foto centrada y gira a la siguiente
      const step = TAU / n;
      if (this.dragging) {
        this.carTarget = Math.round(this.carAngle / step) * step;
        this.nextFlip = t + 3.5;
      } else {
        if (Math.abs(this.carVel) > 0.05) {
          this.carAngle += this.carVel * dt;
          this.carVel = damp(this.carVel, 0, 3, dt);
          this.carTarget = Math.round(this.carAngle / step) * step;
          this.nextFlip = t + 3.5;
        } else if (t > this.nextFlip && !this.reduced) {
          this.carTarget -= step;
          this.nextFlip = t + 3.2;
        }
        this.carAngle = damp(this.carAngle, this.carTarget, 3.5, dt);
      }
    }

    let best = -1, bestCos = -2;
    this.photos.forEach((ph, i) => {
      const tg = ph.t;
      switch (mode) {
        case 'carousel': {
          const R = 5.4 * this.big, a = this.carAngle + (i / n) * TAU;
          tg.pos.set(Math.sin(a) * R, 0.15, -3.2 + Math.cos(a) * R);
          tg.rotY = ph.mesh.rotation.y + wrap(a - ph.mesh.rotation.y); tg.rotZ = 0; tg.h = (ph.aspect < 1 ? 3.6 : 3.1) * this.big; tg.reveal = 1;
          const cs = Math.cos(a);
          tg.dim = 0.4 + 0.6 * Math.pow(Math.max(0, cs), 2);
          if (cs > bestCos) { bestCos = cs; best = i; }
          break;
        }
        case 'drift':
        case 'drift2': {
          const L = mode === 'drift'
            ? [[-4.6, 3.8, -9], [4.9, 2.2, -11], [-4.2, -3.6, -10], [4.3, -4.2, -8], [0.4, 6.2, -14], [-5.6, 0.2, -13], [5.4, -1, -14]]
            : [[4.4, 3.6, -10], [-4.8, 1.4, -9], [3.9, -2.8, -8], [-3.6, -4.6, -11], [-0.6, 6, -13], [5.6, 0.6, -14], [-5.2, -1.6, -13]];
          const [x, y, zz] = L[i];
          tg.pos.set(x * this.wide + Math.sin(t * 0.3 + i) * 0.35, y + Math.cos(t * 0.25 + i * 2) * 0.3, zz);
          tg.rotY = (x > 0 ? -0.35 : 0.35); tg.rotZ = Math.sin(i * 1.7) * 0.12;
          tg.h = 2.3; tg.reveal = 1; tg.dim = 0.26;
          break;
        }
        case 'orbit': {
          const a = t * 0.18 + (i / n) * TAU;
          tg.pos.set(Math.cos(a) * 6.2 * Math.min(this.wide, 1.9), Math.sin(a) * 5 + 0.4, -8.5 + Math.sin(a) * 1.5);
          tg.rotY = -Math.cos(a) * 0.4; tg.rotZ = Math.sin(a) * 0.1;
          tg.h = 1.7; tg.reveal = 1; tg.dim = 0.42;
          break;
        }
        default:
          tg.reveal = 0; tg.dim = ph.mat.uniforms.uDim.value;
      }

      const k = 1 - Math.exp(-(mode === 'carousel' ? 7 : 2.2) * dt);
      const m = ph.mesh;
      m.position.lerp(tg.pos, k);
      m.rotation.y += (tg.rotY - m.rotation.y) * k;
      m.rotation.z += (tg.rotZ - m.rotation.z) * k;
      ph.h += (tg.h - ph.h) * k;
      m.scale.set(ph.h * ph.aspect, ph.h, 1);
      const u = ph.mat.uniforms;
      u.uTime.value = t;
      u.uReveal.value = damp(u.uReveal.value, tg.reveal, tg.reveal ? 1.3 : 2.2, dt);
      u.uDim.value = damp(u.uDim.value, tg.dim, 4, dt);
      m.visible = u.uReveal.value > 0.003;
      m.renderOrder = mode === 'carousel' ? Math.round((m.position.z + 10) * 10) : 0;
    });

    if (mode === 'carousel' && best !== this.front) {
      this.front = best;
      this.hooks.onFrontPhoto?.(best);
    }
    if (mode !== 'carousel') this.front = -1;
  }
}
