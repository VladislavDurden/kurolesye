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

  get(x: number, y: number): number {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return 0;
    return this.state[cy * this.w + cx];
  }
}
