import type { World } from '../sim/world';
import { clean } from './wire';
import type { NetCmd, Turns, Wire } from './wire';

export const TURN = 2;
export const HASH_EVERY = 20;
export const BUNDLE = 24;
const BUNDLE_BYTES = 1100;
const KEEP = 100;

type Out = { k: 'turn'; n: number; c: NetCmd[] } | { k: 'turns'; a: number; n: number; c: NetCmd[][] } | { k: 'hash'; t: number; h: number };

export class Lockstep {
  desync: number | null = null;
  lead: number;
  private mine: NetCmd[] = [];
  private readonly got: Map<number, NetCmd[]>[] = [new Map(), new Map()];
  private readonly out = new Map<number, NetCmd[]>();
  private sent: number;
  private heard = -1;
  private have: number;
  private acked = -1;
  private idle = 0;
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
    this.have = delay - 1;
    this.lead = delay;
  }

  setLead(n: number): void {
    this.lead = Math.max(1, Math.min(10, Math.round(n)));
  }

  queue(c: NetCmd): void {
    const q = clean(c);
    if (q) this.mine.push(q);
  }

  take(m: Wire): void {
    if (m.k === 'turn') {
      if (Number.isInteger(m.n) && Array.isArray(m.c)) this.store(m.n, m.c);
      this.advance();
    } else if (m.k === 'turns') {
      if (!Number.isInteger(m.n) || !Array.isArray(m.c) || m.c.length > BUNDLE) return;
      if (Number.isInteger(m.a)) this.ack(m.a);
      m.c.forEach((c, i) => Array.isArray(c) && this.store(m.n + i, c));
      this.advance();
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
        if (!other) {
          if (++this.idle % 4 === 0) this.bundle();
          return false;
        }
        this.idle = 0;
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
    this.have = Math.max(this.delay, Math.ceil(this.w.tick / TURN)) - 1;
    this.advance();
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
    const was = this.sent;
    while (this.sent < n + this.lead) {
      this.sent++;
      const c = this.sent === n + this.lead ? this.mine.splice(0) : [];
      this.got[this.me].set(this.sent, c);
      this.out.set(this.sent, c);
      this.send({ k: 'turn', n: this.sent, c });
    }
    for (const k of this.out.keys()) {
      if (k >= n - KEEP) break;
      this.out.delete(k);
    }
    if (this.sent > was) this.bundle();
  }

  private store(n: number, c: unknown[]): void {
    if (n < Math.ceil(this.w.tick / TURN) || n <= this.have) return;
    this.got[1 - this.me].set(n, c.map(clean).filter((x): x is NetCmd => !!x));
    this.heard = Math.max(this.heard, n);
  }

  private advance(): void {
    const now = Math.ceil(this.w.tick / TURN);
    while (this.have + 1 < now || this.got[1 - this.me].has(this.have + 1)) this.have++;
  }

  private ack(a: number): void {
    if (a <= this.acked) return;
    for (let n = this.acked + 1; n <= a; n++) this.out.delete(n);
    this.acked = a;
  }

  private bundle(): void {
    let from = Math.max(this.acked + 1, this.delay);
    while (from <= this.sent && !this.out.has(from)) from++;
    const c: NetCmd[][] = [];
    for (let n = from; n <= this.sent && c.length < BUNDLE; n++) {
      const t = this.out.get(n);
      if (!t) break;
      c.push(t);
    }
    while (c.length && JSON.stringify(c).length > BUNDLE_BYTES) c.pop();
    this.send({ k: 'turns', a: this.have, n: from, c });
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
