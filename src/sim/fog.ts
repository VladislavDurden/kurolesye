import { T } from './grid';
import type { Grid } from './grid';

export class Fog {
  readonly state: Uint8Array;
  version = 0;

  constructor(readonly w: number, readonly h: number) {
    this.state = new Uint8Array(w * h);
  }

  fade(): void {
    const s = this.state;
    for (let i = 0; i < s.length; i++) if (s[i] === 2) s[i] = 1;
    this.version++;
  }

  all(): void {
    this.state.fill(2);
    this.version++;
  }

  look(x: number, y: number, r: number): void {
    const x0 = Math.max(0, Math.floor(x - r));
    const x1 = Math.min(this.w - 1, Math.ceil(x + r));
    const y0 = Math.max(0, Math.floor(y - r));
    const y1 = Math.min(this.h - 1, Math.ceil(y + r));
    const rr = r * r;
    for (let cy = y0; cy <= y1; cy++)
      for (let cx = x0; cx <= x1; cx++) {
        const dx = cx + 0.5 - x;
        const dy = cy + 0.5 - y;
        if (dx * dx + dy * dy <= rr) this.state[cy * this.w + cx] = 2;
      }
  }

  scan(g: Grid, x: number, y: number, r: number, fly: boolean): void {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (fly || !g.inside(cx, cy)) return this.look(x, y, r);
    this.look(x, y, Math.min(r, 1.6));
    const eye = g.lvl[cy * this.w + cx];
    const n = Math.ceil(r);
    const rr = r * r;
    for (let k = -n; k < n; k++) {
      this.beam(g, cx, cy, k, -n, rr, eye);
      this.beam(g, cx, cy, n, k, rr, eye);
      this.beam(g, cx, cy, -k, n, rr, eye);
      this.beam(g, cx, cy, -n, -k, rr, eye);
    }
  }

  private beam(g: Grid, cx: number, cy: number, dx: number, dy: number, rr: number, eye: number): void {
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    const sx = dx / n;
    const sy = dy / n;
    let haze = 0;
    for (let i = 1; i <= n; i++) {
      const ox = sx * i;
      const oy = sy * i;
      if (ox * ox + oy * oy > rr) return;
      const x = cx + Math.round(ox);
      const y = cy + Math.round(oy);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const c = y * this.w + x;
      const t = g.terrain[c];
      if (g.lvl[c] > eye + 3) {
        if (t === T.cliff) this.state[c] = 2;
        return;
      }
      this.state[c] = 2;
      if (t === T.tree || (t === T.cliff && g.lvl[c] >= eye + 2)) haze++;
      if (haze > 1) return;
    }
  }

  get(x: number, y: number): number {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return 0;
    return this.state[cy * this.w + cx];
  }
}
