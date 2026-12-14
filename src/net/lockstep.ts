import type { World } from '../sim/world';
import { clean } from './wire';
import type { NetCmd, Turns, Wire } from './wire';

export const TURN = 2;
export const HASH_EVERY = 20;

type Out = { k: 'turn'; n: number; c: NetCmd[] } | { k: 'hash'; t: number; h: number };

export class Lockstep {
  desync: number | null = null;
  private mine: NetCmd[] = [];
  private readonly got: Map<number, NetCmd[]>[] = [new Map(), new Map()];
  private sent: number;
  private heard = -1;
  private readonly ours = new Map<number, number>();
  private readonly theirs = new Map<number, number>();

  constructor(
    readonly w: World,
    readonly me: number,
    readonly delay: number,
    private readonly send: (m: Out) => void,
    private readonly report: (c: NetCmd, r: string | null) => void,
  ) {
    this.sent = delay - 1;
  }

  queue(c: NetCmd): void {
    const q = clean(c);
    if (q) this.mine.push(q);
  }

  take(m: Wire): void {
    if (m.k === 'turn') {
      if (!Number.isInteger(m.n) || !Array.isArray(m.c) || m.n < Math.ceil(this.w.tick / TURN)) return;
      this.got[1 - this.me].set(m.n, m.c.map(clean).filter((c): c is NetCmd => !!c));
      this.heard = Math.max(this.heard, m.n);
    } else if (m.k === 'hash') {
      this.theirs.set(m.t, m.h);
      this.check(m.t);
    }
  }

  step(): boolean {
    const w = this.w;
    if (w.over) return false;
    if (w.tick % TURN === 0) {
      const n = w.tick / TURN;
      this.flush(n);
      if (n >= this.delay) {
        const other = this.got[1 - this.me].get(n);
        if (!other) return false;
        for (const seat of [0, 1]) {
          const list = seat === this.me ? this.got[seat].get(n) ?? [] : other;
          for (const c of list) {
            const r = w.exec({ ...c, o: seat });
            if (seat === this.me) this.report(c, r);
          }
          this.got[seat].delete(n);
        }
      }
    }
    w.step();
    if (w.tick % HASH_EVERY === 0) {
      const h = w.digest();
      this.ours.set(w.tick, h);
      this.send({ k: 'hash', t: w.tick, h });
      this.check(w.tick);
    }
    return true;
  }

  snapshot(): { got: [Turns, Turns]; sent: number } {
    const list = (seat: number): Turns => [...this.got[seat].entries()].sort((a, b) => a[0] - b[0]);
    return { got: [list(0), list(1)], sent: this.heard };
  }

  restore(got: [Turns, Turns], sent: number): void {
    for (const seat of [0, 1]) {
      this.got[seat].clear();
      for (const [n, c] of got[seat]) this.got[seat].set(n, c);
    }
    this.sent = Math.max(this.delay - 1, sent);
    for (const [n] of got[1 - this.me]) this.heard = Math.max(this.heard, n);
  }

  resend(tick: number): void {
    const from = Math.ceil(tick / TURN);
    const done = new Map<number, NetCmd[]>();
    for (const c of this.w.log) {
      if (c.o !== this.me || c.k % TURN !== 0 || c.k / TURN < from) continue;
      const { o: _o, k: _k, ...rest } = c;
      const n = c.k / TURN;
      done.set(n, [...(done.get(n) ?? []), rest]);
    }
    for (let n = Math.max(from, this.delay); n <= this.sent; n++) this.send({ k: 'turn', n, c: this.got[this.me].get(n) ?? done.get(n) ?? [] });
  }

  private flush(n: number): void {
    while (this.sent < n + this.delay) {
      this.sent++;
      const c = this.sent === n + this.delay ? this.mine.splice(0) : [];
      this.got[this.me].set(this.sent, c);
      this.send({ k: 'turn', n: this.sent, c });
    }
  }

  private check(t: number): void {
    const a = this.ours.get(t);
    const b = this.theirs.get(t);
    if (a === undefined || b === undefined) return;
    if (a !== b && this.desync === null) this.desync = t;
    this.ours.delete(t);
    this.theirs.delete(t);
  }
}
