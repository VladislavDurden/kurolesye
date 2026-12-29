import { hypot } from './fmath';
export const T = { grass: 0, path: 1, water: 2, tree: 3, rock: 4, dew: 5, mud: 6, stone: 7, cliff: 8 } as const;

const BLOCKED = new Set<number>([T.tree, T.rock, T.cliff]);
export const WOOD = 30;
export const HIGH = 8;

export class Grid {
  readonly terrain: Uint8Array;
  readonly solid: Uint8Array;
  readonly lvl: Uint8Array;
  readonly wood: Uint8Array;
  private readonly base: Uint8Array;
  swim = false;
  private readonly g: Float32Array;
  private readonly f: Float32Array;
  private readonly from: Int32Array;
  private readonly seen: Uint32Array;
  private readonly done: Uint32Array;
  private gen = 0;
  private heap: number[] = [];

  constructor(readonly w: number, readonly h: number, terrain?: Uint8Array, lvl?: Uint8Array) {
    const n = w * h;
    this.terrain = terrain ?? new Uint8Array(n);
    this.solid = new Uint8Array(n);
    this.lvl = lvl ?? new Uint8Array(n);
    this.wood = new Uint8Array(n);
    for (let i = 0; i < n; i++) this.wood[i] = this.terrain[i] === T.tree ? WOOD : 0;
    this.g = new Float32Array(n);
    this.f = new Float32Array(n);
    this.from = new Int32Array(n);
    this.seen = new Uint32Array(n);
    this.done = new Uint32Array(n);
    for (let i = 0; i < n; i++) this.solid[i] = this.terrain[i] === T.water ? 3 : BLOCKED.has(this.terrain[i]) ? 1 : 0;
    this.base = this.solid.slice();
  }

  inside(cx: number, cy: number): boolean {
    return cx >= 0 && cy >= 0 && cx < this.w && cy < this.h;
  }

  open(cx: number, cy: number): boolean {
    return this.inside(cx, cy) && this.solid[cy * this.w + cx] === (this.swim ? 3 : 0);
  }

  at(x: number, y: number): number {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    return this.inside(cx, cy) ? this.terrain[cy * this.w + cx] : T.tree;
  }

  high(x: number, y: number): number {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    return this.inside(cx, cy) ? this.lvl[cy * this.w + cx] : 0;
  }

  even(x: number, y: number, size: number): boolean {
    const x0 = Math.round(x - size / 2);
    const y0 = Math.round(y - size / 2);
    const l = this.high(x0, y0);
    if (l % HIGH) return false;
    for (let cy = y0; cy < y0 + size; cy++) for (let cx = x0; cx < x0 + size; cx++) if (this.high(cx, cy) !== l) return false;
    return true;
  }

  walk(x: number, y: number): boolean {
    return this.open(Math.floor(x), Math.floor(y));
  }

  block(x: number, y: number, size: number, on: boolean): void {
    const x0 = Math.round(x - size / 2);
    const y0 = Math.round(y - size / 2);
    for (let cy = y0; cy < y0 + size; cy++)
      for (let cx = x0; cx < x0 + size; cx++) {
        if (!this.inside(cx, cy)) continue;
        const i = cy * this.w + cx;
        if (on) this.solid[i] = 2;
        else this.solid[i] = this.base[i];
      }
  }

  set(cx: number, cy: number, t: number): void {
    if (!this.inside(cx, cy)) return;
    const i = cy * this.w + cx;
    this.terrain[i] = t;
    this.base[i] = this.solid[i] = t === T.water ? 3 : BLOCKED.has(t) ? 1 : 0;
  }

  clear(x: number, y: number, size: number): boolean {
    const x0 = Math.round(x - size / 2);
    const y0 = Math.round(y - size / 2);
    for (let cy = y0; cy < y0 + size; cy++)
      for (let cx = x0; cx < x0 + size; cx++) if (!this.open(cx, cy)) return false;
    return true;
  }

  nearest(x: number, y: number, fx = x, fy = y, max = 14): [number, number] | null {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (this.open(cx, cy)) return [x, y];
    let best: [number, number] | null = null;
    let score = Infinity;
    let stop = max;
    for (let r = 1; r <= stop; r++) {
      for (let oy = -r; oy <= r; oy++)
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
          if (!this.open(cx + ox, cy + oy)) continue;
          const px = cx + ox + 0.5;
          const py = cy + oy + 0.5;
          const s = hypot(px - x, py - y) + 0.4 * hypot(px - fx, py - fy);
          if (s < score) {
            score = s;
            best = [px, py];
          }
        }
      if (best && stop === max) stop = Math.min(max, r + 1);
    }
    return best;
  }

  lineFree(x0: number, y0: number, x1: number, y1: number): boolean {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = hypot(dx, dy);
    if (len < 0.01) return true;
    const nx = (-dy / len) * 0.3;
    const ny = (dx / len) * 0.3;
    const steps = Math.ceil(len / 0.25);
    for (let i = 0; i <= steps; i++) {
      const px = x0 + (dx * i) / steps;
      const py = y0 + (dy * i) / steps;
      if (!this.walk(px, py) || !this.walk(px + nx, py + ny) || !this.walk(px - nx, py - ny)) return false;
    }
    return true;
  }

  path(sx: number, sy: number, gx: number, gy: number): number[] {
    const start = this.nearest(sx, sy);
    const goal = this.nearest(gx, gy, sx, sy);
    if (!start || !goal) return [];
    if (this.walk(sx, sy) && this.lineFree(sx, sy, goal[0], goal[1])) return [goal[0], goal[1]];
    const w = this.w;
    const tx = Math.floor(goal[0]);
    const ty = Math.floor(goal[1]);
    const si = Math.floor(start[1]) * w + Math.floor(start[0]);
    const ti = ty * w + tx;
    const gen = ++this.gen;
    const { g, f, from, seen, done, heap } = this;
    heap.length = 0;
    const guess = (i: number) => {
      const ax = Math.abs((i % w) - tx);
      const ay = Math.abs(Math.floor(i / w) - ty);
      return ax > ay ? ax + 0.414 * ay : ay + 0.414 * ax;
    };
    g[si] = 0;
    f[si] = guess(si);
    from[si] = -1;
    seen[si] = gen;
    this.push(si);
    let best = si;
    let bestH = f[si];
    let guard = 0;
    while (heap.length && guard++ < 9000) {
      const cur = this.pop();
      if (done[cur] === gen) continue;
      done[cur] = gen;
      if (cur === ti) {
        best = cur;
        break;
      }
      const hh = guess(cur);
      if (hh < bestH) {
        bestH = hh;
        best = cur;
      }
      const cx = cur % w;
      const cy = (cur / w) | 0;
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          if (!this.open(cx + ox, cy + oy)) continue;
          if (ox && oy && (!this.open(cx + ox, cy) || !this.open(cx, cy + oy))) continue;
          const ni = (cy + oy) * w + cx + ox;
          if (done[ni] === gen) continue;
          const cost = g[cur] + (ox && oy ? Math.SQRT2 : 1);
          if (seen[ni] === gen && cost >= g[ni]) continue;
          seen[ni] = gen;
          g[ni] = cost;
          f[ni] = cost + guess(ni);
          from[ni] = cur;
          this.push(ni);
        }
    }
    const cells: number[] = [];
    for (let i = best; i !== -1; i = from[i]) cells.push(i);
    cells.reverse();
    const pts: number[] = [];
    for (const i of cells) pts.push((i % w) + 0.5, ((i / w) | 0) + 0.5);
    if (best === ti) {
      pts[pts.length - 2] = goal[0];
      pts[pts.length - 1] = goal[1];
    }
    const out: number[] = [];
    let ax = this.walk(sx, sy) ? sx : start[0];
    let ay = this.walk(sx, sy) ? sy : start[1];
    let i = 0;
    while (i < pts.length) {
      let far = i;
      for (let j = Math.min(pts.length - 2, i + 40); j > i; j -= 2)
        if (this.lineFree(ax, ay, pts[j], pts[j + 1])) {
          far = j;
          break;
        }
      ax = pts[far];
      ay = pts[far + 1];
      out.push(ax, ay);
      i = far + 2;
    }
    return out;
  }

  private push(v: number): void {
    const { heap, f } = this;
    let i = heap.push(v) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (f[heap[p]] <= f[v]) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = v;
  }

  private pop(): number {
    const { heap, f } = this;
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      const n = heap.length;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= n) break;
        if (c + 1 < n && f[heap[c + 1]] < f[heap[c]]) c++;
        if (f[heap[c]] >= f[last]) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return top;
  }
}
