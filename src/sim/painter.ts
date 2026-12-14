import { T } from './grid';
import { Rng } from './rng';
import { hypot } from './fmath';

export type Pt = [number, number];

export class Painter {
  readonly t: Uint8Array;
  readonly rng: Rng;

  constructor(readonly w: number, readonly h: number, fill: number, seed: number) {
    this.t = new Uint8Array(w * h).fill(fill);
    this.rng = new Rng(seed);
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

  mirror(): this {
    const n = this.t.length;
    for (let i = 0; i < n / 2; i++) this.t[n - 1 - i] = this.t[i];
    return this;
  }
}
