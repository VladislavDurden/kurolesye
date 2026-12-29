import * as THREE from 'three';

export const PART = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, head: 5, spin: 6, float: 7, sway: 8, wing: 9 } as const;

export interface Opt {
  s?: [number, number, number];
  rx?: number;
  ry?: number;
  rz?: number;
  part?: number;
  piv?: [number, number, number];
  team?: boolean;
  glow?: boolean;
  tint?: boolean;
  seg?: number;
  gloss?: number;
  rough?: number;
  flat?: boolean;
}

const METAL = new Set([0x8f979f, 0xd9a441, 0xf0c14a, 0xffd23f, 0xd6d0c0, 0xd9dde2, 0xe0e4ea, 0x6a6470, 0xc9a227]);

const chamfer = (w: number, h: number, d: number): THREE.BufferGeometry => {
  const k = Math.min(w, h, d) * 0.24;
  const c = Math.min(k, 0.055);
  if (Math.min(w, h, d) < 0.045) return new THREE.BoxGeometry(w, h, d);
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  type P = [number[], number[], number];
  for (let i = 0; i < 24; i++) {
    const a = i % 3;
    const j = Math.floor(i / 3);
    const m = [j & 1 ? 1 : -1, j & 2 ? 1 : -1, j & 4 ? 1 : -1];
    pos.push(m[0] * (a === 0 ? x : x - c), m[1] * (a === 1 ? y : y - c), m[2] * (a === 2 ? z : z - c));
    nor.push(a === 0 ? m[0] : 0, a === 1 ? m[1] : 0, a === 2 ? m[2] : 0);
  }
  const pt = (sx: number, sy: number, sz: number, a: number): P => {
    const i = ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + a;
    return [pos.slice(i * 3, i * 3 + 3), nor.slice(i * 3, i * 3 + 3), i];
  };
  const tri = (a: P, b: P, e: P): void => {
    const [p, q, r] = [a[0], b[0], e[0]];
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = f[0] * (a[1][0] + b[1][0] + e[1][0]) + f[1] * (a[1][1] + b[1][1] + e[1][1]) + f[2] * (a[1][2] + b[1][2] + e[1][2]);
    if (l >= 0) idx.push(a[2], b[2], e[2]);
    else idx.push(a[2], e[2], b[2]);
  };
  const quad = (a: P, b: P, e: P, g: P): void => {
    tri(a, b, e);
    tri(a, e, g);
  };
  for (const s of [-1, 1]) {
    quad(pt(s, -1, -1, 0), pt(s, 1, -1, 0), pt(s, 1, 1, 0), pt(s, -1, 1, 0));
    quad(pt(-1, s, -1, 1), pt(1, s, -1, 1), pt(1, s, 1, 1), pt(-1, s, 1, 1));
    quad(pt(-1, -1, s, 2), pt(1, -1, s, 2), pt(1, 1, s, 2), pt(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      quad(pt(s, t, -1, 0), pt(s, t, 1, 0), pt(s, t, 1, 1), pt(s, t, -1, 1));
      quad(pt(s, -1, t, 0), pt(s, 1, t, 0), pt(s, 1, t, 2), pt(s, -1, t, 2));
      quad(pt(-1, s, t, 1), pt(1, s, t, 1), pt(1, s, t, 2), pt(-1, s, t, 2));
      for (const u of [-1, 1]) tri(pt(s, t, u, 0), pt(s, t, u, 1), pt(s, t, u, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};

const PANE = new Set([0xffe9a8, 0xffe0a0]);
const DOOR = new Set([0x2b1a12, 0x3a2012, 0x5a3424, 0x4a2f1c, 0x2a1030, 0x1c1018, 0x3a2418, 0x15101c]);
const tone = (c: number, k: number): number => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);

const wave = (x: number, y: number, z: number): number => Math.sin(x * 7.1 + y * 3.3) * 0.4 + Math.sin(y * 8.3 + z * 4.7) * 0.35 + Math.sin(z * 9.7 + x * 5.1) * 0.35;

export class Builder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private kind: number[] = [];
  private piv: number[] = [];
  private idx: number[] = [];

  raw(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, o: Opt = {}): this {
    if (o.rough) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)];
        const k = 1 + wave(a * 1.3 + x, b * 1.3 + y, c * 1.3 + z) * o.rough;
        p.setXYZ(i, a * k, b * k, c * k);
      }
      g.computeVertexNormals();
    }
    const n = g.index && o.flat ? g.toNonIndexed() : g;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)),
      new THREE.Vector3(...(o.s ?? [1, 1, 1])),
    );
    if (o.flat) n.computeVertexNormals();
    n.applyMatrix4(m);
    const p = n.attributes.position;
    const q = n.attributes.normal;
    const r = ((color >> 16) & 255) / 255;
    const gr = ((color >> 8) & 255) / 255;
    const b = (color & 255) / 255;
    const pv = o.piv ?? [x, y, z];
    const gloss = o.gloss ?? (METAL.has(color) ? 0.55 : r + gr + b < 0.36 ? 0.35 : 0.06);
    const kind = o.team ? 1 : o.glow ? 2 : o.tint ? 3 : 0;
    const base = this.pos.length / 3;
    if (n.index) for (let i = 0; i < n.index.count; i++) this.idx.push(base + n.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i);
      const shade = kind === 2 ? 1 : (0.74 + 0.26 * Math.min(1, Math.max(0, h) / 0.45)) * (0.92 + 0.08 * Math.max(0, q.getY(i)));
      this.pos.push(p.getX(i), h, p.getZ(i));
      this.nor.push(q.getX(i), q.getY(i), q.getZ(i));
      this.col.push(r * shade, gr * shade, b * shade);
      this.kind.push(o.part ?? 0, kind, gloss);
      this.piv.push(pv[0], pv[1], pv[2]);
    }
    return this;
  }

  box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    if (!o?.part && !o?.rx && !o?.rz && !o?.ry) this.trim(w, h, d, c, x, y, z, o ?? {});
    return this.raw(chamfer(w, h, d), c, x, y, z, o);
  }

  private trim(w: number, h: number, d: number, c: number, x: number, y: number, z: number, o: Opt): void {
    const put = (a: number, b: number, e: number, q: number, px: number, py: number, pz: number): Builder => this.raw(chamfer(a, b, e), q, px, py, pz);
    if (o.glow && PANE.has(c) && d <= 0.15 && w < 1) {
      const f = 0x5f3a20;
      const zf = z + d * 0.35;
      for (const s of [-1, 1]) {
        put(0.07, h + 0.12, 0.1, f, x + (s * (w + 0.06)) / 2, y, zf);
        put(w + 0.18, 0.07, s < 0 ? 0.2 : 0.12, f, x, y + (s * (h + 0.07)) / 2, zf + (s < 0 ? 0.03 : 0));
      }
      put(0.045, h, 0.08, f, x, y, zf);
      put(w, 0.045, 0.08, f, x, y + h * 0.08, zf);
      return;
    }
    if (DOOR.has(c) && d <= 0.3 && h > 0.6 && w > 0.4 && w < 1) {
      const f = 0x8a5f3a;
      const zf = z + d / 2 - 0.02;
      for (const s of [-1, 1]) put(0.1, h + 0.06, 0.12, f, x + (s * (w + 0.08)) / 2, y + 0.02, zf);
      put(w + 0.3, 0.12, 0.16, f, x, y + h / 2 + 0.05, zf);
      for (const k of [-0.28, 0, 0.28]) put(w * 0.26, h - 0.08, 0.05, tone(c, 1.9), x + k * w, y, zf + 0.015);
      this.raw(new THREE.SphereGeometry(0.045, 8, 6), 0xf0c14a, x + w * 0.3, y - 0.02, zf + 0.07);
      return;
    }
    if (h < 0.75 || w < 1.3 || d < 0.95 || o.team || o.glow) return;
    const dark = tone(c, 0.66);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(0.15, h + 0.02, 0.15, dark, x + sx * (w / 2 - 0.03), y, z + sz * (d / 2 - 0.03));
    if (y - h / 2 < 0.1) put(w + 0.14, 0.2, d + 0.14, 0x857c78, x, 0.1, z);
    for (const k of [0.3, 0.58, 0.84]) put(w + 0.03, 0.028, d + 0.03, tone(c, 0.76), x, y - h / 2 + h * k, z);
  }

  private tiles(top: number, r: number, h: number, seg: number, c: number, x: number, y: number, z: number, o: Opt): this {
    const n = Math.max(3, Math.round(h / 0.22));
    for (let i = 0; i < n; i++) {
      const a = r + (top - r) * (i / n) + 0.055;
      const b = r + (top - r) * ((i + 1) / n) + 0.01;
      const g = new THREE.CylinderGeometry(Math.max(0.01, b), a, h / n + 0.02, seg);
      this.raw(g, tone(c, i % 2 ? 1 : 0.9), x, y - h / 2 + (h * (i + 0.5)) / n, z, { ...o, flat: true, gloss: 0.12 });
    }
    return this.raw(new THREE.SphereGeometry(0.09, 9, 7), 0xf0c14a, x, y + h / 2 + 0.03, z);
  }

  cyl(top: number, bot: number, h: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    const seg = o?.seg ?? 7;
    const edge = seg <= 4;
    const r = Math.max(top, bot);
    if (seg === 4 && top < 0.1 && bot > 0.6 && o?.ry) return this.tiles(top, bot, h, 4, c, x, y, z, o);
    return this.raw(new THREE.CylinderGeometry(top, bot, h, edge ? seg : r < 0.07 ? 6 : r < 0.2 ? 9 : Math.min(18, Math.round(seg * 1.75))), c, x, y, z, edge ? { ...o, flat: true } : o);
  }

  cone(r: number, h: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    const seg = o?.seg ?? 6;
    const edge = seg <= 4 && r > 0.2;
    if (seg === 4 && r > 0.6 && o?.ry) return this.tiles(0.02, r, h, 4, c, x, y, z, o);
    return this.raw(new THREE.ConeGeometry(r, h, edge ? seg : r < 0.1 ? 6 : Math.min(16, Math.round(seg * 1.7))), c, x, y, z, edge ? { ...o, flat: true } : o);
  }

  ball(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    const big = r * Math.max(...(o?.s ?? [1]));
    const k = o?.seg === 3 || big < 0.06 ? 6 : big < 0.13 ? 9 : big < 0.3 ? 12 : 16;
    return this.raw(new THREE.SphereGeometry(r, k, Math.max(4, Math.round(k * 0.66))), c, x, y, z, o);
  }

  dome(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    const k = r < 0.2 || o?.seg === 3 ? 10 : r < 0.6 ? 14 : 18;
    return this.raw(new THREE.SphereGeometry(r, k, r < 0.2 || o?.seg === 3 ? 4 : 6, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o);
  }

  gem(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.OctahedronGeometry(r), c, x, y, z, { gloss: 0.5, ...o, flat: true });
  }

  crag(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.IcosahedronGeometry(r, 1), c, x, y, z, { rough: 0.16, ...o, flat: true });
  }

  leaf(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.SphereGeometry(r, 9, 6), c, x, y, z, { rough: 0.13, gloss: 0.04, ...o });
  }

  legs(c: number, dx: number, h: number, r = 0.08): this {
    for (const s of [-1, 1]) {
      const part = s < 0 ? PART.legL : PART.legR;
      const piv: [number, number, number] = [dx * s, h, 0];
      this.cyl(r, r * 1.12, h, c, dx * s, h / 2 + 0.01, 0, { part, piv });
      this.ball(r * 1.35, ((c >> 1) & 0x7f7f7f) + 0x0c0a0a, dx * s, r * 0.62, r * 0.75, { part, piv, s: [0.95, 0.62, 1.5], gloss: 0.3 });
    }
    return this;
  }

  arms(c: number, dx: number, y: number, len: number, r = 0.06, hand?: number): this {
    const paw = hand ?? Math.min(0xffffff, c + ((0xffffff - c) >> 2 & 0x2f2f2f));
    for (const s of [-1, 1]) {
      const o = { part: s < 0 ? PART.armL : PART.armR, piv: [dx * s, y, 0] as [number, number, number] };
      this.ball(r * 1.25, c, dx * s, y, 0.01, o);
      this.cyl(r * 1.05, r * 0.85, len, c, dx * s, y - len / 2, 0.02, { ...o, rz: s * 0.15 });
      this.ball(r * 1.3, paw, dx * s + s * len * 0.075, y - len, 0.035, { ...o, s: [0.9, 1.05, 1.1] });
    }
    return this;
  }

  eyes(dx: number, y: number, z: number, r: number, o: { part?: number; sad?: number; c?: number; pupil?: number; lid?: number } = {}): this {
    const part = o.part ?? PART.head;
    for (const s of [-1, 1]) {
      const piv: [number, number, number] = [dx * s, y, z];
      this.ball(r, o.c ?? 0xffffff, dx * s, y, z, { part, piv, gloss: 2 });
      this.ball(r * 0.56, o.pupil ?? 0x15121c, dx * s * 0.97, y - r * 0.12, z + r * 0.64, { part, piv, gloss: 2, s: [1, 1.1, 0.8] });
      this.ball(r * 0.19, 0xffffff, dx * s * 0.97 + r * 0.24, y + r * 0.2, z + r * 1.02, { part, piv, glow: true, gloss: 2 });
      if (o.sad !== undefined) this.box(r * 2.5, r * 0.7, r * 1.4, o.lid ?? 0x3a2a2a, dx * s, y + r * 0.85, z + r * 0.35, { part, rz: -s * o.sad });
    }
    return this;
  }

  blades(n: number, h: number, w: number): this {
    const p: number[] = [];
    const base = this.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const [x, z] = [Math.sin(a) * 0.13 * Math.sqrt(i / n), Math.cos(a) * 0.13 * Math.sqrt(i / n)];
      const [dx, dz] = [Math.cos(a) * w, -Math.sin(a) * w];
      const top = h * (0.65 + ((i * 37) % 10) / 22);
      const [bx, bz] = [Math.sin(a) * top * 0.45, Math.cos(a) * top * 0.45];
      const mid = [x + bx * 0.3, top * 0.55, z + bz * 0.3];
      p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, mid[0] + dx * 0.7, mid[1], mid[2] + dz * 0.7);
      p.push(x - dx, 0, z - dz, mid[0] + dx * 0.7, mid[1], mid[2] + dz * 0.7, mid[0] - dx * 0.7, mid[1], mid[2] - dz * 0.7);
      p.push(mid[0] - dx * 0.7, mid[1], mid[2] - dz * 0.7, mid[0] + dx * 0.7, mid[1], mid[2] + dz * 0.7, x + bx, top, z + bz);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    this.raw(g, 0xffffff, 0, 0, 0, { tint: true, part: PART.sway, gloss: 0 });
    for (let i = base; i < this.pos.length / 3; i++) {
      const k = 0.6 + 0.62 * Math.min(1, this.pos[i * 3 + 1] / h);
      this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = k;
    }
    return this;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    const n = this.pos.length / 3;
    const nor = new Int8Array(n * 4);
    const col = new Uint8Array(n * 4);
    const kind = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        nor[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, this.nor[i * 3 + k])) * 127);
        col[i * 4 + k] = Math.round(Math.min(1, this.col[i * 3 + k] / 1.25) * 255);
        kind[i * 4 + k] = Math.round(this.kind[i * 3 + k] * (k === 2 ? 100 : 1));
      }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 4));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.setAttribute('aPivot', new THREE.Float32BufferAttribute(this.piv, 3));
    return g;
  }
}
