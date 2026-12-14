import { describe, expect, it } from 'vitest';
import { skirmish } from '../src/data/missions';
import { atan2, cos, hypot, sin } from '../src/sim/fmath';
import { Lockstep } from '../src/net/lockstep';
import { PAUSES, Session } from '../src/net/session';
import { clean } from '../src/net/wire';
import type { Link, NetCmd, Wire } from '../src/net/wire';
import { Rng } from '../src/sim/rng';
import type { World } from '../src/sim/world';

describe('своя тригонометрия', () => {
  it('совпадает с Math до 1e-12', () => {
    const r = new Rng(3);
    for (let i = 0; i < 20000; i++) {
      const x = r.range(-50, 50);
      const y = r.range(-50, 50);
      expect(Math.abs(sin(x) - Math.sin(x))).toBeLessThan(1e-12);
      expect(Math.abs(cos(x) - Math.cos(x))).toBeLessThan(1e-12);
      expect(Math.abs(atan2(y, x) - Math.atan2(y, x))).toBeLessThan(1e-12);
      expect(Math.abs(hypot(x, y) - Math.hypot(x, y))).toBeLessThan(1e-12);
    }
    expect(atan2(0, 0)).toBe(0);
    expect(atan2(1, 0)).toBeCloseTo(Math.PI / 2, 14);
    expect(atan2(0, -1)).toBeCloseTo(Math.PI, 14);
  });
});

type Peer = { w: World; lock: Lockstep; inbox: { at: number; m: Wire }[]; errs: string[] };

const pair = (seed: number, delay: number, lag: (r: Rng) => number) => {
  const r = new Rng(seed * 13);
  let now = 0;
  const peers: Peer[] = [];
  for (const me of [0, 1]) {
    const { w } = skirmish('grove', 'circus', 1, seed, false, true);
    w.me = me;
    const p: Peer = { w, lock: null!, inbox: [], errs: [] };
    p.lock = new Lockstep(w, me, delay, (m) => peers[1 - me].inbox.push({ at: now + lag(r), m: m as Wire }), (_c, e) => e && p.errs.push(e));
    peers.push(p);
  }
  const pump = (speed: [number, number]) => {
    now++;
    for (const [i, p] of peers.entries()) {
      for (const x of p.inbox.filter((q) => q.at <= now)) p.lock.take(x.m);
      p.inbox = p.inbox.filter((q) => q.at > now);
      for (let k = 0; k < speed[i]; k++) {
        if (!p.lock.step()) break;
        p.w.events.length = 0;
      }
    }
  };
  return { peers, pump, r };
};

const orders = (p: Peer, r: Rng): NetCmd | null => {
  const mine = p.w.list.filter((e) => !e.dead && e.owner === p.w.me);
  const hall = mine.find((e) => e.isBuilding);
  const units = mine.filter((e) => e.isUnit);
  const roll = r.int(4);
  if (roll === 0 && hall) return { t: 'train', id: hall.id, def: hall.def.trains?.[0] };
  if (roll === 1 && units.length) return { t: 'amove', ids: units.slice(0, 3).map((e) => e.id), x: 42, y: 42 };
  if (roll === 2 && units.length) return { t: 'smart', ids: [units[0].id], x: r.range(10, 74), y: r.range(10, 74) };
  return null;
};

describe('шаговая синхронизация', () => {
  it('два мира с задержками и разной скоростью остаются одинаковыми', () => {
    const { peers, pump, r } = pair(4, 2, (q) => 1 + q.int(6));
    while (Math.min(peers[0].w.tick, peers[1].w.tick) < 3000) {
      for (const p of peers) if (r.next() < 0.05) {
        const c = orders(p, r);
        if (c) p.lock.queue(c);
      }
      pump([r.int(3), r.int(3)]);
    }
    for (let i = 0; i < 40; i++) pump([0, 0]);
    expect(peers[0].lock.desync).toBeNull();
    expect(peers[1].lock.desync).toBeNull();
    const a = peers[0].w;
    const b = peers[1].w;
    while (a.tick < b.tick) pump([1, 0]);
    while (b.tick < a.tick) pump([0, 1]);
    expect(a.tick).toBe(b.tick);
    expect(a.digest()).toBe(b.digest());
    expect(a.log.length).toBeGreaterThan(20);
    expect(a.log.length).toBe(b.log.length);
  });

  it('без чужого шага мир ждёт', () => {
    const { peers, pump } = pair(2, 2, () => 1e9);
    for (let i = 0; i < 50; i++) pump([1, 1]);
    expect(peers[0].w.tick).toBe(4);
    expect(peers[1].w.tick).toBe(4);
  });

  it('сдача заканчивает бой у обоих', () => {
    const { peers, pump } = pair(5, 2, () => 2);
    for (let i = 0; i < 100; i++) pump([1, 1]);
    peers[1].lock.queue({ t: 'yield' });
    for (let i = 0; i < 100; i++) pump([1, 1]);
    expect(peers[0].w.over).toBe('win');
    expect(peers[1].w.over).toBe('win');
    expect(peers[0].w.tick).toBe(peers[1].w.tick);
  });

  it('расхождение замечается', () => {
    const { peers, pump } = pair(6, 2, () => 1);
    for (let i = 0; i < 50; i++) pump([1, 1]);
    peers[1].w.players[0].kuk += 5;
    for (let i = 0; i < 60; i++) pump([1, 1]);
    expect(peers[0].lock.desync ?? peers[1].lock.desync).not.toBeNull();
  });

  it('чужие команды проходят через фильтр', () => {
    expect(clean({ t: 'rm -rf' })).toBeNull();
    expect(clean(null)).toBeNull();
    expect(clean({ t: 'move', ids: [1, 'x', 2], x: NaN, y: 3, o: 0, evil: 1 })).toEqual({ t: 'move', ids: [1, 2], y: 3 });
  });

  it('сторона соперника — живой игрок, а не компьютер', () => {
    const { w } = skirmish('grove', 'city', 2, 3, false, true);
    expect(w.ais.length).toBe(0);
    expect(w.players[1].manual).toBe(true);
    expect(w.diff).toBe(1);
  });
});

describe('общая пауза', () => {
  const sessions = () => {
    const links: Link[] = [0, 1].map((i) => ({
      send: (m: Wire) => links[1 - i].onMessage(JSON.parse(JSON.stringify(m))),
      onMessage: () => {},
      onClose: () => {},
      close: () => {},
    }));
    const a = new Session(links[0], 0, 'grove');
    const b = new Session(links[1], 1, 'city');
    const seen: string[] = [];
    a.onPause = (who, on) => seen.push(`a${who}${on ? '+' : '-'}`);
    b.onPause = (who, on) => seen.push(`b${who}${on ? '+' : '-'}`);
    for (const s of [a, b]) {
      const { w } = skirmish('grove', 'city', 1, 3, false, true);
      s.game = 1;
      s.begin(w, 2, () => {});
    }
    return { a, b, seen, stop: () => [a, b].forEach((s) => s.leave()) };
  };

  it('ставит и снимает паузу у обоих, снять может любой', () => {
    const { a, b, seen, stop } = sessions();
    expect(b.setPause(true)).toBe(true);
    expect(a.paused).toBe(1);
    expect(b.paused).toBe(1);
    expect(a.setPause(true)).toBe(false);
    expect(a.setPause(false)).toBe(true);
    expect(a.paused).toBeNull();
    expect(b.paused).toBeNull();
    expect(a.pauses).toEqual([PAUSES, PAUSES - 1]);
    expect(b.pauses).toEqual([PAUSES, PAUSES - 1]);
    expect(seen.sort()).toEqual(['a0-', 'a1+', 'b0-', 'b1+']);
    stop();
  });

  it('у каждого ограниченное число пауз', () => {
    const { a, b, stop } = sessions();
    for (let i = 0; i < PAUSES; i++) {
      expect(a.setPause(true)).toBe(true);
      expect(b.setPause(false)).toBe(true);
    }
    expect(a.setPause(true)).toBe(false);
    expect(b.paused).toBeNull();
    expect(b.setPause(true)).toBe(true);
    stop();
  });
});
