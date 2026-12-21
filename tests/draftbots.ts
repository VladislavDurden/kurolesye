import { Ai } from '../src/sim/ai';
import type { Entity } from '../src/sim/entity';
import type { Mission } from '../src/sim/mission';
import { FOE, HUMAN } from '../src/sim/types';

export type S = Record<string, number>;
export type Bot = (m: Mission, s: S) => void;
export type Pt = [number, number];

const TRIO = ['myasochka', 'parmezanna', 'artem'];
export const dist = (e: Entity, x: number, y: number): number => Math.hypot(e.x - x, e.y - y);
export const army = (m: Mission): Entity[] => m.w.mine(HUMAN).filter((e) => e.isUnit && !e.def.worker && e.def.attack && !e.passive);
export const lead = (m: Mission): Entity | undefined => TRIO.map((id) => m.hero(id)).find((e) => !!e);
const brains = new WeakMap<Mission, Ai>();
const magic = (m: Mission): void => {
  let a = brains.get(m);
  if (!a) brains.set(m, (a = new Ai(m.w, HUMAN, { level: 1 })));
  for (const h of army(m)) (a as unknown as { magic(e: Entity): void }).magic(h);
};
export const danger = (m: Mission, x: number, y: number, r: number): Entity[] =>
  m.w.list.filter((e) => !e.dead && e.isUnit && !e.passive && !e.kok && m.w.hostile(HUMAN, e.owner) && dist(e, x, y) < r).sort((a, b) => dist(a, x, y) - dist(b, x, y));

export const walk = (m: Mission, s: S, pts: Pt[], skip: string[] = [], sight = 8): boolean => {
  magic(m);
  const t = lead(m);
  if (!t) return false;
  s.i ??= 0;
  const us = army(m).filter((e) => !skip.includes(e.tag) && !skip.includes(e.def.id));
  const foe = danger(m, t.x, t.y, sight)[0];
  if (foe) {
    const free = us.filter((e) => !e.target);
    if (free.length) m.w.move(free.map((e) => e.id), foe.x, foe.y, true);
    return false;
  }
  const [x, y] = pts[Math.min(s.i, pts.length - 1)];
  if (dist(t, x, y) < 1.8) {
    if (s.i < pts.length - 1) s.i++;
    else return true;
  }
  const slow = us.filter((e) => dist(e, t.x, t.y) > 7).length > us.length / 3;
  m.w.move(us.filter((e) => !slow || e !== t).map((e) => e.id), slow ? t.x : x, slow ? t.y : y, true);
  return false;
};

const guard = (m: Mission, x: number, y: number, r: number): void => {
  magic(m);
  const foe = danger(m, x, y, r)[0];
  const free = army(m).filter((e) => !e.target);
  if (!free.length) return;
  if (foe) m.w.move(free.map((e) => e.id), foe.x, foe.y, true);
  else for (const e of free) if (dist(e, x, y) > 6) m.w.move([e.id], x, y, true);
};

const go = (m: Mission, id: string, pts: Pt[], s: S): void => {
  const t = m.hero(id);
  if (!t) return;
  s.i ??= 0;
  if (dist(t, ...pts[Math.min(s.i, pts.length - 1)]) < 1.3 && s.i < pts.length - 1) s.i++;
  m.w.move([t.id], ...pts[Math.min(s.i, pts.length - 1)], false);
};

const eco = (m: Mission, s: S): void => {
  if (s.ai) return;
  s.ai = 1;
  m.w.ais.push(new Ai(m.w, HUMAN, { level: 1, peaceful: true }));
};

const SPOTS: Pt[] = [[13.5, 42.5], [40.5, 54.5], [67.5, 42.5]];

export const bots: Record<string, Bot> = {
  p1(m, s) {
    const t = m.hero('myasochka');
    const z = m.w.tagged('zhulya')[0];
    if (!t) return;
    if (m.vars.front > 0) {
      const road: Pt[] = [[30, 22], [40, 30], [46, 39]];
      go(m, 'myasochka', road, s);
      if (z) m.w.move([z.id], ...road[Math.min(2, s.i)], false);
      return;
    }
    const bad = m.w.tagged('thief').sort((a, b) => (a.target ? 0 : 9) + dist(a, t.x, t.y) - (b.target ? 0 : 9) - dist(b, t.x, t.y))[0];
    if (!bad) return m.w.move([t.id], 29, 19, false);
    if (dist(bad, t.x, t.y) < 3.2) m.w.useAbility(t, 'snort', t.x, t.y, 0);
    m.w.move([t.id], bad.x, bad.y, false);
  },
  p2(m, s) {
    const a = m.hero('artem');
    if (!a) return;
    magic(m);
    if (m.vars.run) {
      const f = danger(m, a.x, a.y, 7)[0];
      if (f) m.w.useAbility(a, 'blot', f.x, f.y, 0);
      if (!s.r) {
        s.r = 1;
        s.i = 0;
      }
      return go(m, 'artem', [[39, 18], [38, 32], [27, 32], [27, 42], [15, 42], [8, 46]], s);
    }
    const foe = danger(m, a.x, a.y, 6)[0];
    if (foe) {
      if (!a.target) m.w.move([a.id], foe.x, foe.y, true);
      return;
    }
    if (a.hp < a.maxHp * 0.5) return m.w.halt(a);
    if (m.vars.pass >= 3) return;
    const pts: Pt[][] = [[[17.5, 42]], [[27, 42], [27, 33], [28.5, 32]], [[38, 32], [39, 20], [41.5, 18]]];
    if (s.p !== m.vars.pass) {
      s.p = m.vars.pass;
      s.i = 0;
    }
    go(m, 'artem', pts[m.vars.pass], s);
  },
  p3: (m) => guard(m, 32, 35, 15),
  p4(m) {
    const k = m.w.tagged('kareta')[0];
    if (!k) return;
    if (!m.was('meet')) return m.w.move(army(m).map((e) => e.id), 17, 24, false);
    guard(m, k.x, k.y, 9);
    if (!danger(m, k.x, k.y, 9).length) m.w.move(army(m).filter((e) => dist(e, k.x, k.y) > 3).map((e) => e.id), k.x, k.y, false);
  },
  p5(m, s) {
    eco(m, s);
    magic(m);
    const us = army(m);
    const home = danger(m, 16, 53, 15)[0];
    if (home) return m.w.move(us.filter((e) => !e.target).map((e) => e.id), home.x, home.y, true);
    if (us.length > 14) s.go = 1;
    if (us.length < 7) s.go = 0;
    const d = m.w.mine(FOE, 'dymar').sort((a, b) => dist(a, 40, 30) - dist(b, 40, 30))[0];
    const free = us.filter((e) => !e.target);
    if (s.go && d) m.w.move(free.map((e) => e.id), d.x, d.y, true);
    else for (const e of free) if (dist(e, 21, 50) > 5) m.w.move([e.id], 21, 50, true);
  },
  p6(m, s) {
    if (m.vars.out) {
      if (!s.o) {
        s.o = 1;
        s.i = 0;
      }
      walk(m, s, [[66, 20], [68, 30], [68, 38], [68, 47]], ['bro1']);
      const b = m.w.tagged('bro1')[0];
      const t = lead(m);
      if (b && t) m.w.move([b.id], t.x, t.y, false);
      return;
    }
    if (m.was('kub')) return guard(m, 65, 16, 12);
    walk(m, s, [[22, 44], [34, 38], [44, 30], [54, 20], [65, 15]]);
  },
  p7(m) {
    magic(m);
    const spot = m.w.tagged('spot')[0];
    const need = m.vars.need >= 0 ? TRIO[m.vars.need] : '';
    const d = spot && (need ? m.hero(need) : lead(m));
    if (d) m.w.move([d.id], spot.x, spot.y, false);
    for (const e of army(m)) {
      if (e === d || e.target) continue;
      const f = danger(m, 23, 25, 16)[0];
      m.w.move([e.id], f?.x ?? 23.5, f?.y ?? 27, true);
    }
  },
  p8(m, s) {
    if (m.w.tagged('love').length) return guard(m, 34, 27, 30);
    if (m.was('ten')) return guard(m, 34, 30, 8);
    const left = m.w.list.filter((e) => !e.dead && e.def.id === 'polip' && e.tag !== 'home');
    const led = left.filter((e) => e.tag === 'led');
    const t = lead(m);
    if (!t) return;
    if (danger(m, t.x, t.y, 9).length) return void walk(m, s, [[t.x, t.y]], [], 9);
    s.back = led.length >= 3 || (led.length && (s.back || led.length === left.length)) ? 1 : 0;
    const to = s.back ? [34, 27] : (() => {
      const n = left.filter((e) => e.tag !== 'led').sort((a, b) => dist(a, t.x, t.y) - dist(b, t.x, t.y))[0];
      return n ? [n.x, n.y] : [34, 27];
    })();
    magic(m);
    m.w.move(army(m).filter((e) => !e.target).map((e) => e.id), to[0], to[1], false);
  },
  p9(m) {
    magic(m);
    const us = army(m);
    const used = new Set<number>();
    const send = (x: number, y: number, attack: boolean, n: number, id = 0): void => {
      const best = us.filter((e) => !used.has(e.id)).sort((a, b) => dist(a, x, y) - dist(b, x, y)).slice(0, n);
      for (const e of best) {
        used.add(e.id);
        if (id && attack) m.w.give(e, { t: 'attack', id });
        else m.w.move([e.id], x, y, attack);
      }
    };
    for (let i = 0; i < m.vars.n; i++)
      if (m.vars[`s${i}`] === 2) {
        const b = m.w.tagged(`book${i}`)[0];
        if (b) send(b.x, b.y, false, 1);
      }
    for (const e of m.w.tagged('thief').sort((a, b) => (m.vars[`w${b.id}`] ?? 0) - (m.vars[`w${a.id}`] ?? 0)).slice(0, 5)) send(e.x, e.y, true, 2, e.id);
    const f = danger(m, 30, 25, 27)[0];
    for (const e of us) if (!used.has(e.id) && !e.target) m.w.move([e.id], f?.x ?? 30, f?.y ?? 26, true);
  },
  p10(m) {
    const b = m.w.tagged('botva')[0];
    if (!b) return;
    magic(m);
    for (const e of army(m)) if (!e.target && dist(e, b.x, 20) > 3.5) m.w.move([e.id], b.x - 1, 20, true);
  },
  p11(m) {
    magic(m);
    SPOTS.forEach(([x, y], i) => {
      const b = m.w.tagged(`bro${i}`)[0];
      if (b && dist(b, x, y) > 2.6 && !b.target) m.w.move([b.id], x, y, false);
    });
    army(m).filter((e) => !e.tag.startsWith('bro')).forEach((e, i) => {
      const [x, y] = SPOTS[i % 3];
      const f = danger(m, x, y, 9)[0];
      if (e.target) return;
      if (f) m.w.move([e.id], f.x, f.y, true);
      else if (dist(e, x, y) > 4) m.w.move([e.id], x, y, true);
    });
  },
  p12(m, s) {
    const t = lead(m);
    if (!t) return;
    const step = s.step ?? 0;
    const legs: { to: Pt; ok: () => boolean }[] = [
      { to: [18, 56.7], ok: () => t.x > 30 },
      { to: [46, 59.7], ok: () => t.x > 58 },
      { to: [74, 59.7], ok: () => t.y < 30 && m.was('d') && !!m.was('dd') },
      { to: [69, 14], ok: () => m.was('open') },
      { to: [76, 18.7], ok: () => t.x > 80 && t.y > 27 },
      { to: [86, 38], ok: () => false },
    ];
    if (legs[step].ok()) {
      s.step = step + 1;
      return;
    }
    if (step === 2 && !m.was('dd')) return void walk(m, { i: 0 }, [[69, 62]], [], 14);
    if (step === 3 && !m.was('e')) return void walk(m, { i: 0 }, [[69, 15]], [], 14);
    walk(m, { i: 0 }, [legs[step].to], [], step === 5 ? 14 : 9);
  },
  p13(m, s) {
    eco(m, s);
    guard(m, 30, 37, 20);
  },
  p14(m, s) {
    if (m.was('fin')) return;
    if (m.was('near')) return guard(m, 67, 19, 16);
    walk(m, s, [[24, 50], [30, 39], [46, 40], [54, 28], [64, 22]], ['grigoriy']);
  },
  son(m) {
    const t = m.hero('myasochka');
    if (!t) return;
    const c = m.w.tagged('cake').sort((a, b) => dist(a, t.x, t.y) - dist(b, t.x, t.y))[0];
    if (c) m.w.move([t.id], c.x, c.y, false);
  },
};

const LAMPS: Pt[] = [[23.5, 24.5], [40.5, 24.5], [23.5, 41.5], [40.5, 41.5]];
export const errands: Record<string, Bot> = {
  p1(m, s) {
    bots.p1(m, s);
    const t = m.hero('myasochka');
    const z = m.w.tagged('zhulya')[0];
    if (!t || !z || m.vars.front > 0) return;
    const f = m.w.tagged('thief').sort((a, b) => dist(b, t.x, t.y) - dist(a, t.x, t.y))[0];
    m.w.move([z.id], f?.x ?? 30, f?.y ?? 20, true);
  },
  p3(m, s) {
    bots.p3(m, s);
    const c = m.w.first(HUMAN, 'chenya');
    if (!c || c.orders.length || danger(m, 32, 33, 14).length) return;
    const gap = LAMPS.find(([x, y]) => !m.w.mine(HUMAN, 'lampa').some((e) => dist(e, x, y) < 2));
    if (gap) m.w.buildAt(c, 'lampa', ...gap);
  },
  p2(m, s) {
    const a = m.hero('artem');
    if (!a || m.vars.run) return bots.p2(m, s);
    const left = m.w.tagged('page').filter((e) => m.vars.pass > (e.x > 45 || (e.x > 24 && e.y < 20) ? 1 : 0) && (m.vars.pass > 0));
    const q = left.sort((x, y) => dist(x, a.x, a.y) - dist(y, a.x, a.y))[0];
    magic(m);
    const foe = danger(m, a.x, a.y, 6)[0];
    if (!q || foe) return bots.p2(m, s);
    if (a.hp > a.maxHp * 0.6) m.w.move([a.id], q.x, q.y, false);
  },
  p4(m, s) {
    const t = m.hero('myasochka');
    const pet = m.w.tagged('petka')[0];
    if (!t || !pet || m.side !== 'open' || m.vars.leg !== 4 || danger(m, t.x, t.y, 9).length) return bots.p4(m, s);
    if (!m.was('petka') || dist(t, pet.x, pet.y) > 5) m.w.move([t.id], pet.x, pet.y, false);
    else m.w.move([t.id], 50, t.y > 34 ? 32 : 9, false);
  },
  p5(m, s) {
    bots.p5(m, s);
    const t = m.hero('myasochka');
    if (!t || danger(m, t.x, t.y, 8).length) return;
    const z = m.w.tagged('sleepy').sort((a, b) => dist(a, t.x, t.y) - dist(b, t.x, t.y))[0];
    if (z && m.time > 60) m.w.move([t.id], z.x, z.y, false);
  },
};
