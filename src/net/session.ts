import type { SideId } from '../sim/types';
import type { World } from '../sim/world';
import { Lockstep } from './lockstep';
import { isSide } from './wire';
import type { Link, NetCmd, Wire } from './wire';

export const PAUSES = 3;

export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

export class Session {
  sides: [SideId, SideId];
  ready: [boolean, boolean] = [false, false];
  ping: number | null = null;
  chat: { who: number; s: string }[] = [];
  error: string | null = null;
  live = true;
  game = 0;
  lock: Lockstep | null = null;
  paused: number | null = null;
  pauses: [number, number] = [PAUSES, PAUSES];
  onChange: () => void = () => {};
  onStart: (seed: number, delay: number, sides: [SideId, SideId]) => void = () => {};
  onChat: (who: number, s: string) => void = () => {};
  onGone: (why: string) => void = () => {};
  onPause: (who: number, on: boolean) => void = () => {};
  private early: Wire[] = [];
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(readonly link: Link, readonly me: 0 | 1, side: SideId) {
    this.sides = me === 0 ? [side, 'city'] : ['grove', side];
    link.onMessage = (m) => this.take(m);
    link.onClose = () => this.gone('Связь с соперником пропала.');
    link.send({ k: 'hi', v: BUILD });
    link.send({ k: 'pick', side });
    this.timer = setInterval(() => link.send({ k: 'ping', t: performance.now() }), 1000);
  }

  get other(): number {
    return 1 - this.me;
  }

  pick(side: SideId): void {
    this.sides[this.me] = side;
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
    const seed = 1 + Math.floor(Math.random() * 9);
    const delay = Math.max(2, Math.min(8, Math.ceil(((this.ping ?? 100) / 2 + 40) / 100) + 1));
    this.game++;
    this.link.send({ k: 'start', g: this.game, seed, delay, sides: [...this.sides] });
    this.onStart(seed, delay, [...this.sides]);
  }

  begin(w: World, delay: number, report: (c: NetCmd, r: string | null) => void): Lockstep {
    const g = this.game;
    this.paused = null;
    this.pauses = [PAUSES, PAUSES];
    this.lock = new Lockstep(w, this.me, delay, (m) => this.link.send({ ...m, g }), report);
    for (const m of this.early.splice(0)) if ((m.k === 'turn' || m.k === 'hash') && m.g === g) this.lock.take(m);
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
    clearInterval(this.timer);
    this.link.send({ k: 'bye' });
    this.link.close();
  }

  private take(m: Wire): void {
    if (!m || typeof m !== 'object') return;
    switch (m.k) {
      case 'hi':
        if (m.v !== BUILD) this.error = 'У вас с соперником разные версии игры. Обновите страницу у обоих.';
        break;
      case 'pick':
        if (isSide(m.side)) this.sides[this.other] = m.side;
        break;
      case 'ready':
        this.ready[this.other] = m.on === true;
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
        this.ping = this.ping === null ? rtt : this.ping * 0.7 + rtt * 0.3;
        break;
      }
      case 'start':
        if (this.me !== 1 || !isSide(m.sides?.[0]) || !isSide(m.sides?.[1])) return;
        this.game = m.g;
        this.sides = [m.sides[0], m.sides[1]];
        this.onStart(m.seed, Math.max(1, Math.min(10, m.delay | 0)), this.sides);
        return;
      case 'turn':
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
        this.gone('Соперник вышел.');
        return;
    }
    this.onChange();
  }

  private gone(why: string): void {
    if (!this.live) return;
    this.live = false;
    clearInterval(this.timer);
    this.link.close();
    this.onGone(why);
  }
}
