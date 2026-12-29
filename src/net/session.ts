import type { SideId } from '../sim/types';
import type { World } from '../sim/world';
import { every } from './clock';
import { Lockstep } from './lockstep';
import { cleanLog, cleanTurns, isSide } from './wire';
import type { Link, NetCmd, Resume, Wire } from './wire';

export const PAUSES = 3;
export const SEEDS = 9999;

export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

export const leadFor = (ping: number, jitter: number): number => Math.max(2, Math.min(8, Math.ceil((ping / 2 + jitter * 2 + 40) / 100) + 1));

export class Session {
  sides: [SideId, SideId];
  ready: [boolean, boolean] = [false, false];
  ping: number | null = null;
  jitter = 0;
  route: string | null = null;
  chat: { who: number; s: string }[] = [];
  error: string | null = null;
  live = true;
  game = 0;
  seed = 1;
  delay = 2;
  lock: Lockstep | null = null;
  paused: number | null = null;
  pauses: [number, number] = [PAUSES, PAUSES];
  onChange: () => void = () => {};
  onStart: (seed: number, delay: number, sides: [SideId, SideId]) => void = () => {};
  onChat: (who: number, s: string) => void = () => {};
  onGone: (why: string, final: boolean) => void = () => {};
  onResume: (r: Resume) => void = () => {};
  onBack: () => void = () => {};
  onPause: (who: number, on: boolean) => void = () => {};
  private early: Wire[] = [];
  private parts: string[] = [];
  private timer: () => void;
  private calm = 0;

  constructor(public link: Link, public me: number, side: SideId) {
    this.sides = me === 0 ? [side, 'city'] : ['grove', side];
    this.timer = this.hook(link);
    link.send({ k: 'pick', side });
    link.send({ k: 'where', g: 0, t: -1 });
  }

  relink(link: Link): void {
    this.timer();
    this.link = link;
    this.live = true;
    this.error = null;
    this.parts = [];
    this.timer = this.hook(link);
    link.send({ k: 'where', g: this.game, t: this.lock ? this.lock.w.tick : -1 });
    this.onChange();
  }

  private hook(link: Link): () => void {
    link.onMessage = (m) => this.take(m);
    link.onClose = () => this.gone('Связь с соперником пропала.', false);
    link.send({ k: 'hi', v: BUILD });
    this.route = null;
    let n = 0;
    return every(1000, () => {
      link.send({ k: 'ping', t: performance.now() });
      if (link.route && n++ % 5 === 0) void link.route().then((r) => (this.route = r), () => {});
    });
  }

  private want(): number {
    return leadFor(this.ping ?? 100, this.jitter);
  }

  private tune(): void {
    const lock = this.lock;
    if (!lock || this.ping === null) return;
    const want = this.want();
    if (want > lock.lead) {
      lock.setLead(want);
      this.calm = 0;
    } else if (want < lock.lead) {
      if (++this.calm >= 5) {
        lock.setLead(lock.lead - 1);
        this.calm = 0;
      }
    } else this.calm = 0;
  }

  private big(m: Wire): void {
    const s = JSON.stringify(m);
    const size = 15000;
    const n = Math.ceil(s.length / size);
    for (let i = 0; i < n; i++) this.link.send({ k: 'part', i, n, s: s.slice(i * size, (i + 1) * size) });
  }

  get other(): number {
    return 1 - this.me;
  }

  pick(side: SideId): void {
    this.sides[this.me] = side;
    this.ready = [false, false];
    this.link.send({ k: 'pick', side });
    this.onChange();
  }

  setReady(on: boolean): void {
    this.ready[this.me] = on;
    this.link.send({ k: 'ready', on });
    this.onChange();
  }

  say(s: string): void {
    const t = s.trim().slice(0, 200);
    if (!t) return;
    this.chat.push({ who: this.me, s: t });
    this.link.send({ k: 'chat', s: t });
    this.onChat(this.me, t);
    this.onChange();
  }

  setPause(on: boolean): boolean {
    if (!this.lock || !this.live) return false;
    if (on) {
      if (this.paused !== null || this.pauses[this.me] <= 0) return false;
      this.pauses[this.me]--;
      this.paused = this.me;
    } else {
      if (this.paused === null) return false;
      this.paused = null;
    }
    this.link.send({ k: 'pause', g: this.game, on });
    this.onPause(this.me, on);
    return true;
  }

  canStart(): boolean {
    return this.me === 0 && this.live && !this.error && this.ready[1] && !this.lock;
  }

  start(): void {
    if (!this.canStart()) return;
    const seed = 1 + Math.floor(Math.random() * SEEDS);
    const delay = this.want();
    this.seed = seed;
    this.delay = delay;
    this.game++;
    this.link.send({ k: 'start', g: this.game, seed, delay, sides: [...this.sides] });
    this.onStart(seed, delay, [...this.sides]);
  }

  begin(w: World, delay: number, report: (c: NetCmd, r: string | null) => void): Lockstep {
    const g = this.game;
    this.paused = null;
    this.pauses = [PAUSES, PAUSES];
    this.calm = 0;
    this.lock = new Lockstep(w, this.me, delay, (m) => (m.k === 'turns' ? this.link.fast?.({ ...m, g }) : this.link.send({ ...m, g })), report);
    for (const m of this.early.splice(0)) if ((m.k === 'turn' || m.k === 'turns' || m.k === 'hash') && m.g === g) this.lock.take(m);
    return this.lock;
  }

  queue(c: NetCmd): void {
    this.lock?.queue(c);
  }

  end(): void {
    this.lock = null;
    this.paused = null;
    this.early = [];
    this.ready = [false, false];
    this.onChange();
  }

  leave(): void {
    if (!this.live) return;
    this.live = false;
    this.timer();
    this.link.send({ k: 'bye' });
    this.link.close();
  }

  private take(m: Wire): void {
    if (!m || typeof m !== 'object') return;
    switch (m.k) {
      case 'hi':
        if (m.v !== BUILD) {
          this.error = 'У вас с соперником разные версии игры. Обновите страницу у обоих.';
          if (this.lock) {
            this.gone(this.error, false);
            return;
          }
        }
        break;
      case 'pick':
        if (isSide(m.side) && !this.lock) {
          if (this.sides[this.other] !== m.side) this.ready = [false, false];
          this.sides[this.other] = m.side;
        }
        break;
      case 'ready':
        if (!this.lock) this.ready[this.other] = m.on === true;
        break;
      case 'chat': {
        const s = String(m.s).slice(0, 200);
        this.chat.push({ who: this.other, s });
        this.onChat(this.other, s);
        break;
      }
      case 'ping':
        this.link.send({ k: 'pong', t: m.t });
        return;
      case 'pong': {
        const rtt = performance.now() - m.t;
        if (!(rtt >= 0 && rtt < 30000)) return;
        if (this.ping === null) this.ping = rtt;
        else {
          this.jitter = this.jitter * 0.75 + Math.abs(rtt - this.ping) * 0.25;
          this.ping = this.ping * 0.7 + rtt * 0.3;
        }
        this.tune();
        break;
      }
      case 'start':
        if (this.me !== 1 || !isSide(m.sides?.[0]) || !isSide(m.sides?.[1])) return;
        this.game = m.g;
        this.sides = [m.sides[0], m.sides[1]];
        this.seed = m.seed;
        this.delay = Math.max(1, Math.min(10, m.delay | 0));
        this.onStart(m.seed, this.delay, this.sides);
        return;
      case 'where':
        if (!this.lock || this.lock.w.over || this.error) return;
        if (m.t < 0) this.sendResume();
        else if (m.g === this.game) this.lock.resend(m.t);
        this.onBack();
        return;
      case 'part':
        if (m.i === 0) this.parts = [];
        if (m.i !== this.parts.length || typeof m.s !== 'string') return;
        this.parts.push(m.s);
        if (this.parts.length === m.n) {
          const whole = this.parts.join('');
          this.parts = [];
          try {
            const inner = JSON.parse(whole) as Wire;
            if (inner.k === 'resume') this.take(inner);
          } catch {
            return;
          }
        }
        return;
      case 'resume': {
        if (this.lock || this.error || (m.seat !== 0 && m.seat !== 1) || !isSide(m.sides?.[0]) || !isSide(m.sides?.[1]) || !Array.isArray(m.got)) return;
        this.me = m.seat;
        this.game = m.g;
        this.seed = m.seed;
        this.delay = Math.max(1, Math.min(10, m.delay | 0));
        this.sides = [m.sides[0], m.sides[1]];
        this.onResume({
          ...m,
          delay: this.delay,
          log: cleanLog(m.log),
          got: [cleanTurns(m.got[0]), cleanTurns(m.got[1])],
          pauses: [Math.max(0, Math.min(PAUSES, m.pauses?.[0] | 0)), Math.max(0, Math.min(PAUSES, m.pauses?.[1] | 0))],
        });
        return;
      }
      case 'turn':
      case 'turns':
      case 'hash':
        if (this.lock && m.g === this.game) this.lock.take(m);
        else if (!this.lock) this.early.push(m);
        return;
      case 'pause':
        if (!this.lock || m.g !== this.game) return;
        if (m.on === true) {
          if (this.paused !== null || this.pauses[this.other] <= 0) return;
          this.pauses[this.other]--;
          this.paused = this.other;
        } else if (this.paused !== null) this.paused = null;
        else return;
        this.onPause(this.other, m.on === true);
        return;
      case 'bye':
        this.gone('Соперник вышел.', true);
        return;
    }
    this.onChange();
  }

  private sendResume(): void {
    const lock = this.lock!;
    const snap = lock.snapshot();
    this.big({ k: 'resume', g: this.game, seed: this.seed, delay: this.delay, sides: [...this.sides], seat: this.other, tick: lock.w.tick, log: lock.w.log, got: snap.got, sent: snap.sent, pauses: [...this.pauses] });
  }

  private gone(why: string, final: boolean): void {
    if (!this.live) return;
    this.live = false;
    this.paused = null;
    this.timer();
    this.link.close();
    this.onGone(why, final);
  }
}
