import { HIGH, T } from './grid';
import { Rng } from './rng';
import { hypot, sin } from './fmath';

export type Pt = [number, number];

export class Painter {
  readonly t: Uint8Array;
  readonly rng: Rng;
  readonly l: Uint8Array;

  constructor(readonly w: number, readonly h: number, fill: number, seed: number) {
    this.t = new Uint8Array(w * h).fill(fill);
    this.rng = new Rng(seed);
    this.l = new Uint8Array(w * h);
  }

  put(cx: number, cy: number, t: number): void {
    if (cx >= 0 && cy >= 0 && cx < this.w && cy < this.h) this.t[cy * this.w + cx] = t;
  }

  at(cx: number, cy: number): number {
    return cx >= 0 && cy >= 0 && cx < this.w && cy < this.h ? this.t[cy * this.w + cx] : T.tree;
  }

  disc(x: number, y: number, r: number, t: number, jag = 0.6, only?: number[]): this {
    for (let cy = Math.floor(y - r - 1); cy <= y + r + 1; cy++)
      for (let cx = Math.floor(x - r - 1); cx <= x + r + 1; cx++) {
        const d = hypot(cx + 0.5 - x, cy + 0.5 - y);
        if (d > r + (this.rng.next() - 0.5) * jag * 2) continue;
        if (only && !only.includes(this.at(cx, cy))) continue;
        this.put(cx, cy, t);
      }
    return this;
  }

  road(pts: Pt[], r: number, t: number, only?: number[], jag = 0.5): this {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const n = Math.ceil(hypot(bx - ax, by - ay) / 0.7);
      for (let k = 0; k <= n; k++) this.disc(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, r, t, jag, only);
    }
    return this;
  }

  rect(x: number, y: number, w: number, h: number, t: number): this {
    for (let cy = y; cy < y + h; cy++) for (let cx = x; cx < x + w; cx++) this.put(cx, cy, t);
    return this;
  }

  border(n: number, t: number): this {
    for (let cy = 0; cy < this.h; cy++)
      for (let cx = 0; cx < this.w; cx++) {
        const d = Math.min(cx, cy, this.w - 1 - cx, this.h - 1 - cy);
        if (d < n + this.rng.next() * 1.6 - 0.8) this.put(cx, cy, t);
      }
    return this;
  }

  scatter(t: number, n: number, r0: number, r1: number, keep: [number, number, number][] = [], only: number[] = [T.grass]): this {
    for (let i = 0; i < n; i++) {
      const x = this.rng.range(3, this.w - 3);
      const y = this.rng.range(3, this.h - 3);
      if (keep.some(([kx, ky, kr]) => hypot(kx - x, ky - y) < kr)) continue;
      this.disc(x, y, this.rng.range(r0, r1), t, 0.7, only);
    }
    return this;
  }

  grove(pts: Pt[], r: number, only: number[] = [T.grass]): this {
    return this.road(pts, r, T.tree, only, 0.8);
  }

  pocket(x: number, y: number, r: number): this {
    return this.disc(x, y, r + 1.6, T.tree, 0.5, [T.grass]).disc(x, y, r, T.grass, 0.2, [T.tree, T.rock]);
  }

  ridge(pts: Pt[], r: number, only: number[] = [T.grass, T.tree, T.rock]): this {
    const old = this.t.slice();
    this.road(pts, r, T.cliff, only, 0.7);
    for (let i = 0; i < this.t.length; i++) if (this.t[i] === T.cliff && old[i] !== T.cliff) this.l[i] = HIGH + 2 + this.rng.int(4);
    return this;
  }

  hill(parts: [number, number, number][], ramps: [Pt, Pt, number][], edge = 0): this {
    const { w, h } = this;
    const on = new Uint8Array(w * h);
    for (const [x, y, r] of parts)
      for (let cy = 0; cy < h; cy++)
        for (let cx = 0; cx < w; cx++) {
          const a = cx * 0.7 + cy * 0.45;
          if (hypot(cx + 0.5 - x, cy + 0.5 - y) < r + sin(a) * 0.5 + sin(a * 1.9 + 1) * 0.4) on[cy * w + cx] = 1;
        }
    const inside = (x: number, y: number): boolean => x < 0 || y < 0 || x >= w || y >= h || on[y * w + x] === 1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!on[i]) continue;
        this.l[i] = HIGH;
        let rim = false;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (!inside(x + ox, y + oy)) rim = true;
        if (rim) this.t[i] = T.cliff;
        else if (this.t[i] === T.rock || (this.t[i] === T.tree && edge === 0)) this.t[i] = T.grass;
      }
    const slope = new Uint8Array(w * h);
    for (const [[ax, ay], [bx, by], r] of ramps) {
      const dx = bx - ax;
      const dy = by - ay;
      const len = hypot(dx, dy);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const px = x + 0.5 - ax;
          const py = y + 0.5 - ay;
          const k = (px * dx + py * dy) / len;
          const side = Math.abs(px * dy - py * dx) / len;
          if (k < -0.8 || k > len + 0.8 || side > r) continue;
          const i = y * w + x;
          this.t[i] = T.path;
          this.l[i] = Math.round(HIGH * (1 - Math.max(0, Math.min(1, k / len))));
          slope[i] = 1;
        }
    }
    for (let pass = 0; pass < 2; pass++)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (slope[i] || this.t[i] === T.cliff) continue;
          for (let oy = -1; oy <= 1; oy++)
            for (let ox = -1; ox <= 1; ox++) {
              const nx = x + ox;
              const ny = y + oy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const j = ny * w + nx;
              if (this.t[j] === T.cliff || Math.abs(this.l[j] - this.l[i]) < 3) continue;
              this.t[i] = T.cliff;
              this.l[i] = Math.max(this.l[i], this.l[j]);
            }
        }
    return this;
  }

  mirror(): this {
    const n = this.t.length;
    for (let i = 0; i < n / 2; i++) {
      this.t[n - 1 - i] = this.t[i];
      this.l[n - 1 - i] = this.l[i];
    }
    return this;
  }
}
