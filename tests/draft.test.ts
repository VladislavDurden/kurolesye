import { describe, expect, it } from 'vitest';
import { after, book, CAKES, DRAFT, isOpen, MISSIONS, page, SON } from '../src/data/missions';
import { DRAFTS } from '../src/data/missions/draftscenes';
import { OGUZKI } from '../src/data/banter';
import { UNITS } from '../src/data/units';
import { VOICES } from '../src/data/voices';
import type { Save } from '../src/save';
import { Mission } from '../src/sim/mission';
import type { Flags, MissionDef } from '../src/sim/mission';
import { HUMAN } from '../src/sim/types';
import { army, bots, danger, dist, errands, lead, walk } from './draftbots';
import type { Bot, Pt, S } from './draftbots';

const [p1, p2, , , , p6, , , , , , p12, p13, p14] = DRAFT;

const DEF: Record<string, number[]> = { p2: [1, 1, 0], p6: [1, 0, 2, 0] };

const play = (d: MissionDef, o: { flags?: Flags; diff?: number; picks?: number[]; bot?: Bot; max?: number; cakes?: number } = {}) => {
  const m = new Mission(d, o.flags ?? {}, o.cakes ?? 0, o.diff ?? 1);
  const s: S = {};
  const says: string[] = [];
  const picks = [...(o.picks ?? DEF[d.id] ?? [])];
  let text = '';
  while (!m.w.over && m.w.tick < (o.max ?? 1500) * 20) {
    m.w.step();
    for (const e of m.w.events.splice(0)) {
      if (e.t === 'over') text = e.text;
      if (e.t === 'say') says.push(`${e.who}: ${e.text}`);
    }
    if (m.choice) m.pick(Math.min(m.choice.options.length - 1, picks.shift() ?? 0));
    if (m.w.tick % 10 === 0) (o.bot ?? bots[d.id])(m, s);
  }
  if (!m.w.over) console.log('ОСТАЛИСЬ', d.id, m.w.list.filter((e) => !e.dead && e.isUnit && e.owner !== 3).map((e) => `${e.def.id}/${e.owner} ${e.x.toFixed(1)},${e.y.toFixed(1)} хп${Math.round(e.hp)} ${e.passive ? 'пасс' : ''}${e.target ? `→${m.w.get(e.target)?.def.id}` : ''}${e.kok ? 'кок' : ''}`).join('; '));
  console.log(d.id, `сл.${o.diff ?? 1}`, m.w.over, Math.round(m.w.tick / 20), 'с', text, '|', [...m.fired].join(','), '| войско', army(m).length, '| поручение', m.side, '|', JSON.stringify(m.vars));
  return { m, over: m.w.over, text, says };
};

const KIND: Flags = { honest: 'told', parm: 'told', rimma: 'free', book: 'who', chief: 'none', trick: 'own', tolik: 'fed', t_m1: true, ending: 'pair', spoons: 10 };
const SLY: Flags = { honest: 'hid', parm: 'hid', rimma: 'stay', book: 'seal', chief: 2, trick: 'free' };
const GIFTS: Flags = Object.fromEntries(DRAFT.map((d) => [`t_${d.id}`, true]));

describe('черновик: миссии проходимы', () => {
  for (const d of [...DRAFT, SON])
    for (const diff of [0, 1, 2])
      it(`${d.id} «${d.title}», сложность ${diff}`, () => {
        const r = play(d, { flags: diff === 1 ? SLY : KIND, diff });
        expect(r.over).toBe('win');
      }, 120000);
});

describe('черновик: поручения выполнимы', () => {
  for (const id of ['p1', 'p3', 'p2', 'p4', 'p5'])
    it(id, () => {
      const r = play(DRAFT.find((d) => d.id === id)!, { flags: KIND, diff: 0, bot: errands[id] ?? bots[id] });
      expect(r.over).toBe('win');
      expect(r.m.side).toBe('done');
    }, 120000);
  it('p6: ночью никого не тронули', () => {
    const r = play(p6, { diff: 0, bot: (m, s) => {
      if (m.vars.out || m.was('kub')) return bots.p6(m, s);
      const t = lead(m);
      if (!t) return;
      const near = m.w.tagged('sand').some((e) => !e.dead && !e.kok && dist(e, t.x, t.y) < 14);
      if (!m.w.night && near) return m.w.move(army(m).map((e) => e.id), Math.max(9, t.x - 6), t.y + 3, false);
      if (!m.w.night && !s.i) return;
      s.i ??= 0;
      const pts: Pt[] = [[22, 44], [34, 38], [44, 32], [54, 20], [65, 15]];
      if (dist(t, ...pts[Math.min(4, s.i)]) < 2.5) s.i++;
      if (m.w.night) m.w.move(army(m).map((e) => e.id), ...pts[Math.min(4, s.i)], false);
    } });
    expect(r.over).toBe('win');
    expect(r.m.side).toBe('done');
  }, 120000);
  it('p12: пять снов', () => {
    const r = play(p12, { flags: KIND, diff: 0, bot: (m, s) => {
      const t = lead(m);
      if (!t) return;
      const S0 = s.k ?? 0;
      const legs: { to: Pt; ok: () => boolean }[] = [
        { to: [9, 56.7], ok: () => t.y < 30 },
        { to: [21, 12.7], ok: () => t.x > 32 },
        { to: [43, 15], ok: () => m.was('c') },
        { to: [40, 9.7], ok: () => t.x < 30 },
        { to: [14, 9.7], ok: () => t.y > 45 },
        { to: [18, 56.7], ok: () => t.x > 30 },
        { to: [46, 59.7], ok: () => t.x > 58 },
        { to: [69, 62], ok: () => m.was('dd') },
        { to: [74, 59.7], ok: () => t.y < 30 },
        { to: [69, 15], ok: () => m.was('open') },
        { to: [76, 18.7], ok: () => t.x > 80 && t.y > 27 },
        { to: [86, 38], ok: () => false },
      ];
      if (legs[S0].ok()) s.k = S0 + 1;
      else walk(m, { i: 0 }, [legs[S0].to], [], 14);
    } });
    expect(r.over).toBe('win');
    expect(r.m.side).toBe('done');
  }, 120000);
});

describe('черновик: проигрыш возможен', () => {
  const idle: Bot = () => undefined;
  const cases: [string, Bot, number[]?][] = [
    ['p1', idle], ['p3', (m) => m.w.tick === 200 && m.w.mine(HUMAN).filter((e) => e.isUnit).forEach((e) => m.w.take(e, null))], ['p7', idle], ['p9', idle], ['p10', idle], ['p11', idle], ['son', idle],
    ['p2', (m, s) => (m.vars.run ? m.w.halt(m.hero('artem')!) : bots.p2(m, s))],
    ['p5', (m) => m.w.tick === 200 && m.w.mine(HUMAN).forEach((e) => m.w.take(e, null))],
    ['p13', (m) => m.w.tick > 200 && m.w.mine(HUMAN).filter((e) => e.isUnit).forEach((e) => m.w.take(e, null))],
  ];
  for (const [id, bot, picks] of cases)
    it(id, () => {
      const d = [...DRAFT, SON].find((q) => q.id === id)!;
      const r = play(d, { diff: 1, bot: (m, s) => (id === 'p1' && !m.was('go') ? m.w.move([m.hero('myasochka')!.id], 27, 19, false) : bot(m, s)), picks });
      expect(r.over).toBe('lose');
    }, 120000);
  it('p2: Григории обижаются трижды', () => {
    expect(play(p2, { picks: [0, 2, 0], max: 200 }).over).toBe('lose');
  }, 60000);
});

describe('черновик: выборы и концовки', () => {
  const last = (flags: Flags, cakes: number, pick: number) => play(p14, { flags, cakes, diff: 0, picks: [0, pick] });
  it('три концовки по условиям', () => {
    const a = last(SLY, 0, 2);
    expect(a.m.flags.last).toBe('seal');
    const b = last(KIND, 0, 1);
    expect(b.m.flags.last).toBe('sorry');
    const c = last(KIND, 10, 2);
    expect(c.m.flags.last).toBe('sleep');
    const d = last(SLY, 10, 1);
    expect(d.m.flags.last).toBe('sleep');
    for (const r of [a, b, c, d]) {
      expect(r.m.ending?.text.length).toBeGreaterThan(2);
      expect(r.m.ending?.fates?.length).toBeGreaterThan(3);
    }
  }, 240000);
  it('p12 спрашивает про фокус и при повторном прохождении, а признаться можно только если молчал', () => {
    const a = play(p12, { flags: SLY, diff: 0, picks: [0, 1] });
    expect(a.over).toBe('win');
    expect(a.m.flags.honest).toBe('late');
    expect(a.m.flags.trick).toBe('free');
    const b = play(p12, { flags: KIND, diff: 0, picks: [1] });
    expect(b.m.flags.trick).toBe('free');
    expect(b.m.flags.honest).toBe('told');
  }, 240000);
  it('гости на заставе зависят от прошлых книг', () => {
    const a = play(p13, { flags: { ...KIND, ...GIFTS }, diff: 0 }).says.join(' ');
    const b = play(p13, { flags: SLY, diff: 0 }).says.join(' ');
    expect(a).toContain('Девятый стол');
    expect(a).toContain('пуговицы');
    expect(a).toContain('Фокус звал');
    expect(b).toContain('не разговаривает');
    expect(b).toContain('Адресат читает');
    expect(b).not.toContain('Девятый стол');
  }, 240000);
  it('все говорящие известны', () => {
    for (const d of [...DRAFT, SON])
      for (const flags of [SLY, { ...KIND, ...GIFTS }])
        for (const l of play(d, { flags, diff: 0, max: 900 }).says) {
          const who = l.split(':')[0];
          expect(UNITS[who] || VOICES[who], `${d.id}: ${who}`).toBeTruthy();
        }
  }, 600000);
});

describe('черновик: устройство', () => {
  it('у каждой страницы есть сцена, пятна с ответами, один огузок и известные голоса', () => {
    expect(Object.keys(DRAFTS)).toEqual(DRAFT.map((d) => d.id));
    expect(OGUZKI.length).toBe(DRAFT.length);
    DRAFT.forEach((d, i) => {
      expect(page(d)).toBe(i + 1);
      expect(book(d)).toBe(3);
      expect(d.ink?.length ?? 0, d.id).toBe(d.brief.join(' ').split('[клякса]').length - 1);
      expect(new Mission(d, {}, 0, 1).w.list.filter((e) => e.def.id === 'oguzok').length, d.id).toBe(1);
      for (const f of [{}, KIND, SLY, GIFTS])
        for (const [who, text] of DRAFTS[d.id].lines(f)) {
          expect(UNITS[who] || VOICES[who], who).toBeTruthy();
          expect(text.length).toBeGreaterThan(3);
        }
    });
  });

  it('все стоят на проходимом месте, огузок достижим', () => {
    for (const d of [...DRAFT, SON])
      for (const flags of [{}, { ...KIND, ...GIFTS }]) {
        const m = new Mission(d, flags, 0, 2);
        for (const e of m.w.list) if (e.isUnit && e.def.speed && !e.def.fly) expect(m.w.grid.walk(e.x, e.y), `${d.id}: ${e.def.id} ${e.x} ${e.y}`).toBe(true);
        const c = m.w.list.find((e) => e.def.id === 'oguzok');
        if (!c) continue;
        expect(m.w.grid.walk(c.x, c.y), `${d.id}: огузок`).toBe(true);
        if (['p2', 'p12'].includes(d.id)) continue;
        const p = m.w.grid.path(m.start.x, m.start.y, c.x, c.y);
        expect(Math.hypot(p[p.length - 2] - c.x, p[p.length - 1] - c.y), `${d.id}: путь к огузку`).toBeLessThan(1.5);
      }
  });

  it('страницы открываются по порядку, вкладыш за огузки', () => {
    const s: Save = { v: 1, unlocked: 1, back: 1, letters: [], draft: 1, cakes: [], last: [], son: false, flags: {}, spoons: [], endings: [], club: false, seen: [], rec: {}, diff: 1, fx: 1, music: 1, edge: true, gfx: 0, keys: {} };
    const open = (o: Partial<Save>): number[] => DRAFT.filter((d) => isOpen({ ...s, ...o }, d)).map(page);
    expect(open({})).toEqual([1]);
    expect(open({ draft: 4 })).toEqual([1, 2, 3, 4]);
    expect(isOpen(s, SON)).toBe(false);
    expect(isOpen({ ...s, cakes: DRAFT.slice(0, CAKES).map((d) => d.id) }, SON)).toBe(true);
    expect(after(p1)).toBe(p2);
    expect(after(p14)).toBeUndefined();
    expect(after(SON)).toBeUndefined();
    expect(MISSIONS[0].draft).toBeUndefined();
  });
});
