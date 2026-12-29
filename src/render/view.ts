import * as THREE from 'three';
import { ABILITIES } from '../data/abilities';
import { FACTIONS } from '../data/factions';
import { UNITS, def } from '../data/units';
import type { Entity } from '../sim/entity';
import type { Theme } from '../sim/mission';
import { CALM, GAZE, HUMAN } from '../sim/types';
import type { Ev } from '../sim/types';
import type { World } from '../sim/world';
import { detailTexture } from './detail';
import { LAMPS, deepLand, deepUnit, uniforms, unitMaterial } from './material';
import { geometry, release, share } from './models';
import { Post, TIERS } from './post';
import type { Tier } from './post';
import { STEP, Terrain } from './terrain';
import type { Fall, Look } from './terrain';

THREE.ColorManagement.enabled = false;

const LOOKS: Record<Theme, Look> = {
  forest: { ground: [0x56825c, 0xa5835c, 0x2c5a6a, 0x35584a, 0x6a6470, 0x66ab98, 0x6b6340, 0x8d857a, 0x7d7568], dense: 0.022, dark: 0x1b1930, sun: [0.72, 0.62, 0.44], amb: [0.58, 0.58, 0.72], trees: ['tree1', 'tree1', 'tree2'], water: 0x2f7f96 },
  swamp: { ground: [0x687a44, 0x8a7448, 0x35503a, 0x46553a, 0x6a6470, 0x66ab98, 0x625c38, 0x837a66, 0x5f6250], dense: 0.036, dark: 0x161d1c, sun: [0.66, 0.66, 0.42], amb: [0.56, 0.62, 0.56], trees: ['tree3', 'tree3', 'tree2'], water: 0x4a6f48 },
  city: { ground: [0x8c8650, 0xa97e52, 0x3d5f66, 0x66703f, 0x77707c, 0x66ab98, 0x7d6a45, 0xb9875a, 0xa8835f], dense: 0.014, dark: 0x241a20, sun: [0.8, 0.62, 0.4], amb: [0.6, 0.55, 0.6], trees: ['cypress', 'cypress', 'tree1'], water: 0x3f7f86 },
  sky: { ground: [0xb07a98, 0xe0bd94, 0x2a2450, 0x9a6686, 0x8a7a90, 0x66ab98, 0xc98fa8, 0xd9c0c8, 0x8f6f9a], dense: 0.012, dark: 0x151230, sun: [0.45, 0.5, 0.75], amb: [0.5, 0.5, 0.78], trees: ['candy'], water: 0x1c1a40 },
  office: { ground: [0x56825c, 0xd2b07c, 0x2f4450, 0x35584a, 0x7f8a78, 0x9a7448, 0x5c4a42, 0x9a7448, 0x9a8f80], dense: 0.012, dark: 0x15110f, sun: [0.72, 0.6, 0.44], amb: [0.66, 0.6, 0.58], trees: ['tree1', 'tree2'], water: 0x2f4450 },
  mist: { ground: [0x6f8478, 0xa79a86, 0x4a6a72, 0x5a6e66, 0x7b7c82, 0x7fb3a4, 0x74705c, 0x99958e, 0x84867f], dense: 0.05, dark: 0x9fabb0, sun: [0.5, 0.52, 0.5], amb: [0.66, 0.7, 0.74], trees: ['tree1', 'tree3', 'tree2'], water: 0x5f8790 },
  desert: { ground: [0xd6ab62, 0xbd8d50, 0xb23a1c, 0xc79a52, 0x8d6a52, 0x7fb06a, 0xb98a55, 0xb9a284, 0xa8683c], dense: 0.018, dark: 0x2a1720, sun: [0.86, 0.66, 0.42], amb: [0.62, 0.52, 0.56], trees: ['kaktus', 'kaktus', 'kosti'], water: 0xff6a24 },
  bread: { ground: [0x8f9e55, 0xdcbb7c, 0x4f8a96, 0xa98d4c, 0x8a7a6a, 0x66ab98, 0x86683f, 0xc9ab7e, 0xb08a5c], dense: 0.014, dark: 0x231a1c, sun: [0.84, 0.68, 0.44], amb: [0.6, 0.56, 0.6], trees: ['baget', 'baget', 'bulka'], water: 0x5fa6b0 },
  old: { ground: [0xc98f3a, 0xeac673, 0x5a2f6a, 0xa8702c, 0x9a5f2a, 0x7fd0b8, 0x9a6a3a, 0xdcae58, 0x9a5f3a], dense: 0.02, dark: 0x26122f, sun: [0.78, 0.6, 0.5], amb: [0.64, 0.54, 0.76], trees: ['soty', 'soty', 'candy'], water: 0x7a45a0 },
  terrace: { ground: [0x737a66, 0xa89c86, 0x3f5a62, 0x5e6658, 0x5d5a5c, 0x7fb3a4, 0x6a6350, 0xb3aa9c, 0x8a8478], dense: 0.03, dark: 0x7f898f, sun: [0.6, 0.58, 0.5], amb: [0.6, 0.62, 0.7], trees: ['glyba', 'glyba', 'tree3'], water: 0x4f7a86 },
  cave: { ground: [0x5f5266, 0x6b5a50, 0x1f4450, 0x3a3344, 0x383044, 0x6e2f42, 0x5c4a42, 0x766682, 0x4a4056], dense: 0.03, dark: 0x0e0a16, sun: [0.6, 0.5, 0.6], amb: [0.7, 0.64, 0.8], trees: ['shroom'], water: 0x1f6f80 },
};

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpV = new THREE.Vector3();
const tmpF = new THREE.Matrix4();
const ball = new THREE.Sphere(new THREE.Vector3(), 4.5);

class Bucket {
  mesh: THREE.InstancedMesh;
  anim: THREE.InstancedBufferAttribute;
  team: THREE.InstancedBufferAttribute;
  n = 0;
  cap: number;

  constructor(readonly id: string, private readonly scene: THREE.Scene, cap = 16) {
    this.cap = cap;
    [this.mesh, this.anim, this.team] = this.make(cap);
  }

  private make(cap: number): [THREE.InstancedMesh, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute] {
    const g = share(this.id);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    const t = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    t.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iAnim', a);
    g.setAttribute('iTeam', t);
    const m = new THREE.InstancedMesh(g, unitMaterial, cap);
    m.frustumCulled = false;
    m.count = 0;
    this.scene.add(m);
    return [m, a, t];
  }

  add(m: THREE.Matrix4, ax: number, ay: number, az: number, aw: number, color: number, mode: number): void {
    if (this.n >= this.cap) {
      const old = this.mesh;
      const oa = this.anim.array as Float32Array;
      const ot = this.team.array as Float32Array;
      const om = old.instanceMatrix.array as Float32Array;
      this.cap *= 2;
      [this.mesh, this.anim, this.team] = this.make(this.cap);
      (this.anim.array as Float32Array).set(oa);
      (this.team.array as Float32Array).set(ot);
      (this.mesh.instanceMatrix.array as Float32Array).set(om);
      this.scene.remove(old);
      release(old.geometry);
      old.dispose();
    }
    const i = this.n++;
    this.mesh.setMatrixAt(i, m);
    const k = i * 4;
    const a = this.anim.array as Float32Array;
    a[k] = ax;
    a[k + 1] = ay;
    a[k + 2] = az;
    a[k + 3] = aw;
    const t = this.team.array as Float32Array;
    t[k] = ((color >> 16) & 255) / 255;
    t[k + 1] = ((color >> 8) & 255) / 255;
    t[k + 2] = (color & 255) / 255;
    t[k + 3] = mode;
  }

  flush(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.anim.needsUpdate = true;
      this.team.needsUpdate = true;
    }
    this.n = 0;
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    release(this.mesh.geometry);
    this.mesh.dispose();
  }
}

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  size: number;
  color: number;
  g: number;
  hot?: number;
}

interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  max: number;
  color: number;
}

interface Ghost {
  id: string;
  x: number;
  y: number;
  face: number;
  t: number;
  color: number;
  fall: boolean;
}

const SQUAT = new Set(['tolik', 'myasochka', 'ona', 'kareta', 'valentin', 'mops', 'rimma', 'polip', 'koleso', 'grigoriy', 'arhiv', 'pechkoed']);
const SHOTS: Record<string, [number, number]> = { spore: [0xd9e06a, 0.2], coin: [0xe0483a, 0.2], bolt: [0xb46bff, 0.22], spark: [0xffe27a, 0.16], paper: [0xf2ead6, 0.18], curd: [0xffd23f, 0.19], ink: [0x2a2440, 0.22], acid: [0xb6e04a, 0.22] };
const FX: Record<string, number> = { pollen: 0xd9e06a, water: 0x6bb8ff, mist: 0xdfe8ea };

export interface Placement {
  id: string;
  x: number;
  y: number;
  ok: boolean;
}

export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(38, 1, 2, 120);
  private scene = new THREE.Scene();
  private ground3 = new THREE.Scene();
  private wet = new THREE.Scene();
  private turf = new THREE.Scene();
  private fx = new THREE.Group();
  private all = new THREE.Scene();
  private sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100);
  private post: Post;
  private terrain: Terrain | null = null;
  private falls: { f: Fall; t: number }[] = [];
  private stumps: Fall[] = [];
  private dir = new THREE.Vector3(0.45, 0.8, 0.5).normalize();
  private frustum = new THREE.Frustum();
  private camH = 0;
  private slow = 0;
  private calmFor = 0;
  private scale = 1;
  private tier: Tier = TIERS[2];
  private auto = 2;
  private lamps: { d: number; x: number; h: number; y: number; r: number; c: number; k: number }[] = [];
  private world: World | null = null;
  private buckets = new Map<string, Bucket>();
  private fowTex: THREE.DataTexture | null = null;
  private fowData = new Uint8Array(0);
  private fowV = -1;
  private bits: Bit[] = [];
  private rings: Ring[] = [];
  private ghosts: Ghost[] = [];
  private bitMesh: THREE.InstancedMesh;
  private ringMesh: THREE.InstancedMesh;
  private shadow: THREE.InstancedMesh;
  private beam: THREE.InstancedMesh;
  private gazeMesh: THREE.InstancedMesh;
  private signs = new Map<number, THREE.Mesh>();
  private signTex: THREE.CanvasTexture | null = null;
  private onoCone: THREE.Mesh;
  private look = LOOKS.forest;
  private nightK = 0;
  private theme: Theme = 'forest';
  private phase = new Map<number, [number, number]>();
  x = 10;
  y = 10;
  dist = 21;
  shake = 0;
  time = 0;
  gfx = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    uniforms.uDet.value = detailTexture();
    this.post = new Post(this.renderer);
    if (matchMedia('(pointer: coarse)').matches) this.auto = 1;
    const quad = new THREE.IcosahedronGeometry(0.55, 0);
    this.bitMesh = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial(), 700);
    const rg = new THREE.RingGeometry(0.92, 1, 48);
    rg.rotateX(-Math.PI / 2);
    this.ringMesh = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 260);
    const sg = new THREE.CircleGeometry(1, 18);
    sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }), 400);
    const bg = new THREE.CylinderGeometry(0.25, 0.5, 14, 18, 1, true);
    bg.translate(0, 7, 0);
    this.beam = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 40);
    for (const m of [this.bitMesh, this.ringMesh, this.beam]) {
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3);
      m.frustumCulled = false;
    }
    this.shadow.frustumCulled = false;
    const fg = new THREE.CircleGeometry(GAZE.r, 12, -Math.PI / 2 - GAZE.half, GAZE.half * 2);
    fg.rotateX(-Math.PI / 2);
    this.gazeMesh = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: 0x8a5a10, transparent: true, opacity: 0.55, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), 12);
    this.gazeMesh.frustumCulled = false;
    const cg = new THREE.CylinderGeometry(0.4, 3.5, 22, 36, 1, true);
    cg.translate(0, 11, 0);
    this.onoCone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0x6a5a10, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.onoCone.visible = false;
    this.fx.add(this.shadow, this.bitMesh, this.ringMesh, this.beam, this.gazeMesh, this.onoCone);
    this.fx.renderOrder = 4;
    this.all.add(this.scene, this.turf, this.ground3, this.wet, this.fx);
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const retro = this.gfx === 4;
    this.tier = retro ? { ...TIERS[1], samples: 0, grass: 0 } : TIERS[this.gfx ? this.gfx - 1 : this.auto];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = retro ? 1 / Math.max(1, Math.round((h / 380) * 1.2)) : Math.min(dpr, Math.sqrt(this.tier.pixels / (w * h))) * this.scale;
    const rw = Math.max(2, Math.ceil(w * k));
    const rh = Math.max(2, Math.ceil(h * k));
    this.canvas.style.imageRendering = retro ? 'pixelated' : 'auto';
    this.renderer.setSize(rw, rh, false);
    this.post.resize(rw, rh, this.tier);
    uniforms.uSnap.value.set(retro ? rw / 2 : 0, retro ? rh / 2 : 0);
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = this.tier.shadow ? 0.16 : 0.32;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  picture(gfx: number): void {
    const grass = this.tier.grass;
    this.gfx = gfx;
    this.scale = 1;
    this.resize();
    if (this.world && this.tier.grass !== grass) this.sow(this.world);
  }

  private pace(dt: number): void {
    if (this.gfx || document.hidden || dt > 0.25) return;
    this.slow += (dt - this.slow) * 0.04;
    this.calmFor += dt;
    if (this.calmFor < 1.5) this.slow = 0.016;
    if (this.calmFor < 4) return;
    if (this.slow > 0.0225) {
      if (this.scale > 0.62) this.scale *= 0.84;
      else if (this.auto > 0) {
        this.auto--;
        this.scale = 1;
      } else return;
      this.calmFor = 0;
      const grass = this.tier.grass;
      this.resize();
      if (this.world && this.tier.grass !== grass) this.sow(this.world);
    }
  }

  private sow(w: World): void {
    if (this.terrain) {
      this.ground3.remove(this.terrain.land);
      this.scene.remove(this.terrain.props);
      this.turf.remove(this.terrain.turf);
      this.wet.remove(this.terrain.wet);
      this.terrain.dispose();
    }
    this.terrain = new Terrain(w.grid, this.theme, this.look, this.tier.grass);
    this.ground3.add(this.terrain.land);
    this.scene.add(this.terrain.props);
    this.turf.add(this.terrain.turf);
    this.wet.add(this.terrain.wet);
  }

  load(w: World, theme: Theme): void {
    this.world = w;
    this.theme = theme;
    this.look = LOOKS[theme];
    this.calmFor = 0;
    for (const b of this.buckets.values()) b.dispose();
    this.buckets.clear();
    for (const s of this.signs.values()) this.fx.remove(s);
    this.signs.clear();
    this.bits = [];
    this.rings = [];
    this.ghosts = [];
    this.falls = [];
    this.stumps = [];
    this.phase.clear();
    const { grid } = w;
    uniforms.uMap.value.set(grid.w, grid.h);
    uniforms.uDark.value.set(this.look.dark);
    this.renderer.setClearColor(this.look.dark, 1);
    this.fowData = new Uint8Array(grid.w * grid.h * 4);
    this.fowTex?.dispose();
    this.fowTex = new THREE.DataTexture(this.fowData, grid.w, grid.h);
    this.fowTex.magFilter = THREE.LinearFilter;
    this.fowTex.minFilter = THREE.LinearFilter;
    uniforms.uFow.value = this.fowTex;
    uniforms.uFowOn.value = w.useFog ? 1 : 0;
    this.fowV = -1;
    this.sow(w);
    this.nightK = w.night ? 1 : 0;
    this.aim(this.dir);
    this.camH = this.height(this.x, this.y);
    this.slow = this.calmFor = 0;
  }

  height(x: number, y: number): number {
    return this.terrain?.height(x, y) ?? 0;
  }

  private aim(out: THREE.Vector3): number {
    const w = this.world!;
    const inside = this.theme === 'cave' || this.theme === 'office';
    if (inside || !w.rules.cycle) {
      if (w.night && !inside) out.set(-0.5, 0.95, 0.42);
      else out.set(0.62, 0.86, 0.46);
      out.normalize();
      return 0;
    }
    const p = Math.min(1, w.dayT / (w.night ? w.rules.nightLen : w.rules.dayLen));
    const c = Math.cos(Math.PI * p);
    out.set(-c, (w.night ? 0.75 : 0.42) + 0.6 * Math.sin(Math.PI * p), 0.46).normalize();
    return Math.abs(c) ** 3;
  }

  private sky(dt: number): void {
    const w = this.world!;
    this.nightK += ((w.night ? 1 : 0) - this.nightK) * Math.min(1, dt * 0.8);
    const k = this.nightK;
    const L = this.look;
    const low = this.aim(tmpV) * (1 - k);
    this.dir.lerp(tmpV, Math.min(1, dt * 1.2)).normalize();
    const turn = 0.45 + 0.55 * Math.min(1, Math.abs(k * 2 - 1) * 1.3);
    const s = 1.22 * turn;
    const mix = (a: number, dusk: number, moon: number): number => (a + (dusk - a) * low * 0.62) * (1 - k) + moon * k;
    uniforms.uSun.value.setRGB(mix(L.sun[0], 1.0, 0.34) * s, mix(L.sun[1], 0.62, 0.42) * s, mix(L.sun[2], 0.4, 0.66) * s);
    const a = (v: number, m: number, n: number): number => v * m * (1 - k * n);
    uniforms.uSky.value.setRGB(a(L.amb[0], 0.84 + low * 0.06, 0.5), a(L.amb[1], 0.84 - low * 0.05, 0.4), a(L.amb[2], 0.88, 0.1));
    uniforms.uGnd.value.setRGB(a(L.amb[0], 0.62, 0.5), a(L.amb[1], 0.56, 0.42), a(L.amb[2], 0.54, 0.2));
    uniforms.uSunDir.value.copy(this.dir);
    uniforms.uNight.value = this.theme === 'cave' ? Math.max(0.7, k) : k;
  }

  private cover(): void {
    const r = this.dist * 0.98 + 2;
    const c = this.sunCam;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.position.copy(this.dir).multiplyScalar(45);
    c.lookAt(0, 0, 0);
    c.updateMatrixWorld();
    const px = (2 * r) / this.tier.shadow;
    tmpV.set(this.x, this.camH, this.y - this.dist * 0.16).applyMatrix4(c.matrixWorldInverse);
    tmpP.set(Math.round(tmpV.x / px) * px, Math.round(tmpV.y / px) * px, tmpV.z + 45).applyMatrix4(c.matrixWorld);
    c.position.copy(tmpP);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    uniforms.uShadowM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }

  private shine(x: number, h: number, y: number, r: number, c: number, k: number): void {
    const d = Math.hypot(x - this.x, y - this.y + 2);
    if (k > 0.02 && d < this.dist * 1.1 + r) this.lamps.push({ d, x, h, y, r, c, k });
  }

  private light(e: Entity, x: number, h: number, y: number): void {
    const n = uniforms.uNight.value;
    const id = e.def.id;
    const flick = 0.9 + 0.1 * Math.sin(this.time * 11 + e.id) * Math.sin(this.time * 7.3 + e.id * 2);
    if (id === 'koster' || id === 'fonar') this.shine(x, h + 1.3, y, 7.5, 0xff9a4a, (0.35 + n * 1.05) * flick);
    else if (id === 'lampa') this.shine(x, h + 1.4, y, 7, 0xffd27a, 0.35 + n * 0.95);
    else if (id === 'svetlyak' || id === 'firefly') this.shine(x, h + 0.8, y, 3.6, 0xffe27a, 0.2 + n * 0.7);
    else if (id === 'altar' || id === 'porog' || id === 'krug') this.shine(x, h + 1.8, y, 5, id === 'altar' ? 0x7fe6dc : 0xc77dff, n * 0.8);
    else if (e.isBuilding && e.owner !== CALM && e.built >= 1) this.shine(x, h + 1.1, y + (e.def.size ?? 2) * 0.62, 3.4 + (e.def.size ?? 2) * 0.9, 0xffc06a, n * 0.75);
    else if (e.def.hero && e.owner === this.world!.me) this.shine(x, h + 1.9, y + 0.5, 5.2, 0xffdca0, n * 0.34);
  }

  private burn(): void {
    const l = this.lamps.sort((a, b) => a.d - b.d);
    const n = Math.min(LAMPS, l.length);
    for (let i = 0; i < n; i++) {
      const q = l[i];
      uniforms.uLamp.value[i].set(q.x, q.h, q.y, q.r);
      uniforms.uLampC.value[i].set(((q.c >> 16) & 255) / 255, ((q.c >> 8) & 255) / 255, (q.c & 255) / 255).multiplyScalar(q.k);
    }
    uniforms.uLampN.value = n;
    this.lamps.length = 0;
  }

  private motes(dt: number): void {
    if (this.tier.grass === 0 && this.gfx !== 4) return;
    const n = uniforms.uNight.value;
    const w = this.world!;
    if (this.bits.length > 260 || Math.random() > dt * 14) return;
    const x = this.x + (Math.random() - 0.5) * this.dist * 1.5;
    const y = this.y + (Math.random() - 0.6) * this.dist * 1.1;
    if (w.useFog && w.fog.get(x, y) !== 2) return;
    const life = 3 + Math.random() * 3;
    const night = n > 0.5;
    this.bits.push({ x, y, z: 0.4 + Math.random() * 1.6, vx: (Math.random() - 0.3) * 0.5, vy: (Math.random() - 0.5) * 0.4, vz: 0.05, life, max: life, size: night ? 0.075 : 0.045, color: night ? (this.theme === 'cave' ? 0x9a8bff : 0xe6ff8a) : 0xfff4d8, g: 0, hot: night ? 1.9 : 0.9 });
  }

  private timber(dt: number): void {
    const w = this.world!;
    for (const f of this.terrain!.fell(w.felled, (x, y) => !w.useFog || w.fog.get(x, y) === 2)) {
      if (this.time > 1) this.falls.push({ f, t: 0 });
      this.stumps.push(f);
    }
    for (const s of this.stumps) {
      if (!this.near(s.x, s.y)) continue;
      tmpM.compose(tmpP.set(s.x, this.height(s.x, s.y), s.y), tmpQ.setFromEuler(tmpE.set(0, s.r, 0)), tmpS.set(s.s, s.s, s.s));
      this.bucket('stump').add(tmpM, 0, -1, 0, 0, 0xffffff, 0);
    }
    for (const q of this.falls) {
      q.t += dt;
      const { f } = q;
      const a = Math.min(1.5, (q.t * 1.15) ** 3 * 1.5);
      const sink = Math.max(0, q.t - 1.6) * 1.2;
      tmpM.compose(tmpP.set(f.x, this.height(f.x, f.y) - sink, f.y), tmpQ.setFromEuler(tmpE.set(Math.cos(f.r) * a, 0, Math.sin(f.r) * a)), tmpS.set(f.s, f.s, f.s));
      this.bucket(f.id).add(tmpM, 0, -1, 0, 0, 0xffffff, 0);
      if (q.t - dt < 0.95 && q.t >= 0.95) {
        this.puff(f.x - Math.sin(f.r) * 1.2, f.y + Math.cos(f.r) * 1.2, 0.3, 0xb9a88a, 12, 2, 0.14, 0.7);
        this.puff(f.x - Math.sin(f.r) * 1.2, f.y + Math.cos(f.r) * 1.2, 0.5, 0x6fa08a, 8, 1.8, 0.1, 1);
      }
    }
    this.falls = this.falls.filter((q) => q.t < 2.8);
  }

  private near(x: number, y: number): boolean {
    ball.center.set(x, this.camH + 1, y);
    return this.frustum.intersectsSphere(ball);
  }

  private bucket(id: string): Bucket {
    let b = this.buckets.get(id);
    if (!b) {
      b = new Bucket(id, this.scene);
      this.buckets.set(id, b);
    }
    return b;
  }

  puff(x: number, y: number, h: number, color: number, n: number, sp = 1.6, size = 0.14, life = 0.6): void {
    for (let i = 0; i < n && this.bits.length < 600; i++) {
      const a = Math.random() * 6.28;
      const v = sp * (0.3 + Math.random() * 0.7);
      this.bits.push({ x, y, z: h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 1 + Math.random() * sp, life, max: life, size: size * (0.6 + Math.random() * 0.8), color, g: 4 });
    }
  }

  ring(x: number, y: number, r0: number, r1: number, color: number, life = 0.6): void {
    this.rings.push({ x, y, r0, r1, life, max: life, color });
  }

  on(e: Ev): void {
    const w = this.world!;
    const seen = (x: number, y: number) => !w.useFog || w.fog.get(x, y) === 2;
    switch (e.t) {
      case 'hit':
        if (seen(e.x, e.y)) this.puff(e.x, e.y, 0.7, 0xffd9a0, 3, 1.4, 0.1, 0.3);
        return;
      case 'taken':
        if (seen(e.x, e.y)) this.ghosts.push({ id: e.def, x: e.x, y: e.y, face: e.face, t: 0, color: w.players[e.owner].color, fall: false });
        return;
      case 'fall':
        if (!seen(e.x, e.y)) return;
        this.puff(e.x, e.y, 0.5, 0x9a8a78, def(e.def).size ? 26 : 8, 3, 0.26, 0.9);
        if ((def(e.def).size ?? 0) > 2) this.shake = 0.35;
        return;
      case 'kok':
        if (seen(e.x, e.y)) {
          this.puff(e.x, e.y, 1, 0xfff0c4, 12, 2.2, 0.12, 0.6);
          this.ring(e.x, e.y, 0.2, 1.4, 0xffe27a, 0.4);
        }
        return;
      case 'myak':
        if (seen(e.x, e.y)) this.puff(e.x, e.y, 1.2, 0xe0b070, 8, 1.2, 0.14, 0.8);
        return;
      case 'calm':
        if (seen(e.x, e.y)) this.puff(e.x, e.y, 1, 0x8fe08a, 10, 1.2, 0.13, 0.9);
        return;
      case 'wake':
        if (seen(e.x, e.y)) this.puff(e.x, e.y, 1, 0xff6a5a, 10, 2, 0.13, 0.6);
        return;
      case 'hire':
        this.ring(e.x, e.y, 0.3, 1.8, 0x7fe06a, 0.7);
        return;
      case 'croak':
        if (seen(e.x, e.y)) this.ring(e.x, e.y, 0.5, e.r, 0x9ac23a, 0.8);
        return;
      case 'scared':
        this.puff(e.x, e.y, 1.4, 0xbfe6ff, 5, 1.2, 0.1, 0.6);
        return;
      case 'cast':
        if (seen(e.x, e.y)) this.ring(e.x, e.y, 0.4, Math.max(1.4, e.r), parseInt(ABILITIES[e.ab]?.icon.split('#')[1] ?? 'c9a0ff', 16), 0.6);
        return;
      case 'zone':
        this.puff(e.x, e.y, 0.5, FX[e.fx] ?? 0xffffff, 24, e.r, 0.16, 1.4);
        return;
      case 'place':
      case 'built': {
        const b = w.get(e.id);
        if (b) this.puff(b.x, b.y, 0.3, 0xcbb48c, 14, 2.4, 0.2, 0.7);
        return;
      }
      case 'level': {
        const h = w.get(e.id);
        if (h && h.owner === w.me) {
          this.ring(h.x, h.y, 0.3, 2.4, 0xffe27a, 0.9);
          this.puff(h.x, h.y, 1, 0xffe27a, 18, 2, 0.12, 1);
        }
        return;
      }
      case 'chop':
        if (seen(e.x, e.y)) this.puff(e.x, e.y, 0.7, 0xd9b27c, 2, 1.4, 0.09, 0.45);
        return;
      case 'spill':
        if (seen(e.x, e.y)) this.puff(e.x, e.y, 0.6, 0xf2ead6, 12, 2, 0.13, 0.7);
        return;
      case 'pick':
        this.puff(e.x, e.y, 0.8, e.what === 'spoon' ? 0xe0e4ea : 0xffe27a, 16, 2, 0.12, 0.8);
        return;
      case 'pet':
        this.puff(e.x, e.y, 0.8, 0xff9ab5, 26, 2.4, 0.16, 1.2);
        this.ring(e.x, e.y, 0.5, 9, 0xff9ab5, 0.9);
        return;
      case 'tube':
        this.puff(e.x, e.y, 0.5, 0x7a6a5a, 10, 1.6, 0.16, 0.5);
        return;
      case 'ping':
        this.ring(e.x, e.y, 4, 0.5, 0xffe27a, 1.6);
        this.ring(e.x, e.y, 6, 0.5, 0xffe27a, 2.2);
    }
  }

  private colorOf(e: Entity): number {
    if (e.owner === CALM) return e.def.side === 'wild' ? 0xc9b98a : FACTIONS[e.def.side].color;
    return this.world!.players[e.owner].color;
  }

  clampCam(): void {
    const g = this.world!.grid;
    this.x = Math.max(4, Math.min(g.w - 4, this.x));
    this.y = Math.max(3, Math.min(g.h - 1, this.y));
    this.dist = Math.max(13, Math.min(32, this.dist));
  }

  render(dt: number, alpha: number, sel: Set<number>, place: Placement | null, hover: number): void {
    const w = this.world;
    if (!w) return;
    this.time += dt;
    uniforms.uTime.value = this.time;
    this.renderer.info.reset();
    this.pace(dt);
    this.sky(dt);
    if (w.ono) {
      uniforms.uOno.value.set(w.ono.x, w.ono.y, 1);
      this.onoCone.visible = true;
      this.onoCone.position.set(w.ono.x, this.height(w.ono.x, w.ono.y), w.ono.y);
    } else {
      uniforms.uOno.value.z = 0;
      this.onoCone.visible = false;
    }

    if (w.useFog) {
      const s = w.fog.state;
      const d = this.fowData;
      const rate = Math.min(1, dt * 6);
      for (let i = 0; i < s.length; i++) {
        const goal = s[i] === 2 ? 255 : s[i] === 1 ? 127 : 0;
        const j = i * 4;
        const diff = goal - d[j];
        if (diff) d[j] = Math.abs(diff) < 6 ? goal : d[j] + diff * rate;
      }
      this.fowTex!.needsUpdate = true;
    }

    this.clampCam();
    const pitch = 0.98;
    const sh = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.shake = Math.max(0, this.shake - dt);
    this.camH += (Math.round(this.height(this.x, this.y - 1) / STEP) * STEP * 0.85 - this.camH) * Math.min(1, dt * 2.5);
    this.camera.position.set(this.x + sh, this.camH + Math.sin(pitch) * this.dist, this.y + Math.cos(pitch) * this.dist + sh);
    this.camera.lookAt(this.x + sh, this.camH, this.y);
    this.camera.updateMatrixWorld();
    uniforms.uCam.value.copy(this.camera.position);
    this.frustum.setFromProjectionMatrix(tmpF.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    this.motes(dt);
    this.timber(dt);

    let ns = 0;
    let ng = 0;
    let nr = 0;
    const ringAt = (x: number, y: number, r: number, c: number, fade = 1) => {
      if (nr >= 260) return;
      tmpM.compose(tmpP.set(x, Math.max(-0.05, this.height(x, y)) + 0.09 + Math.min(0.2, r * 0.04), y), tmpQ.identity(), tmpS.set(r, 1, r));
      this.ringMesh.setMatrixAt(nr, tmpM);
      this.ringMesh.instanceColor!.setXYZ(nr, (((c >> 16) & 255) / 255) * fade, (((c >> 8) & 255) / 255) * fade, ((c & 255) / 255) * fade);
      nr++;
    };
    const live = new Set<number>();
    for (const e of w.list) {
      if (e.dead) continue;
      const node = e.def.kind === 'node' || e.def.kind === 'thing' || (e.isBuilding && e.owner === CALM);
      if (node ? w.useFog && w.fog.get(e.x, e.y) === 0 : !w.sees(w.me, e)) {
        if (!(e.isBuilding && w.useFog && w.fog.get(e.x, e.y) === 1)) continue;
        if (!node && w.fog.get(e.x, e.y) !== 1) continue;
      }
      live.add(e.id);
      const x = e.px + (e.x - e.px) * alpha;
      const y = e.py + (e.y - e.py) * alpha;
      let [ph, face] = this.phase.get(e.id) ?? [e.id * 1.7, e.face];
      if (e.moving) ph += dt * (e.def.speed ?? 2) * 3.2;
      let df = e.face - face;
      while (df > Math.PI) df -= Math.PI * 2;
      while (df < -Math.PI) df += Math.PI * 2;
      face += df * Math.min(1, dt * 12);
      this.phase.set(e.id, [ph, face]);
      if (!this.near(x, y)) continue;
      let h = this.height(x, y);
      this.light(e, x, h, y);
      if (e.def.fly) h += 0.7;
      if (e.has('swim')) h = -0.25;
      let tilt = 0;
      let roll = 0;
      if (e.kok === 1) tilt = -1.35;
      if (e.buff('sleep')) roll = 0.35;
      if (e.buff('hands')) tilt = Math.PI;
      const flash = Math.max(0, 1 - (w.tick + alpha - e.hitAt) / 4);
      const at = (w.tick + alpha - e.strikeAt) / 8;
      const hit = at >= 0 && at < 1 ? Math.sin(at * Math.PI) : 0;
      const invis = e.isUnit && w.concealed(e);
      const mode = e.ink ? 1 : invis || e.expire ? 2 : 0;
      let sy = 1;
      if (e.built < 1) sy = 0.15 + 0.85 * e.built;
      if (e.def.id === 'frog') sy = 1 + 0.4 * Math.max(0, 1 - Math.max(0, e.croakAt - w.tick - alpha) / 24);
      const sc = e.def.id === 'osmagr' ? 1.15 : e.def.hero ? 1.14 : 1;
      if (e.buff('hands')) h += 1.4;
      tmpQ.setFromEuler(tmpE.set(tilt, e.def.size ? 0 : face, roll, 'YXZ'));
      tmpM.compose(tmpP.set(x, h, y), tmpQ, tmpS.set(sc, sc * sy, sc));
      this.bucket(e.def.id).add(tmpM, ph, e.isUnit ? (e.moving ? 1 : 0) : -1, hit, flash, this.colorOf(e), mode);
      if (e.isUnit && ns < 400) {
        const r = e.def.radius * 1.1;
        tmpM.compose(tmpP.set(x, this.height(x, y) + 0.04, y), tmpQ.identity(), tmpS.set(r, 1, r));
        this.shadow.setMatrixAt(ns++, tmpM);
      }
      if (sel.has(e.id)) ringAt(x, y, e.def.size ? e.def.radius * 1.25 : e.def.radius + 0.16, e.owner === w.me ? 0x57e06a : w.hostile(w.me, e.owner) ? 0xff5b4a : 0xe8c84a);
      else if (hover === e.id) ringAt(x, y, e.def.size ? e.def.radius * 1.25 : e.def.radius + 0.16, w.hostile(w.me, e.owner) ? 0xa03a30 : 0x8a8a6a, 0.6);
      if (e.def.hero && e.owner === w.me && e.isUnit) ringAt(x, y, e.def.radius + 0.3, 0xb89a3a, 0.35);
      if (e.has('gazer') && !e.buff('sleep') && ng < 12) {
        tmpM.compose(tmpP.set(x, this.height(x, y) + 0.12, y), tmpQ.setFromEuler(tmpE.set(0, face, 0)), tmpS.set(1, 1, 1));
        this.gazeMesh.setMatrixAt(ng++, tmpM);
      }
      if (e.buff('music')) ringAt(x, y, 8 + Math.sin(this.time * 4) * 0.2, 0x8fd8d0, 0.5);
      if (e.kok === 1 && Math.random() < 0.2) this.puff(x, y, 1.1, 0xffe27a, 1, 0.8, 0.09, 0.5);
      if (e.thanks) ringAt(x, y, 0.9 + Math.sin(this.time * 8) * 0.15, 0xffd166);
      if (e.desk && !e.moving && e.orders[0]?.t === 'paper') {
        tmpM.compose(tmpP.set(x, h, y + 0.58), tmpQ.identity(), tmpS.set(1, 1, 1));
        this.bucket('stol').add(tmpM, e.id, -1, 0, 0, this.colorOf(e), 0);
        if (Math.random() < 0.03) this.bits.push({ x: x + (Math.random() - 0.5) * 0.6, y: y + 0.5, z: h + 0.8, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 0.8, vz: 1.6, life: 1.2, max: 1.2, size: 0.13, color: 0xfff8e8, g: 2 });
      }
      if (e.kukish && Math.random() < 0.05) this.puff(x, y, 1.6, 0xa8743c, 1, 0.5, 0.11, 0.6);
      if (e.def.id === 'kontorka' && e.built >= 1) this.sign(e, h);
    }
    for (const [id, m] of this.signs)
      if (!live.has(id)) {
        this.fx.remove(m);
        this.signs.delete(id);
      }
    if (place) {
      const d = def(place.id);
      const half = d.size! % 2 ? 0.5 : 0;
      const px = Math.round(place.x - half) + half;
      const py = Math.round(place.y - half) + half;
      tmpM.compose(tmpP.set(px, this.height(px, py), py), tmpQ.identity(), tmpS.set(1, 1, 1));
      this.bucket(place.id).add(tmpM, 0, -1, 0, 0, place.ok ? 0x57e06a : 0xff5b4a, place.ok ? 3 : 4);
      ringAt(px, py, d.size! * 0.7, place.ok ? 0x57e06a : 0xff5b4a);
    }
    let nb = 0;
    for (const g of this.ghosts) {
      g.t += dt;
      const p = g.t / 1.7;
      const h = this.height(g.x, g.y) + p * p * 9;
      tmpM.compose(tmpP.set(g.x, h, g.y), tmpQ.setFromEuler(tmpE.set(0, g.face + g.t * 5, 0)), tmpS.set(1, 1, 1));
      this.bucket(g.id).add(tmpM, 0, 0, 0, 0.2, g.color, 2);
      if (nb < 40) {
        const f = Math.max(0, 1 - p) * 0.3;
        tmpM.compose(tmpP.set(g.x, this.height(g.x, g.y), g.y), tmpQ.identity(), tmpS.set(1, 1, 1));
        this.beam.setMatrixAt(nb, tmpM);
        this.beam.instanceColor!.setXYZ(nb, f, f * 0.85, f * 0.3);
        nb++;
      }
    }
    this.ghosts = this.ghosts.filter((g) => g.t < 1.7);
    this.beam.count = nb;
    this.beam.instanceMatrix.needsUpdate = true;
    this.beam.instanceColor!.needsUpdate = true;

    for (const r of this.rings) {
      r.life -= dt;
      const p = 1 - r.life / r.max;
      ringAt(r.x, r.y, r.r0 + (r.r1 - r.r0) * p, r.color, 1 - p * 0.8);
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const z of w.zones) {
      const c = FX[z.fx] ?? 0xffffff;
      ringAt(z.x, z.y, z.r, c, 0.5);
      if (Math.random() < 0.6) {
        const a = Math.random() * 6.28;
        const q = Math.sqrt(Math.random()) * z.r;
        this.bits.push({ x: z.x + Math.cos(a) * q, y: z.y + Math.sin(a) * q, z: 0.2, vx: 0, vy: 0, vz: 0.9, life: 1, max: 1, size: 0.14, color: c, g: 0 });
      }
    }
    this.ringMesh.count = nr;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    this.ringMesh.instanceColor!.needsUpdate = true;
    this.shadow.count = ns;
    this.gazeMesh.count = ng;
    this.gazeMesh.instanceMatrix.needsUpdate = true;
    this.shadow.instanceMatrix.needsUpdate = true;

    let n = 0;
    const dot = (x: number, h: number, y: number, size: number, c: number, spin: number, hot = 1) => {
      if (n >= 700) return;
      tmpM.compose(tmpP.set(x, h, y), tmpQ.setFromEuler(tmpE.set(spin, spin * 1.3, 0)), tmpS.set(size, size, size));
      this.bitMesh.setMatrixAt(n, tmpM);
      this.bitMesh.instanceColor!.setXYZ(n, (((c >> 16) & 255) / 255) * hot, (((c >> 8) & 255) / 255) * hot, ((c & 255) / 255) * hot);
      n++;
    };
    for (const s of w.shots) {
      const x = s.px + (s.x - s.px) * alpha;
      const y = s.py + (s.y - s.py) * alpha;
      const [c, size] = SHOTS[s.kind] ?? [0xffffff, 0.18];
      if (!w.useFog || w.fog.get(x, y) === 2) dot(x, this.height(x, y) + 0.8, y, size, c, this.time * 9, 1.35);
    }
    for (const b of this.bits) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0.05, b.z + b.vz * dt);
      b.vz -= b.g * dt;
      dot(b.x, b.z + this.height(b.x, b.y), b.y, b.size * (b.hot ? Math.sin((b.life / b.max) * Math.PI) : Math.max(0.2, b.life / b.max)), b.color, b.life * 6, b.hot);
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    this.bitMesh.count = n;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    this.bitMesh.instanceColor!.needsUpdate = true;

    for (const b of this.buckets.values()) b.flush();
    if (this.phase.size > live.size + 100) for (const id of this.phase.keys()) if (!live.has(id)) this.phase.delete(id);
    this.burn();
    this.draw();
  }

  private draw(): void {
    const { renderer, post, camera } = this;
    if (post.shadow) {
      this.cover();
      renderer.setRenderTarget(post.shadow);
      renderer.clear();
      this.ground3.overrideMaterial = deepLand;
      renderer.render(this.ground3, this.sunCam);
      this.ground3.overrideMaterial = null;
      this.scene.overrideMaterial = deepUnit;
      renderer.render(this.scene, this.sunCam);
      this.scene.overrideMaterial = null;
    }
    renderer.setRenderTarget(post.main);
    renderer.clear();
    renderer.render(this.all, camera);
    post.finish(camera, this.look.dense * (1 + this.nightK * 0.35), this.camH + 6.5, this.gfx === 4);
  }

  private sign(e: Entity, h: number): void {
    let m = this.signs.get(e.id);
    if (!m) {
      if (!this.signTex) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 64;
        const g = c.getContext('2d')!;
        g.fillStyle = '#2b1a12';
        g.fillRect(0, 0, 256, 64);
        g.strokeStyle = '#e0a060';
        g.lineWidth = 6;
        g.strokeRect(5, 5, 246, 54);
        g.fillStyle = '#ffe9a8';
        g.font = 'bold 40px Tahoma, Verdana, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('КОНТОРКА', 128, 34, 232);
        this.signTex = new THREE.CanvasTexture(c);
        this.signTex.magFilter = THREE.NearestFilter;
        this.signTex.minFilter = THREE.LinearFilter;
      }
      m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.95), new THREE.MeshBasicMaterial({ map: this.signTex }));
      m.rotation.x = -0.5;
      this.signs.set(e.id, m);
      this.fx.add(m);
    }
    m.position.set(e.x, h + 2.05, e.y + 1.72);
  }

  project(x: number, h: number, y: number): [number, number, boolean] {
    tmpV.set(x, h, y).project(this.camera);
    return [((tmpV.x + 1) / 2) * window.innerWidth, ((1 - tmpV.y) / 2) * window.innerHeight, tmpV.z < 1];
  }

  private ray(mx: number, my: number): THREE.Ray {
    const r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2((mx / window.innerWidth) * 2 - 1, 1 - (my / window.innerHeight) * 2), this.camera);
    return r.ray;
  }

  ground(mx: number, my: number): [number, number] {
    const r = this.ray(mx, my);
    const { origin: o, direction: d } = r;
    let t = Math.max(0, (o.y - 5) / -d.y);
    const end = (o.y + 1.5) / -d.y;
    let last = t;
    while (t < end && o.y + d.y * t > this.height(o.x + d.x * t, o.z + d.z * t)) {
      last = t;
      t += 0.3;
    }
    for (let i = 0; i < 7; i++) {
      const m = (last + t) / 2;
      if (o.y + d.y * m > this.height(o.x + d.x * m, o.z + d.z * m)) last = m;
      else t = m;
    }
    return [o.x + d.x * t, o.z + d.z * t];
  }

  pick(mx: number, my: number): Entity | null {
    const w = this.world!;
    const r = this.ray(mx, my);
    const box = new THREE.Box3();
    let best: Entity | null = null;
    let bd = Infinity;
    for (const e of w.list) {
      if (e.dead) continue;
      const still = e.def.kind === 'node' || (e.isBuilding && e.owner === CALM);
      if (still ? w.useFog && w.fog.get(e.x, e.y) === 0 : !w.sees(w.me, e)) continue;
      const k = e.def.size ? e.def.size / 2 : e.def.radius + 0.12;
      const h = this.height(e.x, e.y) + (e.def.fly ? 0.7 : 0);
      box.min.set(e.x - k, h - 0.1, e.y - k);
      box.max.set(e.x + k, h + e.def.height * (e.def.hero ? 1.14 : 1), e.y + k);
      const hitP = r.intersectBox(box, tmpV);
      if (!hitP) continue;
      const d = hitP.distanceTo(r.origin) - (e.isUnit ? 1.5 : 0) - (e.owner === w.me ? 0.2 : 0);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  portraits(ids: string[], size = 144): Record<string, string> {
    const out: Record<string, string> = {};
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    const px = new Uint8Array(size * size * 4);
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const ctx = cv.getContext('2d')!;
    const keep = { on: uniforms.uFowOn.value, snap: uniforms.uSnap.value.clone(), ono: uniforms.uOno.value.z, sh: uniforms.uShadowOn.value, map: uniforms.uShadow.value };
    uniforms.uShadowOn.value = 0;
    uniforms.uShadow.value = null;
    uniforms.uLampN.value = 0;
    uniforms.uNight.value = 0;
    uniforms.uSunDir.value.set(0.5, 0.75, 0.7).normalize();
    uniforms.uFowOn.value = 0;
    uniforms.uOno.value.z = 0;
    uniforms.uSnap.value.set(0, 0);
    uniforms.uSun.value.setRGB(0.78, 0.7, 0.56);
    uniforms.uSky.value.setRGB(0.56, 0.55, 0.68);
    uniforms.uGnd.value.setRGB(0.4, 0.35, 0.4);
    for (const id of ids) {
      const d = def(id in UNITS ? id : 'bobyl');
      const b = new Bucket(id, scene, 1);
      tmpM.identity();
      b.add(tmpM, 0, -1, 0, 0, FACTIONS[d.side].color, d.id === 'osmagr' ? 1 : 0);
      b.flush();
      const bb = geometry(id).boundingBox!;
      const c = bb.getCenter(new THREE.Vector3());
      const s = bb.getSize(new THREE.Vector3());
      const head = d.kind === 'unit' && id !== 'diktor' && !SQUAT.has(id) && s.y > 1.1;
      const fit = head ? Math.max(0.75, s.y * 0.58) : Math.max(s.x, s.y, s.z) * 1.02;
      const ty = head ? bb.max.y - fit * 0.5 : c.y;
      const dist = fit / 2 / Math.tan((15 * Math.PI) / 180) + s.z * 0.3;
      cam.position.set(c.x + dist * 0.36, ty + dist * (head ? 0.12 : 0.45), c.z + dist * 0.92);
      cam.lookAt(c.x, ty, c.z);
      uniforms.uCam.value.copy(cam.position);
      this.renderer.setRenderTarget(rt);
      this.renderer.setClearColor(FACTIONS[d.side].color === 0xc9b98a ? 0x3a3648 : 0x2a2840, 1);
      this.renderer.clear();
      this.renderer.render(scene, cam);
      this.renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      const im = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      ctx.putImageData(im, 0, 0);
      out[id] = cv.toDataURL();
      b.dispose();
    }
    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(this.look.dark, 1);
    rt.dispose();
    uniforms.uShadowOn.value = keep.sh;
    uniforms.uShadow.value = keep.map;
    uniforms.uFowOn.value = keep.on;
    uniforms.uOno.value.z = keep.ono;
    uniforms.uSnap.value.copy(keep.snap);
    return out;
  }
}
