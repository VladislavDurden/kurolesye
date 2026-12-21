import * as THREE from 'three';
import { FACTIONS } from '../data/factions';
import { UNITS, def } from '../data/units';
import type { Entity } from '../sim/entity';
import { T } from '../sim/grid';
import type { Theme } from '../sim/mission';
import { CALM, GAZE, HUMAN } from '../sim/types';
import type { Ev } from '../sim/types';
import type { World } from '../sim/world';
import { grainTexture, landMaterial, uniforms, unitMaterial } from './material';
import { geometry } from './models';

THREE.ColorManagement.enabled = false;

interface Look {
  ground: number[];
  dark: number;
  sun: [number, number, number];
  amb: [number, number, number];
  trees: string[];
  water: number;
}

const LOOKS: Record<Theme, Look> = {
  forest: { ground: [0x56825c, 0xa5835c, 0x2c5a6a, 0x35584a, 0x6a6470, 0x66ab98, 0x6b6340, 0x8d857a], dark: 0x1b1930, sun: [0.72, 0.62, 0.44], amb: [0.58, 0.58, 0.72], trees: ['tree1', 'tree1', 'tree2'], water: 0x2f7f96 },
  swamp: { ground: [0x687a44, 0x8a7448, 0x35503a, 0x46553a, 0x6a6470, 0x66ab98, 0x625c38, 0x837a66], dark: 0x161d1c, sun: [0.66, 0.66, 0.42], amb: [0.56, 0.62, 0.56], trees: ['tree3', 'tree3', 'tree2'], water: 0x4a6f48 },
  city: { ground: [0x8c8650, 0xa97e52, 0x3d5f66, 0x66703f, 0x77707c, 0x66ab98, 0x7d6a45, 0xb9875a], dark: 0x241a20, sun: [0.8, 0.62, 0.4], amb: [0.6, 0.55, 0.6], trees: ['cypress', 'cypress', 'tree1'], water: 0x3f7f86 },
  sky: { ground: [0xb07a98, 0xe0bd94, 0x2a2450, 0x9a6686, 0x8a7a90, 0x66ab98, 0xc98fa8, 0xd9c0c8], dark: 0x151230, sun: [0.45, 0.5, 0.75], amb: [0.5, 0.5, 0.78], trees: ['candy'], water: 0x1c1a40 },
  office: { ground: [0x56825c, 0xd2b07c, 0x2f4450, 0x35584a, 0x7f8a78, 0x9a7448, 0x5c4a42, 0x9a7448], dark: 0x15110f, sun: [0.72, 0.6, 0.44], amb: [0.66, 0.6, 0.58], trees: ['tree1', 'tree2'], water: 0x2f4450 },
  mist: { ground: [0x6f8478, 0xa79a86, 0x4a6a72, 0x5a6e66, 0x7b7c82, 0x7fb3a4, 0x74705c, 0x99958e], dark: 0x9fabb0, sun: [0.5, 0.52, 0.5], amb: [0.66, 0.7, 0.74], trees: ['tree1', 'tree3', 'tree2'], water: 0x5f8790 },
  desert: { ground: [0xd6ab62, 0xbd8d50, 0xb23a1c, 0xc79a52, 0x8d6a52, 0x7fb06a, 0xb98a55, 0xb9a284], dark: 0x2a1720, sun: [0.86, 0.66, 0.42], amb: [0.62, 0.52, 0.56], trees: ['kaktus', 'kaktus', 'kosti'], water: 0xff6a24 },
  bread: { ground: [0x8f9e55, 0xdcbb7c, 0x4f8a96, 0xa98d4c, 0x8a7a6a, 0x66ab98, 0x86683f, 0xc9ab7e], dark: 0x231a1c, sun: [0.84, 0.68, 0.44], amb: [0.6, 0.56, 0.6], trees: ['baget', 'baget', 'bulka'], water: 0x5fa6b0 },
  old: { ground: [0xc98f3a, 0xeac673, 0x5a2f6a, 0xa8702c, 0x9a5f2a, 0x7fd0b8, 0x9a6a3a, 0xdcae58], dark: 0x26122f, sun: [0.78, 0.6, 0.5], amb: [0.64, 0.54, 0.76], trees: ['soty', 'soty', 'candy'], water: 0x7a45a0 },
  terrace: { ground: [0x737a66, 0xa89c86, 0x3f5a62, 0x5e6658, 0x5d5a5c, 0x7fb3a4, 0x6a6350, 0xb3aa9c], dark: 0x7f898f, sun: [0.6, 0.58, 0.5], amb: [0.6, 0.62, 0.7], trees: ['glyba', 'glyba', 'tree3'], water: 0x4f7a86 },
  cave: { ground: [0x5f5266, 0x6b5a50, 0x1f4450, 0x3a3344, 0x383044, 0x6e2f42, 0x5c4a42, 0x766682], dark: 0x0e0a16, sun: [0.6, 0.5, 0.6], amb: [0.7, 0.64, 0.8], trees: ['shroom'], water: 0x1f6f80 },
};

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpV = new THREE.Vector3();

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
    const g = geometry(this.id).clone();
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
      old.geometry.dispose();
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
    this.mesh.geometry.dispose();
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
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.5, 160);
  private scene = new THREE.Scene();
  private world: World | null = null;
  private buckets = new Map<string, Bucket>();
  private land: THREE.Object3D[] = [];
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
  private water: THREE.Mesh | null = null;
  private onoCone: THREE.Mesh;
  private look = LOOKS.forest;
  private hgt = new Float32Array(0);
  private nightK = 0;
  private theme: Theme = 'forest';
  private phase = new Map<number, [number, number]>();
  x = 10;
  y = 10;
  dist = 21;
  shake = 0;
  time = 0;
  res = 2;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(1);
    uniforms.uGrain.value = grainTexture();
    const quad = new THREE.BoxGeometry(1, 1, 1);
    this.bitMesh = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial(), 700);
    const rg = new THREE.RingGeometry(0.9, 1, 28);
    rg.rotateX(-Math.PI / 2);
    this.ringMesh = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 260);
    const sg = new THREE.CircleGeometry(1, 10);
    sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }), 400);
    const bg = new THREE.CylinderGeometry(0.25, 0.5, 14, 8, 1, true);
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
    const cg = new THREE.CylinderGeometry(0.4, 3.5, 22, 14, 1, true);
    cg.translate(0, 11, 0);
    this.onoCone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0x6a5a10, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.onoCone.visible = false;
    this.scene.add(this.shadow, this.bitMesh, this.ringMesh, this.beam, this.gazeMesh, this.onoCone);
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const k = Math.max(1, Math.round((h / 380) * (this.res === 1 ? 0.5 : this.res === 3 ? 1.4 : 1)));
    const rw = Math.ceil(w / k);
    const rh = Math.ceil(h / k);
    this.renderer.setSize(rw, rh, false);
    uniforms.uSnap.value.set(rw / 2, rh / 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  load(w: World, theme: Theme): void {
    this.world = w;
    this.theme = theme;
    this.look = LOOKS[theme];
    for (const o of this.land) {
      this.scene.remove(o);
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    }
    this.land = [];
    for (const b of this.buckets.values()) b.dispose();
    this.buckets.clear();
    for (const s of this.signs.values()) this.scene.remove(s);
    this.signs.clear();
    this.bits = [];
    this.rings = [];
    this.ghosts = [];
    this.phase.clear();
    const { grid } = w;
    uniforms.uMap.value.set(grid.w, grid.h);
    uniforms.uDark.value.set(this.look.dark);
    this.scene.background = new THREE.Color(this.look.dark);
    this.fowData = new Uint8Array(grid.w * grid.h * 4);
    this.fowTex?.dispose();
    this.fowTex = new THREE.DataTexture(this.fowData, grid.w, grid.h);
    this.fowTex.magFilter = THREE.LinearFilter;
    this.fowTex.minFilter = THREE.LinearFilter;
    uniforms.uFow.value = this.fowTex;
    uniforms.uFowOn.value = w.useFog ? 1 : 0;
    this.fowV = -1;
    this.buildLand(w);
    this.buildProps(w);
    this.nightK = w.night ? 1 : 0;
  }

  private rnd(x: number, y: number, k = 0): number {
    const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  height(x: number, y: number): number {
    const w = this.world;
    if (!w) return 0;
    const W = w.grid.w + 1;
    const cx = Math.max(0, Math.min(w.grid.w - 0.01, x));
    const cy = Math.max(0, Math.min(w.grid.h - 0.01, y));
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const fx = cx - ix;
    const fy = cy - iy;
    const a = this.hgt[iy * W + ix];
    const b = this.hgt[iy * W + ix + 1];
    const c = this.hgt[(iy + 1) * W + ix];
    const d = this.hgt[(iy + 1) * W + ix + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }

  private buildLand(w: World): void {
    const { grid } = w;
    const W = grid.w + 1;
    const H = grid.h + 1;
    const pal = this.look.ground;
    const cellT = (x: number, y: number) => grid.terrain[Math.max(0, Math.min(grid.h - 1, y)) * grid.w + Math.max(0, Math.min(grid.w - 1, x))];
    this.hgt = new Float32Array(W * H);
    const pos = new Float32Array(W * H * 3);
    const col = new Float32Array(W * H * 3);
    const sky = this.theme === 'sky';
    const indoor = this.theme === 'cave' || this.theme === 'office';
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const ts = [cellT(x - 1, y - 1), cellT(x, y - 1), cellT(x - 1, y), cellT(x, y)];
        let h = (this.rnd(x, y) - 0.5) * 0.2 + Math.sin(x * 0.35) * 0.08 + Math.cos(y * 0.31) * 0.08;
        const wet = ts.filter((t) => t === T.water).length;
        const rocky = ts.filter((t) => t === T.rock).length;
        if (!wet) h = Math.max(h, -0.1);
        if (wet && !sky) h -= wet * 0.14;
        if ((indoor || this.theme === 'terrace') && rocky >= 3) h += rocky === 4 ? 1.5 + (this.theme === 'cave' ? this.rnd(x, y, 3) * 0.7 : 0.3) : 0.7;
        if (ts.some((t) => t === T.path || t === T.stone)) h *= 0.4;
        if (indoor && (!x || !y || x === W - 1 || y === H - 1)) h = -0.8;
        this.hgt[i] = h;
        pos.set([x, h, y], i * 3);
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (const t of ts) {
          if (sky && t === T.water) continue;
          const c = pal[t];
          r += (c >> 16) & 255;
          g += (c >> 8) & 255;
          b += c & 255;
          n++;
        }
        n = n || 1;
        const k = (0.86 + this.rnd(x, y, 1) * 0.26) / 255 / n;
        col.set([r * k, g * k, b * k], i * 3);
      }
    const idx: number[] = [];
    const side: number[] = [];
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const t = grid.terrain[y * grid.w + x];
        if (sky && t === T.water) continue;
        const a = y * W + x;
        idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
        if (sky) {
          const edges: [number, number, number, number, number, number][] = [[0, 1, x, y + 1, x + 1, y + 1], [1, 0, x + 1, y + 1, x + 1, y], [-1, 0, x, y, x, y + 1], [0, -1, x + 1, y, x, y]];
          for (const [dx, dy, ax, ay, bx, by] of edges) if (!grid.inside(x + dx, y + dy) || cellT(x + dx, y + dy) === T.water) side.push(ax, ay, bx, by);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    const flat = geo.toNonIndexed();
    flat.computeVertexNormals();
    if (this.theme === 'office') {
      const paint = flat.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < grid.w * grid.h; i++) {
        const t = grid.terrain[i];
        if (t === T.grass || t === T.tree) continue;
        const x = i % grid.w;
        const y = Math.floor(i / grid.w);
        const k = (t === T.rock ? 0.97 + this.rnd(x, y, 1) * 0.06 : (x + y) % 2 ? 1.06 : 0.9) / 255;
        for (let q = 0; q < 6; q++) paint.setXYZ(i * 6 + q, ((pal[t] >> 16) & 255) * k, ((pal[t] >> 8) & 255) * k, (pal[t] & 255) * k);
      }
    }
    const mesh = new THREE.Mesh(flat, landMaterial);
    this.scene.add(mesh);
    this.land.push(mesh);
    if (side.length) {
      const sp: number[] = [];
      const sc: number[] = [];
      for (let i = 0; i < side.length; i += 4) {
        const [ax, ay, bx, by] = side.slice(i, i + 4);
        const ha = this.hgt[ay * W + ax];
        const hb = this.hgt[by * W + bx];
        const d = 2.2 + this.rnd(ax, ay, 5) * 2.4;
        sp.push(ax, ha, ay, ax, -d, ay, bx, hb, by, bx, hb, by, ax, -d, ay, bx, -d, by);
        for (let q = 0; q < 6; q++) sc.push(0.45, 0.26, 0.36);
      }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
      sg.computeVertexNormals();
      const sm = new THREE.Mesh(sg, landMaterial);
      this.scene.add(sm);
      this.land.push(sm);
    }
    const pg = new THREE.PlaneGeometry(grid.w, grid.h, 1, 1);
    pg.rotateX(-Math.PI / 2);
    pg.translate(grid.w / 2, sky ? -5 : -0.22, grid.h / 2);
    const wc = new THREE.Color(this.look.water);
    pg.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => [wc.r, wc.g, wc.b]).flat(), 3));
    this.water = new THREE.Mesh(pg, landMaterial);
    this.scene.add(this.water);
    this.land.push(this.water);
  }

  private buildProps(w: World): void {
    const { grid } = w;
    const put = new Map<string, number[][]>();
    const add = (id: string, x: number, y: number, s: number, r: number) => {
      if (!put.has(id)) put.set(id, []);
      put.get(id)!.push([x, y, s, r]);
    };
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const t = grid.terrain[y * grid.w + x];
        const q = this.rnd(x, y, 7);
        const jx = x + 0.5 + (this.rnd(x, y, 8) - 0.5) * 0.6;
        const jy = y + 0.5 + (this.rnd(x, y, 9) - 0.5) * 0.6;
        const turn = this.rnd(x, y, 10) * 6.28;
        if (t === T.tree) {
          if (q < 0.78) add(this.look.trees[Math.floor(this.rnd(x, y, 11) * this.look.trees.length)], jx, jy, 0.75 + this.rnd(x, y, 12) * 0.6, turn);
        } else if (t === T.rock) {
          if (this.theme === 'office') continue;
          if (this.theme === 'cave') {
            const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid.inside(x + dx, y + dy) && grid.terrain[(y + dy) * grid.w + x + dx] !== T.rock);
            if (edge && q < 0.2) add('shroom', jx, jy, 0.8 + q * 2, turn);
          } else add('rock', jx, jy, 0.9 + q * 0.6, turn);
        } else if (t === T.dew) {
          const id = this.theme === 'cave' ? 'curtain' : this.theme === 'office' ? 'papers' : 'dew';
          add(id, x + 0.3 + q * 0.2, y + 0.3, 0.85 + q * 0.4, turn);
          add(id, x + 0.75, y + 0.65 + q * 0.2, 0.8 + q * 0.4, turn + 2);
        } else if (t === T.grass && q < 0.1 && this.theme !== 'cave' && this.theme !== 'office') add('tuft', jx, jy, 0.8 + q * 6, turn);
        else if (t === T.mud && q < 0.12) add(this.theme === 'swamp' || this.theme === 'forest' ? 'reed' : 'tuft', jx, jy, 0.9, turn);
      }
    for (const [id, list] of put) {
      const g = geometry(id).clone();
      const a = new Float32Array(list.length * 4);
      const tm = new Float32Array(list.length * 4);
      g.setAttribute('iAnim', new THREE.InstancedBufferAttribute(a, 4));
      g.setAttribute('iTeam', new THREE.InstancedBufferAttribute(tm, 4));
      const m = new THREE.InstancedMesh(g, unitMaterial, list.length);
      list.forEach(([x, y, s, r], i) => {
        tmpM.compose(tmpP.set(x, this.height(x, y) - 0.03, y), tmpQ.setFromEuler(tmpE.set(0, r, 0)), tmpS.set(s, s, s));
        m.setMatrixAt(i, tmpM);
      });
      m.frustumCulled = false;
      this.scene.add(m);
      this.land.push(m);
    }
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
        if (seen(e.x, e.y)) this.ring(e.x, e.y, 0.4, Math.max(1.4, e.r), 0xc9a0ff, 0.6);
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
    this.nightK += ((w.night ? 1 : 0) - this.nightK) * Math.min(1, dt * 0.8);
    const k = this.nightK;
    const L = this.look;
    uniforms.uSun.value.setRGB(L.sun[0] * (1 - k * 0.55), L.sun[1] * (1 - k * 0.5), L.sun[2] * (1 - k * 0.1));
    uniforms.uAmb.value.setRGB(L.amb[0] * (1 - k * 0.35), L.amb[1] * (1 - k * 0.28), L.amb[2] * (1 - k * 0.02));
    if (w.ono) {
      uniforms.uOno.value.set(w.ono.x, w.ono.y, 1);
      this.onoCone.visible = true;
      this.onoCone.position.set(w.ono.x, 0, w.ono.y);
    } else {
      uniforms.uOno.value.z = 0;
      this.onoCone.visible = false;
    }
    if (this.water && this.theme !== 'sky') this.water.position.y = Math.sin(this.time * 0.8) * 0.03;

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
    this.camera.position.set(this.x + sh, Math.sin(pitch) * this.dist, this.y + Math.cos(pitch) * this.dist + sh);
    this.camera.lookAt(this.x + sh, 0, this.y);
    this.camera.updateMatrixWorld();

    let ns = 0;
    let ng = 0;
    let nr = 0;
    const ringAt = (x: number, y: number, r: number, c: number, fade = 1) => {
      if (nr >= 260) return;
      tmpM.compose(tmpP.set(x, Math.max(-0.05, this.height(x, y)) + 0.07 + Math.min(0.2, r * 0.04), y), tmpQ.identity(), tmpS.set(r, 1, r));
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
      let h = this.height(x, y);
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
      this.bucket(e.def.id).add(tmpM, ph, e.moving ? 1 : 0, hit, flash, this.colorOf(e), mode);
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
        this.bucket('stol').add(tmpM, e.id, 0, 0, 0, this.colorOf(e), 0);
        if (Math.random() < 0.03) this.bits.push({ x: x + (Math.random() - 0.5) * 0.6, y: y + 0.5, z: h + 0.8, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 0.8, vz: 1.6, life: 1.2, max: 1.2, size: 0.13, color: 0xfff8e8, g: 2 });
      }
      if (e.kukish && Math.random() < 0.05) this.puff(x, y, 1.6, 0xa8743c, 1, 0.5, 0.11, 0.6);
      if (e.def.id === 'kontorka' && e.built >= 1) this.sign(e, h);
    }
    for (const [id, m] of this.signs)
      if (!live.has(id)) {
        this.scene.remove(m);
        this.signs.delete(id);
      }
    if (place) {
      const d = def(place.id);
      const half = d.size! % 2 ? 0.5 : 0;
      const px = Math.round(place.x - half) + half;
      const py = Math.round(place.y - half) + half;
      tmpM.compose(tmpP.set(px, this.height(px, py), py), tmpQ.identity(), tmpS.set(1, 1, 1));
      this.bucket(place.id).add(tmpM, 0, 0, 0, 0, place.ok ? 0x57e06a : 0xff5b4a, place.ok ? 3 : 4);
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
    const dot = (x: number, h: number, y: number, size: number, c: number, spin: number) => {
      if (n >= 700) return;
      tmpM.compose(tmpP.set(x, h, y), tmpQ.setFromEuler(tmpE.set(spin, spin * 1.3, 0)), tmpS.set(size, size, size));
      this.bitMesh.setMatrixAt(n, tmpM);
      this.bitMesh.instanceColor!.setXYZ(n, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
      n++;
    };
    for (const s of w.shots) {
      const x = s.px + (s.x - s.px) * alpha;
      const y = s.py + (s.y - s.py) * alpha;
      const [c, size] = SHOTS[s.kind] ?? [0xffffff, 0.18];
      if (!w.useFog || w.fog.get(x, y) === 2) dot(x, this.height(x, y) + 0.8, y, size, c, this.time * 9);
    }
    for (const b of this.bits) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0.05, b.z + b.vz * dt);
      b.vz -= b.g * dt;
      dot(b.x, b.z + this.height(b.x, b.y), b.y, b.size * Math.max(0.2, b.life / b.max), b.color, b.life * 6);
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    this.bitMesh.count = n;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    this.bitMesh.instanceColor!.needsUpdate = true;

    for (const b of this.buckets.values()) b.flush();
    if (this.phase.size > live.size + 100) for (const id of this.phase.keys()) if (!live.has(id)) this.phase.delete(id);
    this.renderer.render(this.scene, this.camera);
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
      this.scene.add(m);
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
    const t = -r.origin.y / r.direction.y;
    return [r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t];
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

  portraits(ids: string[], size = 96): Record<string, string> {
    const out: Record<string, string> = {};
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    const rt = new THREE.WebGLRenderTarget(size, size);
    const px = new Uint8Array(size * size * 4);
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const ctx = cv.getContext('2d')!;
    const keep = { on: uniforms.uFowOn.value, snap: uniforms.uSnap.value.clone(), ono: uniforms.uOno.value.z };
    uniforms.uFowOn.value = 0;
    uniforms.uOno.value.z = 0;
    uniforms.uSnap.value.set(size / 2, size / 2);
    uniforms.uSun.value.setRGB(0.8, 0.72, 0.58);
    uniforms.uAmb.value.setRGB(0.62, 0.6, 0.74);
    for (const id of ids) {
      const d = def(id in UNITS ? id : 'bobyl');
      const b = new Bucket(id, scene, 1);
      tmpM.identity();
      b.add(tmpM, 0, 0, 0, 0, FACTIONS[d.side].color, d.id === 'osmagr' ? 1 : 0);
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
    rt.dispose();
    uniforms.uFowOn.value = keep.on;
    uniforms.uOno.value.z = keep.ono;
    uniforms.uSnap.value.copy(keep.snap);
    return out;
  }
}
