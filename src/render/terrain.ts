import * as THREE from 'three';
import { HIGH, T } from '../sim/grid';
import type { Grid } from '../sim/grid';
import type { Theme } from '../sim/mission';
import { grassMaterial, landMaterial, landUniforms, unitMaterial, waterMaterial, waterUniforms } from './material';
import { release, share } from './models';

export interface Look {
  ground: number[];
  dark: number;
  sun: [number, number, number];
  amb: [number, number, number];
  trees: string[];
  water: number;
  dense: number;
  turf?: number;
}

export const STEP = 2.2;
const CHUNK = 16;
const LEVEL = -0.1;

interface Tree {
  mesh: THREE.InstancedMesh;
  at: number;
  cell: number;
  id: string;
  x: number;
  y: number;
  s: number;
  r: number;
}

export interface Fall {
  id: string;
  x: number;
  y: number;
  s: number;
  r: number;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

export const rnd = (x: number, y: number, k = 0): number => {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

export class Terrain {
  readonly land = new THREE.Group();
  readonly props = new THREE.Group();
  readonly turf = new THREE.Group();
  readonly wet = new THREE.Group();
  private readonly W: number;
  private readonly H: number;
  private readonly hgt: Float32Array;
  private trees: Tree[] = [];
  private felled = 0;
  private hidden: Tree[] = [];
  private readonly type: THREE.DataTexture;

  constructor(private readonly grid: Grid, private readonly theme: Theme, private readonly look: Look, grass: number) {
    this.W = grid.w * 2 + 1;
    this.H = grid.h * 2 + 1;
    this.hgt = new Float32Array(this.W * this.H);
    this.type = new THREE.DataTexture(new Uint8Array(grid.terrain), grid.w, grid.h, THREE.RedFormat);
    this.type.unpackAlignment = 1;
    this.type.needsUpdate = true;
    landUniforms.uType.value = this.type;
    look.ground.forEach((c, i) => landUniforms.uPal.value[i].set(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255));
    landUniforms.uFloor.value = theme === 'office' ? 1 : 0;
    this.shape();
    this.surface();
    this.pool();
    this.plant(grass);
    this.turf.renderOrder = 1;
    this.land.renderOrder = 2;
    this.wet.renderOrder = 3;
    for (const g of [this.land, this.props, this.turf, this.wet])
      for (const o of g.children) {
        o.updateMatrixWorld();
        o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false;
      }
  }

  private cell(x: number, y: number): number {
    const { w, h, terrain } = this.grid;
    return terrain[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  }

  private level(x: number, y: number): number {
    const { w, h, lvl } = this.grid;
    return lvl[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  }

  private shape(): void {
    const { W, H, theme } = this;
    const sky = theme === 'sky';
    const indoor = theme === 'cave' || theme === 'office';
    const walls = indoor || theme === 'terrace';
    for (let gy = 0; gy < H; gy++)
      for (let gx = 0; gx < W; gx++) {
        const x = gx / 2;
        const y = gy / 2;
        const xs = gx % 2 ? [(gx - 1) / 2] : [gx / 2 - 1, gx / 2];
        const ys = gy % 2 ? [(gy - 1) / 2] : [gy / 2 - 1, gy / 2];
        let low = 0;
        let ln = 0;
        let high = 0;
        let hn = 0;
        let rock = 0;
        let hard = 0;
        let n = 0;
        for (const cy of ys)
          for (const cx of xs) {
            const t = this.cell(cx, cy);
            const l = this.level(cx, cy);
            n++;
            if (t === T.cliff) {
              high += l;
              hn++;
            } else {
              low += l;
              ln++;
            }
            if (t === T.rock) rock++;
            if (t === T.path || t === T.stone) hard++;
          }
        let h = Math.sin(x * 0.35 + y * 0.1) * 0.09 + Math.cos(y * 0.31 - x * 0.07) * 0.09 + (rnd(gx, gy) - 0.5) * 0.09;
        if (hard) h *= 0.35;
        h = Math.max(h, -0.05);
        if (indoor) h *= 0.15;
        const lift = ln ? low / ln : high / hn + (rnd(gx, gy, 4) - 0.5) * 1.6;
        h += (lift / HIGH) * STEP;
        if (!sky) {
          let sum = 0;
          let deep = 0;
          let hit = 0;
          for (let oy = -2; oy <= 2; oy++)
            for (let ox = -2; ox <= 2; ox++) {
              const [cx, cy] = [Math.floor(x) + ox, Math.floor(y) + oy];
              const q = Math.exp(-((cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2) / 1.15);
              sum += q;
              if (this.cell(cx, cy) !== T.water) continue;
              hit++;
              deep += q;
            }
          if (hit) {
            const k = deep / sum;
            const s = Math.max(0, Math.min(1, (k - 0.3) / 0.34));
            h = h * (1 - s) - s * s * (3 - 2 * s) * 0.2 - Math.max(0, k - 0.6) * 1.4;
          }
        }
        if (walls && rock === n) h += theme === 'office' ? 1.25 : 1.35 + rnd(gx, gy, 3) * (theme === 'cave' ? 0.8 : 0.4);
        if (theme === 'cave' && (!gx || !gy || gx === W - 1 || gy === H - 1)) h = 1.6;
        this.hgt[gy * W + gx] = h;
      }
  }

  height(x: number, y: number): number {
    const cx = Math.max(0, Math.min(this.W - 1.001, x * 2));
    const cy = Math.max(0, Math.min(this.H - 1.001, y * 2));
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const fx = cx - ix;
    const fy = cy - iy;
    const i = iy * this.W + ix;
    return (this.hgt[i] * (1 - fx) + this.hgt[i + 1] * fx) * (1 - fy) + (this.hgt[i + this.W] * (1 - fx) + this.hgt[i + this.W + 1] * fx) * fy;
  }

  private solid(x: number, y: number): number {
    let sum = 0;
    let on = 0;
    for (let oy = -2; oy <= 2; oy++)
      for (let ox = -2; ox <= 2; ox++) {
        const [cx, cy] = [Math.floor(x) + ox, Math.floor(y) + oy];
        const q = Math.exp(-((cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2) / 1.4);
        sum += q;
        if (this.grid.inside(cx, cy) && this.cell(cx, cy) !== T.water) on += q;
      }
    return on / sum;
  }

  private slide(x: number, y: number): [number, number] {
    const k = this.solid(x, y);
    if (k > 0.93 || k < 0.07) return [x, y];
    const gx = this.solid(x + 0.25, y) - this.solid(x - 0.25, y);
    const gy = this.solid(x, y + 0.25) - this.solid(x, y - 0.25);
    const l = Math.hypot(gx, gy);
    if (l < 0.02) return [x, y];
    const rim = [[0, 0], [-0.5, 0], [0, -0.5], [-0.5, -0.5]].some(([ox, oy]) => this.cell(Math.floor(x + ox), Math.floor(y + oy)) === T.water);
    if (!rim) return [x, y];
    const d = Math.max(-0.55, Math.min(0.55, ((0.5 - k) * 0.5) / l));
    return [x + (gx / l) * d, y + (gy / l) * d];
  }

  private surface(): void {
    const { W, H, grid, theme } = this;
    const sky = theme === 'sky';
    const pos = new Float32Array(W * H * 3);
    const nor = new Float32Array(W * H * 3);
    const ao = new Float32Array(W * H);
    const at = (x: number, y: number): number => this.hgt[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
    const v = new THREE.Vector3();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const h = this.hgt[i];
        const [px, py] = sky ? this.slide(x / 2, y / 2) : [x / 2, y / 2];
        pos[i * 3] = px;
        pos[i * 3 + 1] = h;
        pos[i * 3 + 2] = py;
        v.set(at(x - 1, y) - at(x + 1, y), 1, at(x, y - 1) - at(x, y + 1)).normalize();
        nor[i * 3] = v.x;
        nor[i * 3 + 1] = v.y;
        nor[i * 3 + 2] = v.z;
        let o = 0;
        for (const r of [2, 4]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) o += Math.max(0, Math.min(1, (at(Math.round(x + dx * r), Math.round(y + dy * r)) - h) / r));
        let wood = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (this.cell(Math.floor(x / 2) + ox, Math.floor(y / 2) + oy) === T.tree) wood++;
        ao[i] = Math.max(0.42, 1 - o * 0.075 - wood * 0.028);
      }
    const pa = new THREE.BufferAttribute(pos, 3);
    const na = new THREE.BufferAttribute(nor, 3);
    const aa = new THREE.BufferAttribute(ao, 1);
    for (let by = 0; by < grid.h; by += CHUNK)
      for (let bx = 0; bx < grid.w; bx += CHUNK) {
        const idx: number[] = [];
        let lo = 99;
        let hi = -99;
        for (let y = by * 2; y < Math.min(H - 1, (by + CHUNK) * 2); y++)
          for (let x = bx * 2; x < Math.min(W - 1, (bx + CHUNK) * 2); x++) {
            if (sky && this.cell(x >> 1, y >> 1) === T.water) continue;
            const a = y * W + x;
            lo = Math.min(lo, this.hgt[a]);
            hi = Math.max(hi, this.hgt[a]);
            if (Math.abs(this.hgt[a] - this.hgt[a + W + 1]) < Math.abs(this.hgt[a + 1] - this.hgt[a + W])) idx.push(a, a + W, a + W + 1, a, a + W + 1, a + 1);
            else idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
          }
        if (!idx.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', pa);
        g.setAttribute('normal', na);
        g.setAttribute('aAo', aa);
        g.setIndex(idx);
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(bx + CHUNK / 2, (lo + hi) / 2, by + CHUNK / 2), Math.hypot(CHUNK * 0.71, (hi - lo) / 2 + 0.2));
        this.land.add(new THREE.Mesh(g, landMaterial));
      }
    if (sky) this.rim();
  }

  private rim(): void {
    const { grid } = this;
    const sp: number[] = [];
    const sn: number[] = [];
    const sides: [number, number, number, number, number, number][] = [[0, 1, 0, 1, 1, 1], [1, 0, 1, 1, 1, 0], [-1, 0, 0, 0, 0, 1], [0, -1, 1, 0, 0, 0]];
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        if (this.cell(x, y) === T.water) continue;
        for (const [dx, dy, ax, ay, bx, by] of sides) {
          if (grid.inside(x + dx, y + dy) && this.cell(x + dx, y + dy) !== T.water) continue;
          const pts: [number, number][] = [[x + ax, y + ay], [x + (ax + bx) / 2, y + (ay + by) / 2], [x + bx, y + by]];
          const edge = (k: number, f: number): number[] => {
            const [px, py] = pts[k];
            const deep = 1.8 + rnd(px * 2, py * 2, 5) * 2.8;
            const inn = f * f * 0.7;
            const [sx, sy] = this.slide(px, py);
            return [sx - dx * inn + (rnd(px * 2, py * 2, f * 9) - 0.5) * 0.3 * f, this.height(px, py) - deep * f, sy - dy * inn];
          };
          for (let k = 0; k < 2; k++)
            for (const [f0, f1] of [[0, 0.4], [0.4, 1]]) {
              const [a, b, c, d] = [edge(k, f0), edge(k, f1), edge(k + 1, f0), edge(k + 1, f1)];
              sp.push(...a, ...b, ...c, ...c, ...b, ...d);
              for (let q = 0; q < 6; q++) sn.push(dx * 0.95, -0.2, dy * 0.95);
            }
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
    g.setAttribute('aAo', new THREE.Float32BufferAttribute(new Float32Array(sp.length / 3).fill(0.7), 1));
    this.land.add(new THREE.Mesh(g, landMaterial));
  }

  private pool(): void {
    const { grid, theme, W } = this;
    const c = this.look.water;
    waterUniforms.uWater.value.setRGB(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
    waterUniforms.uKind.value = theme === 'sky' ? 2 : theme === 'desert' ? 1 : 0;
    const g = new THREE.BufferGeometry();
    if (theme === 'sky') {
      const m = 40;
      const [a, b, d, e] = [-m, grid.w + m, -m, grid.h + m];
      g.setAttribute('position', new THREE.Float32BufferAttribute([a, -6, d, a, -6, e, b, -6, d, b, -6, d, a, -6, e, b, -6, e], 3));
      g.setAttribute('aDeep', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1], 1));
    } else {
      const p: number[] = [];
      const deep: number[] = [];
      for (let y = 0; y < grid.h; y++)
        for (let x = 0; x < grid.w; x++) {
          let near = false;
          for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (grid.inside(x + ox, y + oy) && this.cell(x + ox, y + oy) === T.water) near = true;
          if (!near) continue;
          for (let k = 0; k < 4; k++) {
            const gx = x * 2 + (k & 1);
            const gy = y * 2 + (k >> 1);
            for (const [ox, oy] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
              p.push((gx + ox) / 2, LEVEL, (gy + oy) / 2);
              deep.push(LEVEL - this.hgt[(gy + oy) * W + gx + ox]);
            }
          }
        }
      if (!p.length) return;
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1));
    }
    this.wet.add(new THREE.Mesh(g, waterMaterial));
  }

  private plant(grass: number): void {
    const { grid, theme, look } = this;
    const put = new Map<string, number[][]>();
    const add = (id: string, x: number, y: number, s: number, r: number, tint = 0xffffff, cell = -1, tall = 1): void => {
      const key = `${id}|${Math.floor(x / CHUNK)}|${Math.floor(y / CHUNK)}`;
      let l = put.get(key);
      if (!l) put.set(key, (l = []));
      l.push([x, y, s, r, tint, cell, tall]);
    };
    const shade = (c: number, k: number, warm = 0): number => {
      const f = (v: number, m: number): number => Math.max(0, Math.min(255, Math.round(v * m)));
      return (f((c >> 16) & 255, k + warm) << 16) | (f((c >> 8) & 255, k) << 8) | f(c & 255, k - warm);
    };
    const soft = theme !== 'cave' && theme !== 'office';
    const turf = look.turf ?? look.ground[0];
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const i = y * grid.w + x;
        const t = grid.terrain[i];
        const q = rnd(x, y, 7);
        const jx = x + 0.5 + (rnd(x, y, 8) - 0.5) * 0.5;
        const jy = y + 0.5 + (rnd(x, y, 9) - 0.5) * 0.5;
        const turn = rnd(x, y, 10) * 6.28;
        if (t === T.tree) add(look.trees[Math.floor(rnd(x, y, 11) * look.trees.length)], jx, jy, 0.82 + rnd(x, y, 12) * 0.5, turn, 0xffffff, i, 0.9 + rnd(x, y, 13) * 0.35);
        else if (t === T.cliff) {
          const c = look.ground[8];
          add('skala', jx, jy, 0.75 + q * 0.5, turn, shade(c, 0.88 + rnd(x, y, 14) * 0.3), -1, 0.7 + rnd(x, y, 15) * 0.7);
          if (q > 0.72 && soft) add('mshina', jx, jy, 0.8 + q * 0.4, turn, shade(turf, 1.05));
        } else if (t === T.rock) {
          if (theme === 'office') continue;
          const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.cell(x + dx, y + dy) !== T.rock);
          if (theme === 'cave') {
            if (edge && q < 0.22) add('shroom', jx, jy, 0.8 + q * 2, turn);
            if (q > 0.45) add('skala', jx, jy, 0.45 + q * 0.4, turn, shade(look.ground[8], 0.8 + q * 0.35), -1, 0.6 + q * 0.7);
          } else if (theme !== 'terrace' || edge || q < 0.4) add('rock', jx, jy, 0.95 + q * 0.6, turn, shade(look.ground[4], 1.05 + q * 0.2));
        } else if (t === T.dew) {
          const id = theme === 'cave' ? 'curtain' : theme === 'office' ? 'papers' : 'dew';
          add(id, x + 0.3 + q * 0.2, y + 0.3, 0.85 + q * 0.4, turn);
          add(id, x + 0.75, y + 0.65 + q * 0.2, 0.8 + q * 0.4, turn + 2);
        } else if (t === T.grass && soft) {
          if (q < 0.05) add('tuft', jx, jy, 0.8 + q * 10, turn, shade(turf, 1.1));
          else if (q < 0.085) add('cvetok', jx, jy, 0.8 + rnd(x, y, 16) * 0.5, turn, [0xffe27a, 0xf2a0d0, 0xcfe0ff, 0xffb36b][Math.floor(rnd(x, y, 17) * 4)]);
          else if (q < 0.11) add('galka', jx, jy, 0.7 + rnd(x, y, 16) * 0.8, turn, shade(look.ground[4], 1.15));
        } else if (t === T.mud && q < 0.16) add(theme === 'swamp' || theme === 'forest' ? 'reed' : 'galka', jx, jy, 0.9, turn, shade(look.ground[4], 1.1));
        else if ((t === T.path || t === T.stone) && q < 0.07) add('galka', jx, jy, 0.6 + q * 5, turn, shade(look.ground[7], 1));
        if (grass > 0 && soft && theme !== 'desert' && (t === T.grass || (t === T.tree && q < 0.5))) {
          const lush = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(y * 0.23) * 2) * Math.cos(y * 0.27));
          const n = Math.floor(4.2 * grass * lush + rnd(x, y, 20));
          for (let k = 0; k < n; k++) {
            const gx = x + rnd(x, y, 21 + k * 3);
            const gy = y + rnd(x, y, 22 + k * 3);
            const z = rnd(x, y, 23 + k * 3);
            add('blade', gx, gy, 0.75 + z * 0.6, z * 6.28, shade(turf, 1.02 + z * 0.35, (z - 0.4) * 0.12));
          }
        }
      }
    for (const [key, list] of put) {
      const id = key.slice(0, key.indexOf('|'));
      const g = share(id);
      const a = new Float32Array(list.length * 4);
      const tm = new Float32Array(list.length * 4);
      const m = new THREE.InstancedMesh(g, id === 'blade' || id === 'tuft' ? grassMaterial : unitMaterial, list.length);
      list.forEach(([x, y, s, r, tint, cell, tall], i) => {
        const h = this.height(x, y);
        tmpM.compose(tmpP.set(x, h - (id === 'skala' ? 0.12 : 0.03), y), tmpQ.setFromEuler(tmpE.set(0, r, 0)), tmpS.set(s, s * tall, s));
        m.setMatrixAt(i, tmpM);
        a[i * 4 + 1] = -1;
        tm[i * 4] = ((tint >> 16) & 255) / 255;
        tm[i * 4 + 1] = ((tint >> 8) & 255) / 255;
        tm[i * 4 + 2] = (tint & 255) / 255;
        if (cell >= 0) this.trees.push({ mesh: m, at: i, cell, id, x, y, s, r });
      });
      g.setAttribute('iAnim', new THREE.InstancedBufferAttribute(a, 4));
      g.setAttribute('iTeam', new THREE.InstancedBufferAttribute(tm, 4));
      m.computeBoundingSphere();
      (id === 'blade' || id === 'tuft' ? this.turf : this.props).add(m);
    }
  }

  fell(count: number, seen: (x: number, y: number) => boolean): Fall[] {
    if (count !== this.felled) {
      this.felled = count;
      this.trees = this.trees.filter((t) => {
        if (this.grid.terrain[t.cell] === T.tree) return true;
        this.hidden.push(t);
        return false;
      });
    }
    if (!this.hidden.length) return [];
    const out: Fall[] = [];
    this.hidden = this.hidden.filter((t) => {
      if (!seen(t.x, t.y)) return true;
      t.mesh.setMatrixAt(t.at, tmpM.makeScale(0, 0, 0));
      t.mesh.instanceMatrix.needsUpdate = true;
      (this.type.image.data as Uint8Array)[t.cell] = this.grid.terrain[t.cell];
      this.type.needsUpdate = true;
      out.push({ id: t.id, x: t.x, y: t.y, s: t.s, r: t.r });
      return false;
    });
    return out;
  }

  dispose(): void {
    this.type.dispose();
    for (const g of [this.land, this.props, this.turf, this.wet])
      for (const o of g.children) {
        if (o instanceof THREE.InstancedMesh) {
          release(o.geometry);
          o.dispose();
        } else (o as THREE.Mesh).geometry.dispose();
      }
  }
}
