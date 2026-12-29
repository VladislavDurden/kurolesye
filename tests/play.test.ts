import { describe, expect, it } from 'vitest';
import { BONUS, MISSIONS } from '../src/data/missions';
import { BANTER, KAZIMIR, lateBarks } from '../src/data/banter';
import { CAST } from '../src/data/cast';
import { BETWEEN } from '../src/data/missions/between';
import { fates } from '../src/data/missions/c';
import { UNITS } from '../src/data/units';
import { VOICES } from '../src/data/voices';
import { record } from '../src/save';
import type { Save } from '../src/save';
import { Ai } from '../src/sim/ai';
import type { Entity } from '../src/sim/entity';
import { Mission } from '../src/sim/mission';
import type { Flags, MissionDef } from '../src/sim/mission';
import { CALM, HUMAN, WILD } from '../src/sim/types';

const log = (...a: unknown[]): void => console.log(a.join(' '));

type Bot = (m: Mission, s: Record<string, number>) => void;

const force = (m: Mission): Entity[] => m.w.mine(HUMAN).filter((e) => e.isUnit && !e.def.worker && !e.auto && e.def.attack && !e.passive && !e.has('swim'));
const march = (m: Mission, x: number, y: number, us = force(m)): void => {
  const free = us.filter((e) => !e.target && (!e.orders.length || m.w.tick % 100 < 20) && Math.hypot(e.x - x, e.y - y) > 2);
  if (free.length) m.w.move(free.map((e) => e.id), x, y, true);
};
const cast = (m: Mission): void => {
  for (const h of force(m)) (m.vars, caster(m, h));
};
const casters = new WeakMap<Mission, Ai>();
const caster = (m: Mission, h: Entity): void => {
  let a = casters.get(m);
  if (!a) casters.set(m, (a = new Ai(m.w, HUMAN, { level: 1 })));
  (a as unknown as { magic(e: Entity): void }).magic(h);
};
const route = (m: Mission, s: Record<string, number>, pts: [number, number][], lead: string, gap = 2.2): void => {
  s.i ??= 0;
  const l = m.hero(lead);
  if (!l || s.i >= pts.length) return;
  const us = force(m);
  const [x, y] = pts[s.i];
  const calm = !us.some((e) => e.target);
  if (Math.hypot(l.x - x, l.y - y) < gap && calm && us.every((e) => Math.hypot(e.x - l.x, e.y - l.y) < 7 || e === l || (s.wait ?? 0) > 14)) {
    s.i++;
    s.wait = 0;
    return;
  }
  s.wait = (s.wait ?? 0) + 1;
  march(m, x, y, us);
  cast(m);
};
const foe = (m: Mission, o: (e: Entity) => boolean): Entity | undefined => {
  const us = force(m);
  const cx = us.reduce((q, e) => q + e.x, 0) / (us.length || 1);
  const cy = us.reduce((q, e) => q + e.y, 0) / (us.length || 1);
  return m.w.list.filter((e) => !e.dead && !e.kok && m.w.hostile(HUMAN, e.owner) && o(e)).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
};
const econ = (m: Mission, s: Record<string, number>, peaceful = true, first = 60): void => {
  if (s.econ) return;
  s.econ = 1;
  m.w.ais.push(new Ai(m.w, HUMAN, { level: 1, peaceful, first }));
};
const hire = (m: Mission): void => {
  for (const b of m.w.list.filter((e) => e.kok === 2 && !e.has('boss'))) {
    const u = force(m).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0];
    if (u && m.w.players[HUMAN].kuk >= 40) m.w.smart(HUMAN, [u.id], b.x, b.y, b.id, false);
  }
};

const bots: Record<string, Bot> = {
  m1(m, s) {
    const pts: [number, number][] = [[8, 34], [14.5, 30], [20, 31], [25, 28.5], [32.5, 19.5], [37.5, 18.5], [42, 17], [49.5, 13.5]];
    const a = m.hero();
    if (!a) return;
    s.i ??= 0;
    const go = (x: number, y: number) => m.w.move(m.w.mine(HUMAN).map((e) => e.id), x, y, false);
    if (!m.was('heard')) {
      const p = pts[Math.min(s.i, pts.length - 1)];
      if (Math.hypot(a.x - p[0], a.y - p[1]) < 0.9 && s.i < pts.length - 1) {
        if (m.w.tick % 90 < 20) s.i++;
        else return;
      }
      go(...pts[s.i]);
      return;
    }
    if (!m.was('found')) {
      const [x, y] = a.y < 24 ? [53.5, 28.5] : a.y < 31 ? [53, 34] : [54, 38];
      const dew = m.w.grid.at(a.x, a.y) === 5;
      if (a.y < 24 || !dew || m.w.tick % 90 < 20) go(x, y);
      return;
    }
    const back: [number, number][] = [[46, 36], [38, 40], [28, 42], [25, 43]];
    s.j ??= 0;
    const p = back[s.j];
    if (Math.hypot(a.x - p[0], a.y - p[1]) < 1.5 && s.j < 3) s.j++;
    go(...back[s.j]);
  },
  m2(m, s) {
    econ(m, s);
    cast(m);
    if (!m.was('arep')) return;
    hire(m);
    const n = force(m).length;
    if (!s.boss && n < (m.was('boss') ? 12 : 8)) return;
    if (m.was('boss')) {
      s.boss = 1;
      return march(m, 57, 13.5);
    }
    const f = foe(m, (e) => e.def.id.startsWith('bobyl'));
    if (f) march(m, f.x, f.y);
  },
  m3(m, s) {
    const sk = m.hero('skripach');
    if (sk && m.w.list.some((e) => e.def.id === 'frog' && Math.hypot(e.x - sk.x, e.y - sk.y) < 8)) m.w.useAbility(sk, 'bow', sk.x, sk.y, 0);
    route(m, s, [[16, 22], [24, 28], [34, 26], [38, 12], [38, 9.5], [35, 22], [44, 20], [54, 24], [66, 22], [72, 20], [76, 18], [85, 22]], 'vtoroy');
  },
  m4(m, s) {
    econ(m, s);
    cast(m);
    const t = m.w.tagged('edgar')[0] ?? m.w.tagged('cart').sort((a, b) => a.x - b.x)[0];
    if (!t) {
      if (m.w.tick % 100 < 20) march(m, 26, 33);
      return;
    }
    const x = m.was('edgar') ? t.x : Math.max(8, Math.min(36, t.x - 6));
    const us = force(m);
    m.w.move(us.filter((e) => !e.target).map((e) => e.id), x, t.y, true);
    if (Math.hypot(t.x - 26, t.y - 33) < 24)
      for (const e of us) if (Math.hypot(e.x - t.x, e.y - t.y) < 9) m.w.smart(HUMAN, [e.id], t.x, t.y, t.id, false);
  },
  m5: (m, s) => econ(m, s, false, 240),
  m6: (m, s) => econ(m, s, false, 200),
  m7(m, s) {
    if (!m.was('cage')) route(m, s, [[18, 46], [30, 45], [26, 38], [34, 34], [44, 24], [53, 16], [56, 13.5]], 'fantas', 3);
    else {
      const e = m.hero('edgar');
      const us = force(m);
      if (!e) return;
      const near = us.some((q) => q.target && Math.hypot(q.x - e.x, q.y - e.y) < 12);
      march(m, 10, 54, us.filter((q) => q !== e));
      if (!near) m.w.move([e.id], 10, 54, false);
      cast(m);
    }
  },
  m8(m, s) {
    if (!m.was('fil')) return route(m, s, [[18, 30], [20, 18], [31, 14], [38, 15], [46, 18]], 'akaky');
    const g = m.w.first(HUMAN, 'gosha');
    if (g && !m.was('open')) return void m.w.move([g.id], 64.5, 30, false);
    const f = m.was('open') ? foe(m, (e) => e.owner === 1) : foe(m, () => true);
    if (f) march(m, f.x, f.y);
    cast(m);
  },
  m9: (m, s) => econ(m, s),
  m10(m, s) {
    econ(m, s);
    cast(m);
    if (!s.go && (force(m).length < 24 && m.time < 420)) return;
    s.go = 1;
    const f = foe(m, (e) => !e.safe);
    if (f) march(m, f.x, f.y);
  },
  club(m, s) {
    const pts: [number, number][] = [[12, 33], [18, 28], [24, 21.5], [30, 16], [36, 8], [50, 8]];
    s.i ??= 0;
    const e = m.w.first(HUMAN, 'evgen')!;
    const [x, y] = pts[s.i];
    const guards = m.w.list.filter((v) => v.def.id === 'vyshib');
    const risky = guards.some((v) => {
      const dx = e.x - v.x;
      const dy = e.y - v.y;
      return Math.hypot(dx, dy) < 2.2 || (Math.hypot(dx, dy) < 6 && (v.x - v.px) * dx + (v.y - v.py) * dy > 0);
    });
    if (Math.hypot(e.x - x, e.y - y) < 0.8) {
      if (!risky && m.vars.red < 10) s.i = Math.min(s.i + 1, pts.length - 1);
      return;
    }
    if (!e.orders.length) m.w.move([e.id], x, y, false);
  },
};

const play = (d: MissionDef, o: { flags?: Flags; diff?: number; spoons?: number; picks?: number[]; idle?: boolean; max?: number } = {}): { m: Mission; over: string | null; text: string; sec: number } => {
  const m = new Mission(d, o.flags ?? {}, o.spoons ?? 0, o.diff ?? 1);
  const s: Record<string, number> = {};
  const picks = [...(o.picks ?? [])];
  let text = '';
  const max = (o.max ?? 1500) * 20;
  while (!m.w.over && m.w.tick < max) {
    m.w.step();
    for (const e of m.w.events.splice(0)) if (e.t === 'over') text = e.text;
    if (m.choice) m.pick(picks.shift() ?? 0);
    if (!o.idle && m.w.tick % 20 === 0) bots[d.id](m, s);
  }
  return { m, over: m.w.over, text, sec: Math.round(m.w.tick / 20) };
};

const PRE: Flags = { arepych: 'george', kazna: 'circus', medal: 'spared', answer: 'beside' };
const DARK: Flags = { arepych: 'hunter', kazna: 'self', medal: 'taken', answer: 'order' };
const GIFTS: Flags = Object.fromEntries(MISSIONS.map((d) => [`t_${d.id}`, true]));
const show = (d: MissionDef, r: ReturnType<typeof play>): void => console.log(d.id, r.over, `${r.sec} с`, r.text, '|', [...r.m.fired].join(','), '| войско', force(r.m).length, '| поручение', r.m.side);

describe('миссии проходимы', () => {
  for (const d of [...MISSIONS, BONUS])
    it(`${d.id} «${d.title}»: победа`, () => {
      const r = play(d, { flags: PRE });
      show(d, r);
      expect(r.over).toBe('win');
    }, 60000);

  for (const d of MISSIONS)
    it(`${d.id}: победа на лёгкой сложности с плохими решениями`, () => {
      const r = play(d, { flags: DARK, diff: 0, picks: [1, 1, 2] });
      show(d, r);
      expect(r.over).toBe('win');
    }, 60000);
});

describe('миссии проигрываются', () => {
  const can: Record<string, (m: Mission) => void> = {
    m1: (m) => m.w.move([m.hero()?.id ?? 0], 20, 26, false),
    m8: (m) => m.w.take(m.hero() as Entity, null),
    club: (m) => m.w.move([m.w.first(HUMAN, 'evgen')!.id], 15, 34, false),
  };
  for (const d of [...MISSIONS, BONUS])
    it(`${d.id}: поражение`, () => {
      const old = bots[d.id];
      bots[d.id] = can[d.id] ? (m) => can[d.id](m) : d.id === 'm2' || d.id === 'm6' || d.id === 'm9' ? (m) => m.w.tick > 200 && m.w.mine(HUMAN).filter((e) => e.isUnit).forEach((e) => m.w.take(e, null)) : d.id === 'm10' ? (m) => m.w.mine(HUMAN).filter((e) => e.isUnit).forEach((e) => m.w.take(e, null)) : () => undefined;
      const r = play(d, { flags: PRE, max: 2400 });
      bots[d.id] = old;
      show(d, r);
      expect(r.over).toBe('lose');
    }, 60000);
});

describe('концовки', () => {
  const end = (flags: Flags, spoons: number): string => {
    const m = new Mission(MISSIONS[9], flags, spoons, 0);
    const o = m.w.tagged('osmagr')[0];
    for (let i = 0; i < 40; i++) m.w.step();
    o.hp = 50;
    for (let i = 0; i < 20 * 20 && !m.w.over; i++) m.w.step();
    expect(m.w.over).toBe('win');
    expect(m.ending!.text.length).toBeGreaterThan(2);
    return m.flags.ending as string;
  };
  it('«Вычеркнуть» по умолчанию', () => expect(end({}, 0)).toBe('erase'));
  it('«Вторая половинка» за доброту и ложки', () => expect(end(PRE, 8)).toBe('pair'));
  it('«Правильный мир» за жадность и порядок', () => expect(end(DARK, 10)).toBe('order'));
});

describe('поручения', () => {
  it('у каждой из десяти миссий есть поручение, в начале оно открыто', () => {
    for (const d of MISSIONS) {
      const m = new Mission(d, {}, 0, 1);
      expect(d.side?.gift.length).toBeGreaterThan(10);
      expect(m.side).toBe('open');
      m.done('side');
      expect(m.side).toBe('open');
    }
  });

  for (const d of MISSIONS)
    it(`${d.id}: победа со всеми наградами за поручения`, () => {
      const r = play(d, { flags: { ...PRE, ...GIFTS } });
      show(d, r);
      expect(r.over).toBe('win');
    }, 60000);

  it('m1: пять светлячков засчитывают поручение и оставляют флаг', () => {
    const m = new Mission(MISSIONS[0], {}, 0, 1);
    const a = m.hero()!;
    for (const f of m.w.list.filter((e) => e.def.id === 'firefly')) {
      a.x = f.x;
      a.y = f.y;
      for (let i = 0; i < 8; i++) m.w.step();
    }
    expect(m.side).toBe('done');
    expect(m.flags.t_m1).toBe(true);
  });

  it('m6: сорванный отчёт Града засчитывает поручение', () => {
    const m = new Mission(MISSIONS[5], {}, 0, 1);
    for (let i = 0; i < 20 * 130 && m.side === 'open'; i++) {
      m.w.step();
      if (m.choice) m.pick(0);
      for (const e of m.w.mine(1, 'batrakan')) if (e.orders[0]?.t === 'paper') m.w.take(e, null);
    }
    expect(m.side).toBe('done');
    expect(m.was('broke')).toBe(true);
  });

  it('m8: блестящая вилка приводит к Желейному князю', () => {
    const m = new Mission(MISSIONS[7], PRE, 0, 1);
    for (const e of m.w.list.filter((q) => q.owner === WILD && Math.hypot(q.x - 33, q.y - 30) < 7)) m.w.take(e, null, true);
    const a = m.hero()!;
    a.x = 32.5;
    a.y = 29.5;
    for (let i = 0; i < 20; i++) m.w.step();
    expect(m.side).toBe('done');
    expect(m.w.first(HUMAN, 'zhele')).toBeTruthy();
  });

  it('награды приходят в следующие миссии', () => {
    const count = (d: MissionDef, flags: Flags, owner: number, id: string): number => new Mission(d, flags, 0, 1).w.mine(owner, id).length;
    expect(count(MISSIONS[2], GIFTS, HUMAN, 'bobylb') - count(MISSIONS[2], {}, HUMAN, 'bobylb')).toBe(2);
    expect(count(MISSIONS[3], GIFTS, HUMAN, 'patsanoid') - count(MISSIONS[3], {}, HUMAN, 'patsanoid')).toBe(2);
    expect(count(MISSIONS[5], {}, 1, 'klerk') - count(MISSIONS[5], GIFTS, 1, 'klerk')).toBe(2);
    expect(count(MISSIONS[8], GIFTS, HUMAN, 'batrakan')).toBe(3);
    expect(new Mission(MISSIONS[8], GIFTS, 0, 1).w.players[HUMAN].kuk - new Mission(MISSIONS[8], {}, 0, 1).w.players[HUMAN].kuk).toBe(300);
    expect(count(MISSIONS[9], GIFTS, HUMAN, 'joe')).toBe(1);
    expect(count(MISSIONS[9], GIFTS, HUMAN, 'zhele')).toBe(1);
    expect(count(MISSIONS[9], {}, HUMAN, 'joe') + count(MISSIONS[9], {}, HUMAN, 'zhele')).toBe(0);
  });

  it('m3: со светлячками из первой записи равновесие утекает медленнее', () => {
    const left = (flags: Flags): number => {
      const m = new Mission(MISSIONS[2], flags, 0, 1);
      for (const f of m.w.tagged('fly')) m.w.take(f, null, true);
      m.vars.flies = 0;
      for (let i = 0; i < 20 * 60; i++) m.w.step();
      return m.vars.bal;
    };
    expect(100 - left({ t_m1: true })).toBeCloseTo((100 - left({})) * 0.75, 1);
  });

  it('m10: имена от Истукануса держат первый раскол, второй уже нет', () => {
    const m = new Mission(MISSIONS[9], { t_m9: true }, 0, 1);
    const o = m.w.tagged('osmagr')[0];
    const go = (): void => {
      for (let i = 0; i < 6; i++) m.w.step();
    };
    go();
    o.hp = o.maxHp * 0.7;
    go();
    expect(m.vars.named).toBe(1);
    expect(m.w.rules.noPairs).toBeFalsy();
    o.hp = o.maxHp * 0.45;
    go();
    expect(m.w.rules.noPairs).toBe(true);
  });

  it('m10: если Акакий вошёл в болото первым, в концовке появляется строка о нём', () => {
    const run = (first: boolean): number => {
      const m = new Mission(MISSIONS[9], {}, 0, 1);
      const a = m.hero()!;
      if (first) {
        a.x = 35;
        a.y = 35;
      }
      m.w.step();
      m.w.step();
      const o = m.w.tagged('osmagr')[0];
      o.hp = 50;
      for (let i = 0; i < 20 * 20 && !m.w.over; i++) m.w.step();
      expect(m.w.over).toBe('win');
      return m.ending!.text.length;
    };
    expect(run(true)).toBe(run(false) + 1);
  });

  it('m10: войско в болоте раньше Акакия срывает поручение', () => {
    const m = new Mission(MISSIONS[9], {}, 0, 1);
    const p = m.w.mine(HUMAN, 'patsanoid')[0];
    p.x = 44;
    p.y = 35;
    for (let i = 0; i < 6; i++) m.w.step();
    expect(m.side).toBe('failed');
  });
});

describe('летопись помнит героев', () => {
  const akaky = (flags: Flags): number => new Mission(MISSIONS[2], flags, 0, 1).hero()!.level;

  it('опыт из прошлой записи поднимает героя не больше чем на уровень', () => {
    expect(akaky({})).toBe(2);
    expect(akaky({ xp_akaky: 200 })).toBe(2);
    expect(akaky({ xp_akaky: 320 })).toBe(3);
    expect(akaky({ xp_akaky: 99999 })).toBe(3);
  });

  it('Артём говорит, кто стал старше', () => {
    const m = new Mission(MISSIONS[2], { xp_akaky: 99999 }, 0, 1);
    for (let i = 0; i < 20 * 5; i++) m.w.step();
    expect(m.w.events.some((e) => e.t === 'say' && e.who === 'artem' && e.text.includes('Акакий Куролесов'))).toBe(true);
  });

  it('победа записывает опыт героев игрока', () => {
    const m = new Mission(MISSIONS[2], {}, 0, 1);
    const a = m.hero()!;
    a.xp += 50;
    m.win('проверка');
    expect(m.flags.xp_akaky).toBe(Math.floor(a.xp));
    expect(m.flags.xp_arepych).toBeUndefined();
  });

  it('вражеские герои опыт игрока не получают', () => {
    const m = new Mission(MISSIONS[5], { xp_krivin: 99999 }, 0, 1);
    expect(m.w.tagged('krivin')[0].level).toBe(4);
  });
});

describe('голоса кампании', () => {
  it('m5: кассирша Дуся объявляет получку', () => {
    const m = new Mission(MISSIONS[4], {}, 0, 1);
    m.w.players[HUMAN].report!.at = m.w.tick + 10;
    for (let i = 0; i < 40; i++) m.w.step();
    expect(m.w.events.some((e) => e.t === 'say' && e.who === 'dusya')).toBe(true);
  });

  it('m9: Осмагр и Истуканус говорят между волнами', () => {
    const r = play(MISSIONS[8], { flags: PRE, max: 400 });
    expect(r.m.vars.wave).toBeGreaterThanOrEqual(5);
  });
});

describe('эпилог по выборам', () => {
  it('судьбы героев зависят от выборов', () => {
    const kind = fates(PRE, 'pair').join(' ');
    const dark = fates(DARK, 'order').join(' ');
    expect(kind).toContain('Мариинке');
    expect(kind).toContain('гастролях');
    expect(kind).not.toContain('ленточку');
    expect(dark).toContain('кокнуть');
    expect(dark).toContain('варенье');
    expect(dark).toContain('как положено');
    expect(dark).not.toContain('Фантасмагор');
    expect(fates({ ...DARK, answer: 'beside' }, 'erase').join(' ')).toContain('Фантасмагор вернулся');
  });

  it('концовка несёт судьбы героев', () => {
    const m = new Mission(MISSIONS[9], PRE, 8, 0);
    const o = m.w.tagged('osmagr')[0];
    for (let i = 0; i < 40; i++) m.w.step();
    o.hp = 50;
    for (let i = 0; i < 20 * 20 && !m.w.over; i++) m.w.step();
    expect(m.ending!.fates!.length).toBeGreaterThanOrEqual(3);
  });

  it('m7: Артём ошибается насчёт пристани, цель гаснет', () => {
    const m = new Mission(MISSIONS[6], {}, 0, 1);
    expect(m.goals.find((g) => g.id === 'west')?.state).toBe('open');
    for (let i = 0; i < 20 * 16; i++) m.w.step();
    expect(m.goals.find((g) => g.id === 'west')?.state).toBe('failed');
  });
});

describe('между записями', () => {
  const all = (f: Flags): string => Object.values(BETWEEN).flatMap((b) => b.lines(f)).map(([, t]) => t).join(' ');

  it('у каждой записи со второй по десятую есть сцена «Тем временем»', () => {
    expect(Object.keys(BETWEEN).sort()).toEqual(MISSIONS.slice(1).map((m) => m.id).sort());
    for (const f of [{}, PRE, DARK, GIFTS])
      for (const b of Object.values(BETWEEN)) {
        const lines = b.lines(f);
        expect(lines.length).toBeGreaterThanOrEqual(3);
        for (const [who, text] of lines) {
          expect(UNITS[who] || VOICES[who], who).toBeTruthy();
          expect(text.length).toBeGreaterThan(5);
        }
      }
  });

  it('сцены помнят выборы и поручения', () => {
    expect(BETWEEN.m7.lines({ kazna: 'self' }).join(' ')).toContain('без кукичей');
    expect(BETWEEN.m7.lines({ kazna: 'circus' }).join(' ')).toContain('больше');
    expect(BETWEEN.m7.lines({ arepych: 'george' }).join(' ')).toContain('Г. Н.');
    expect(BETWEEN.m9.lines({ medal: 'spared' }).some(([who]) => who === 'pedal')).toBe(true);
    expect(BETWEEN.m9.lines({ medal: 'taken' }).join(' ')).toContain('варенье');
    expect(BETWEEN.m10.lines({ answer: 'order' }).join(' ')).toContain('порядок');
    expect(BETWEEN.m10.lines({ answer: 'beside' }).join(' ')).toContain('рядом');
    expect(all(GIFTS)).not.toEqual(all({}));
    expect(BETWEEN.m8.lines({ t_m7: true }).some(([who]) => who === 'joe')).toBe(true);
  });

  it('под каждой кляксой брифинга есть слово', () => {
    for (const d of [...MISSIONS, BONUS]) {
      const n = d.brief.join(' ').split('[клякса]').length - 1;
      expect(d.ink?.length ?? 0, d.id).toBe(n);
    }
  });
});

describe('рекорды', () => {
  const save = (): Save => ({ v: 1, unlocked: 1, back: 1, letters: [], draft: 1, cakes: [], last: [], son: false, flags: {}, spoons: [], endings: [], club: false, seen: [], rec: {}, diff: 1, fx: 1, music: 1, edge: true, gfx: 0, keys: {} });

  it('лучшее время и высшая сложность запоминаются отдельно', () => {
    const s = save();
    expect(record(s, 'm1', 300, 1)).toEqual({ best: 300, prev: null });
    expect(record(s, 'm1', 360, 2)).toEqual({ best: 300, prev: 300 });
    expect(s.rec.m1).toEqual([300, 2]);
    expect(record(s, 'm1', 250, 0)).toEqual({ best: 250, prev: 300 });
    expect(s.rec.m1).toEqual([250, 2]);
  });
});

describe('персонажи', () => {
  const says = (m: Mission, ticks: number, who?: string): string[] => {
    const out: string[] = [];
    for (let i = 0; i < ticks; i++) {
      m.w.step();
      for (const e of m.w.events) if (e.t === 'say' && (!who || e.who === who)) out.push(e.text);
      m.w.events.length = 0;
    }
    return out;
  };

  it('у разговоров известные голоса и разные имена', () => {
    expect(new Set(BANTER.map((b) => b.id)).size).toBe(BANTER.length);
    for (const b of BANTER) {
      for (const who of [b.a, b.b, ...b.lines.map(([w]) => w)]) expect(UNITS[who], `${b.id}: ${who}`).toBeTruthy();
      expect(b.lines.some(([w]) => w === b.a) && b.lines.some(([w]) => w === b.b), b.id).toBe(true);
    }
  });

  it('герои разговаривают, когда стоят рядом и вокруг тихо', () => {
    const m = new Mission(MISSIONS[9], PRE, 2, 1);
    says(m, 20 * 60);
    expect(Object.keys(m.flags).filter((k) => k.startsWith('b_')).length).toBeGreaterThan(0);
  });

  it('один разговор звучит за кампанию один раз', () => {
    const all = Object.fromEntries(BANTER.map((b) => [`b_${b.id}`, true]));
    const m = new Mission(MISSIONS[9], { ...PRE, ...all }, 2, 1);
    const before = Object.keys(m.flags).length;
    says(m, 20 * 60);
    expect(Object.keys(m.flags).length).toBe(before);
  });

  it('разговор про Мариинку только если Арепыч вспомнил себя', () => {
    expect(BANTER.find((b) => b.id === 'opera')!.when!(PRE)).toBe(true);
    expect(BANTER.find((b) => b.id === 'opera')!.when!(DARK)).toBe(false);
  });

  it('Казимир приходит за найденной ложкой и уходит', () => {
    const m = new Mission(MISSIONS[0], {}, 3, 1);
    const sp = m.w.list.find((e) => e.def.id === 'spoon')!;
    const a = m.hero()!;
    a.x = sp.x;
    a.y = sp.y;
    const lines = says(m, 20 * 5, 'kazimir');
    const k = m.w.list.find((e) => e.def.id === 'kazimir' && !e.dead);
    expect(k?.owner).toBe(CALM);
    expect(lines).toEqual([KAZIMIR[3]]);
    expect(m.vars.spoon).toBe(1);
    says(m, 20 * 12);
    expect(m.w.list.some((e) => e.def.id === 'kazimir' && !e.dead)).toBe(false);
  });

  it('уже найденная ложка Казимира не зовёт', () => {
    const m = new Mission(MISSIONS[0], {}, 3, 1);
    m.hideSpoon();
    says(m, 20 * 6);
    expect(m.w.list.some((e) => e.def.id === 'kazimir')).toBe(false);
    expect(m.vars.spoon).toBeUndefined();
  });

  it('в финал Казимир приходит, если найдено шесть ложек', () => {
    expect(new Mission(MISSIONS[9], PRE, 6, 1).w.mine(HUMAN, 'kazimir').length).toBe(1);
    expect(new Mission(MISSIONS[9], PRE, 5, 1).w.mine(HUMAN, 'kazimir').length).toBe(0);
    expect(fates(PRE, 'pair', 10).join(' ')).toContain('завязал');
    expect(fates(PRE, 'pair', 2).join(' ')).not.toContain('Казимир');
  });

  it('реплики героев меняются по выборам', () => {
    expect(lateBarks('akaky', {}, 9, 'sel').length).toBeGreaterThan(0);
    expect(lateBarks('akaky', {}, 3, 'sel')).toEqual([]);
    expect(lateBarks('medal', { medal: 'spared' }, 10, 'sel').length).toBeGreaterThan(0);
    expect(lateBarks('medal', { medal: 'taken' }, 10, 'sel')).toEqual([]);
    expect(lateBarks('arepych', { arepych: 'george' }, 9, 'mad').length).toBeGreaterThan(0);
  });

  it('действующие лица открываются по ходу летописи', () => {
    const base: Save = { v: 1, unlocked: 1, back: 1, letters: [], draft: 1, cakes: [], last: [], son: false, flags: {}, spoons: [], endings: [], club: false, seen: [], rec: {}, diff: 1, fx: 1, music: 1, edge: true, gfx: 0, keys: {} };
    expect(CAST.filter((p) => p.met(base)).map((p) => p.id)).toEqual(['akaky', 'artem']);
    const full: Save = { ...base, unlocked: 11, back: 4, draft: 15, flags: { ...PRE, ...GIFTS }, spoons: MISSIONS.map((d) => d.id), endings: ['pair'], club: true };
    expect(CAST.filter((p) => p.met(full)).length).toBe(CAST.length);
    for (const p of CAST) {
      expect(UNITS[p.id] || VOICES[p.id], p.id).toBeTruthy();
      expect(p.text(full).filter(Boolean).length).toBeGreaterThan(0);
    }
    expect(CAST.find((p) => p.id === 'medal')!.text(full).join(' ')).toContain('Пощажён');
  });
});
