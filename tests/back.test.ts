import { describe, expect, it } from 'vitest';
import { after, BACK, isOpen, LETTERS, MISSIONS, page } from '../src/data/missions';
import { gazing } from '../src/data/missions/back';
import { FRONT } from '../src/data/missions/front';
import { UNITS } from '../src/data/units';
import { VOICES } from '../src/data/voices';
import type { Save } from '../src/save';
import { Ai } from '../src/sim/ai';
import type { Entity } from '../src/sim/entity';
import { Mission } from '../src/sim/mission';
import type { Flags, MissionDef } from '../src/sim/mission';
import { CALM, GAZE, HUMAN } from '../src/sim/types';

type Bot = (m: Mission, s: Record<string, number>) => void;
type Pt = [number, number];

const [k1, k2, k3] = BACK;
const army = (m: Mission): Entity[] => m.w.mine(HUMAN).filter((e) => e.isUnit && !e.def.worker && e.def.attack && !e.passive);
const brains = new WeakMap<Mission, Ai>();
const magic = (m: Mission): void => {
  let a = brains.get(m);
  if (!a) brains.set(m, (a = new Ai(m.w, HUMAN, { level: 1 })));
  for (const h of army(m)) (a as unknown as { magic(e: Entity): void }).magic(h);
};

const sneak = (pts: Pt[]): Bot => (m, s) => {
  const t = m.hero('tihon');
  if (!t) return;
  s.i ??= 0;
  const [x, y] = pts[Math.min(s.i, pts.length - 1)];
  if (Math.hypot(t.x - x, t.y - y) < 1.2 && s.i < pts.length - 1) s.i++;
  const bad = m.w.list.filter((v) => v.has('gazer') && Math.hypot(v.x - t.x, v.y - t.y) < GAZE.r + 2.5);
  if (bad.length && !t.buff('absent')) {
    m.w.useAbility(t, 'absent', t.x, t.y, 0);
    if (!t.buff('absent')) {
      const v = bad[0];
      if (gazing(m, v, t) > 0 || Math.hypot(v.x - t.x, v.y - t.y) < 4) return;
    }
  }
  const [gx, gy] = pts[Math.min(s.i, pts.length - 1)];
  m.w.move([t.id], gx, gy, false);
};

const SHKAP: Pt[] = [[23, 38], [33, 37], [46, 38], [55, 35]];
const KVADR: Pt[] = [[51.5, 33], [51.5, 22], [43, 24], [26, 23], [12, 22], [12, 12]];
const GATE: Pt[] = [[12, 22], [24, 23], [37.5, 20], [37.5, 12], [46, 9], [56, 9], [61, 9]];
const WAKE: Pt[] = [[10.3, 38], [10.8, 34.8], [10.3, 38], [23, 38], [33, 37], [46, 38], [56.6, 41.8], [55, 35], [51.5, 33], [51.5, 22], [43, 24], [26.6, 26.4], [26, 23], [12, 22], [12, 15], [18.6, 12.8], [12, 12]];

const trail = (m: Mission, s: Record<string, number>, pts: Pt[]): void => {
  const t = m.hero('tihon');
  if (!t) return;
  magic(m);
  s.i ??= 0;
  const us = army(m);
  const near = m.w.list.filter((e) => !e.dead && e.isUnit && m.w.hostile(HUMAN, e.owner) && !e.passive && Math.hypot(e.x - t.x, e.y - t.y) < 8);
  const [x, y] = pts[Math.min(s.i, pts.length - 1)];
  if (!near.length && Math.hypot(t.x - x, t.y - y) < 2 && s.i < pts.length - 1) s.i++;
  if (near.length) {
    const d = near.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    const free = us.filter((e) => e !== t && !e.target);
    if (free.length) m.w.move(free.map((e) => e.id), d.x, d.y, true);
    const n = near.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
    const k = Math.hypot(n.x - t.x, n.y - t.y) || 1;
    if (k < 3 && us.length > 1) m.w.move([t.id], t.x + ((t.x - n.x) / k) * 3, t.y + ((t.y - n.y) / k) * 3, false);
    else if (!t.target) m.w.move([t.id], n.x, n.y, true);
    return;
  }
  const slow = us.filter((e) => Math.hypot(e.x - t.x, e.y - t.y) > 7).length > 1;
  m.w.move(us.filter((e) => !slow || e !== t).map((e) => e.id), slow ? t.x : x, slow ? t.y : y, true);
};

const bots: Record<string, Bot> = {
  k1(m, s) {
    const part = m.was('kvadr') ? 2 : m.was('shkap') ? 1 : 0;
    if (s.part !== part) {
      s.part = part;
      s.i = 0;
    }
    if (m.was('gate') || (part === 2 && !m.flags.alesya)) return;
    sneak([SHKAP, KVADR, GATE][part])(m, s);
  },
  k2(m, s) {
    if (!s.ai) {
      s.ai = 1;
      m.w.ais.push(new Ai(m.w, HUMAN, { level: 1, peaceful: true }));
    }
    const hall = m.w.first(HUMAN, 'kontorka');
    if (hall) for (const b of m.w.mine(HUMAN, 'batrakan')) if (m.w.staff(hall).length < 4 && !b.carry && b.orders[0]?.t === 'gather') m.w.sit(b);
    magic(m);
    const f = m.w.list.filter((e) => !e.dead && !e.kok && e.isUnit && m.w.hostile(HUMAN, e.owner) && Math.hypot(e.x - 20, e.y - 22) < 20)[0];
    if (f) m.w.move(army(m).filter((e) => !e.target).map((e) => e.id), f.x, f.y, true);
  },
  k3: (m, s) => trail(m, s, m.was('fall') ? [[69, 17]] : [[26, 50], [12, 34], [10, 32], [14, 14], [34, 28], [52, 29], [53.5, 27], [57, 44], [57, 51], [57, 42], [52, 29], [56, 21], [62, 14]]),
};

const play = (d: MissionDef, o: { flags?: Flags; diff?: number; picks?: number[]; bot?: Bot; max?: number } = {}): { m: Mission; over: string | null; text: string; says: string[] } => {
  const m = new Mission(d, o.flags ?? {}, 0, o.diff ?? 1);
  const s: Record<string, number> = {};
  const says: string[] = [];
  const picks = [...(o.picks ?? [])];
  let text = '';
  while (!m.w.over && m.w.tick < (o.max ?? 1500) * 20) {
    m.w.step();
    for (const e of m.w.events.splice(0)) {
      if (e.t === 'over') text = e.text;
      if (e.t === 'say') says.push(`${e.who}: ${e.text}`);
    }
    if (m.choice) m.pick(picks.shift() ?? 0);
    if (m.w.tick % 10 === 0) (o.bot ?? bots[d.id])(m, s);
  }
  console.log(d.id, m.w.over, Math.round(m.w.tick / 20), 'с', text, '|', [...m.fired].join(','), '| войско', army(m).length, '| поручение', m.side, '|', JSON.stringify(m.vars));
  return { m, over: m.w.over, text, says };
};

const PRE: Flags = { arepych: 'george', kazna: 'circus' };
const DARK: Flags = { arepych: 'hunter', kazna: 'self', t_m5: true, t_m6: true };

describe('оборот: миссии проходимы', () => {
  for (const d of BACK)
    for (const diff of [0, 1, 2])
      it(`${d.id} «${d.title}», сложность ${diff}`, () => {
        const r = play(d, { flags: diff === 1 ? DARK : PRE, diff, picks: diff === 1 ? [1, 1, 1, 1, 1] : [] });
        expect(r.over).toBe('win');
      }, 60000);

  it('подарки за поручения доходят до следующей миссии', () => {
    const n = (flags: Flags): number => new Mission(k2, flags, 0, 1).w.mine(HUMAN, 'batrakan').length;
    expect(n({ t_k1: true }) - n({})).toBe(2);
    const r = play(k3, { flags: { ...PRE, t_k2: true }, bot: (m, s) => trail(m, s, [[26, 50], [30, 45]]), max: 120 });
    expect(r.m.was('seal')).toBe(true);
    expect(r.m.w.tagged('gate').length).toBe(0);
  }, 60000);
});

describe('оборот: миссии проигрываются', () => {
  it('k1: три замечания', () => {
    const r = play(k1, { bot: (m) => m.w.move([m.hero('tihon')!.id], 36, 38, false), max: 600 });
    expect(r.over).toBe('lose');
    expect(r.m.vars.notes).toBe(3);
  }, 60000);
  it('k2: Конторку не защищали', () => {
    const r = play(k2, { bot: (m) => m.w.tick > 200 && m.w.mine(HUMAN).filter((e) => e.isUnit).forEach((e) => m.w.take(e, null)) });
    expect(r.over).toBe('lose');
  }, 60000);
  it('k3: потолок не ждёт', () => {
    const r = play(k3, { bot: () => undefined });
    expect(r.over).toBe('lose');
  }, 60000);
});

describe('оборот: правила миссий', () => {
  it('Куканоид видит только перед собой, сквозь стены и в завалах не видит', () => {
    const m = new Mission(k1, {}, 0, 1);
    const t = m.hero('tihon')!;
    const v = m.w.tagged('v0')[0];
    v.x = 30;
    v.y = 38;
    t.x = 34;
    t.y = 38;
    v.face = Math.PI / 2;
    expect(gazing(m, v, t)).toBeGreaterThan(0);
    v.face = -Math.PI / 2;
    expect(gazing(m, v, t)).toBe(0);
    v.face = Math.PI;
    t.x = 30;
    t.y = 32;
    expect(gazing(m, v, t)).toBe(0);
    t.x = 32;
    t.y = 36.6;
    v.face = Math.atan2(2, -1.4);
    expect(gazing(m, v, t)).toBe(0);
  });

  it('k1: четверо разбуженных засчитывают поручение', () => {
    const r = play(k1, { diff: 0, bot: (m, s) => {
      if (m.side === 'done' || m.was('kvadr')) return bots.k1(m, s);
      sneak(WAKE)(m, s);
    } });
    expect(r.m.flags.t_k1).toBe(true);
    expect(r.over).toBe('win');
  }, 60000);

  it('k2: двоих лишних уводят, если за столами пусто', () => {
    const r = play(k2, { diff: 0, bot: (m) => {
      const hall = m.w.first(HUMAN, 'kontorka')!;
      if (m.vars.g >= 4) for (const b of m.w.staff(hall)) m.w.halt(b);
      const f = m.w.list.filter((e) => !e.dead && !e.kok && e.isUnit && m.w.hostile(HUMAN, e.owner) && Math.hypot(e.x - 20, e.y - 22) < 18)[0];
      if (f) m.w.move(army(m).filter((e) => !e.target).map((e) => e.id), f.x, f.y, true);
    }, max: 420 });
    expect(r.m.goals.find((g) => g.id === 'desks')?.state).toBe('failed');
  }, 60000);

  it('k2: отобранная печать засчитывает поручение', () => {
    const m = new Mission(k2, {}, 0, 1);
    for (let i = 0; i < 20; i++) m.w.step();
    expect(m.side).toBe('open');
    m.w.take(m.w.tagged('thief')[0], null);
    for (let i = 0; i < 5; i++) m.w.step();
    expect(m.flags.t_k2).toBe(true);
  });

  it('k3: перекос на три зовёт проверку, упавший в одиночку встаёт', () => {
    const m = new Mission(k3, {}, 0, 1);
    for (let i = 0; i < 10; i++) m.w.step();
    const n = (id: string): number => m.w.list.filter((e) => !e.dead && e.def.id === id).length;
    const was = n('kredik');
    for (const e of m.w.list.filter((q) => q.def.id === 'debik').slice(0, 3)) m.w.take(e, null);
    for (let i = 0; i < 6; i++) m.w.step();
    expect(n('kredik')).toBe(was + 2);
    const t = m.hero('tihon')!;
    t.x = 62;
    t.y = 15;
    t.safe = true;
    for (let i = 0; i < 6; i++) m.w.step();
    expect(m.was('hall')).toBe(true);
    m.w.take(m.w.tagged('bigdebik')[0], null);
    for (let i = 0; i < 20 * 10; i++) m.w.step();
    expect(m.w.tagged('bigdebik').length).toBe(0);
    for (let i = 0; i < 20 * 7; i++) m.w.step();
    expect(m.w.tagged('bigdebik').length).toBe(1);
  });
});

describe('оборот: связь с первой кампанией', () => {
  it('разговор у костра совпадает с закрашенным в первой записи буква в букву', () => {
    const src = [...MISSIONS[0].triggers.filter(([id]) => ['l1', 'l2', 'l3'].includes(id))];
    const masks: string[] = [];
    const fake = { say: (_: string, t: string) => masks.push(t) } as unknown as Mission;
    for (const [, , run] of src) run(fake);
    const heard = ['Зелёный в мешке. Сверху пыльцы, чтобы не услышали.', 'Кому приказано отвозить?', 'Птозный Эдгар возьмёт. Он везёт муку.'];
    const r = play(k1);
    heard.forEach((h, i) => {
      expect(r.says.some((q) => q.endsWith(h)), h).toBe(true);
      expect(h.length, h).toBe(masks[i].length);
      [...masks[i]].forEach((c, k) => c !== '▒' && expect(h[k], `${h}, знак ${k}`).toBe(c));
    });
  }, 60000);

  it('финал Слоповины помнит казну, отчёт и Арепыча', () => {
    const a = play(k3, { flags: PRE }).says.join(' ');
    const b = play(k3, { flags: DARK }).says.join(' ');
    expect(a).toContain('Слон расписался');
    expect(a).toContain('Мариинский');
    expect(b).toContain('Казна теперь наша');
    expect(b).toContain('уходим в рощу');
  }, 60000);

  it('печать задом наперёд читается как имя врага', () => {
    expect(Object.values(LETTERS).reverse().join('').toLowerCase()).toBe(UNITS.osmagr.name.split(' ')[1].toLowerCase());
  });

  it('оборот открывается после своей записи и по порядку', () => {
    const s: Save = { v: 1, unlocked: 1, back: 1, letters: [], draft: 1, cakes: [], last: [], son: false, flags: {}, spoons: [], endings: [], club: false, seen: [], rec: {}, diff: 1, fx: 1, music: 1, edge: true, res: 2, keys: {} };
    const open = (o: Partial<Save>): number[] => BACK.filter((d) => isOpen({ ...s, ...o }, d)).map(page);
    expect(open({})).toEqual([]);
    expect(open({ unlocked: 2 })).toEqual([1]);
    expect(open({ unlocked: 11 })).toEqual([1]);
    expect(open({ unlocked: 4, back: 2 })).toEqual([1]);
    expect(open({ unlocked: 5, back: 2 })).toEqual([1, 2]);
    expect(open({ unlocked: 7, back: 3 })).toEqual([1, 2, 3]);
    expect(after(MISSIONS[9])).toBeUndefined();
    expect(after(k1)).toBe(k2);
    expect(after(k3)).toBeUndefined();
  });

  it('у каждого листа есть сцена, пятна с ответами, литера и известные голоса', () => {
    expect(Object.keys(FRONT)).toEqual(BACK.map((d) => d.id));
    for (const d of BACK) {
      expect(d.ink?.length ?? 0, d.id).toBe(d.brief.join(' ').split('[клякса]').length - 1);
      expect(LETTERS[d.id]).toBeTruthy();
      expect(new Mission(d, {}, 0, 1).w.list.filter((e) => e.def.id === 'litera').length, d.id).toBe(1);
      for (const f of [{}, PRE, DARK, { north: 'told', pear: 'asked', t_m1: true, t_m4: true }] as Flags[])
        for (const [who, text] of FRONT[d.id].lines(f)) {
          expect(UNITS[who] || VOICES[who], who).toBeTruthy();
          expect(text.length).toBeGreaterThan(5);
        }
    }
  });

  it('все, кто стоит на картах, стоят на проходимом месте', () => {
    for (const d of BACK) {
      const m = new Mission(d, {}, 0, 1);
      for (const e of m.w.list) if (e.isUnit && e.def.speed) expect(m.w.grid.walk(e.x, e.y), `${d.id}: ${e.def.id} ${e.x} ${e.y}`).toBe(true);
      expect(m.w.players[CALM]).toBeTruthy();
    }
  });
});
