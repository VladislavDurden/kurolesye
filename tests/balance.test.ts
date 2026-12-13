import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { FACTIONS, PLAYABLE } from '../src/data/factions';
import { skirmish } from '../src/data/missions';
import { UNITS } from '../src/data/units';
import type { Entity } from '../src/sim/entity';
import { val } from '../src/sim/types';
import { LEVELS, World } from '../src/sim/world';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const HEROES = PLAYABLE.flatMap((s) => FACTIONS[s].heroes);

const grow = (w: World, h: Entity, level: number, fork: number): void => {
  if (level > 1) w.gainXp(h, LEVELS[level - 1] + 1);
  const order = [...h.def.abilities!].reverse();
  for (let i = 0; i < 12; i++) for (const a of order) w.learn(h, a);
  for (const at of [4, 8]) {
    const pair = h.def.forks!.filter((f) => f.at === at);
    if (h.level >= at) w.fork(h, pair[fork % 2].id);
  }
  h.hp = h.maxHp;
  h.mana = h.maxMana;
};

const brain = (w: World, h: Entity, foe: Entity, pals: Entity[] = []): void => {
  for (const id of h.def.abilities!) {
    const a = ABILITIES[id];
    if ((h.ranks[id] ?? 0) <= 0 || a.target === 'passive' || (h.cds[id] ?? 0) > 0) continue;
    if (a.ai === 'heal' && a.target === 'point') {
      const p = [h, ...pals].find((q) => !q.dead && q.hp < q.maxHp * 0.7 && Math.hypot(q.x - h.x, q.y - h.y) < (a.range ?? 6));
      if (!p) continue;
      w.useAbility(h, id, p.x, p.y, 0);
    } else if (a.ai === 'heal' || a.ai === 'hurt') {
      if (h.hp > h.maxHp * 0.7 && !pals.some((q) => !q.dead && q.hp < q.maxHp * 0.6)) continue;
      w.useAbility(h, id, h.x, h.y, h.id);
    } else if (a.target === 'enemy' || a.target === 'point') {
      if (Math.hypot(foe.x - h.x, foe.y - h.y) > (a.range ?? 6)) continue;
      w.useAbility(h, id, foe.x, foe.y, foe.id);
    } else if (a.target === 'ally') {
      const p = pals.find((q) => !q.dead && Math.hypot(q.x - h.x, q.y - h.y) < (a.range ?? 6)) ?? h;
      if (a.ai === 'flee' && p === h) continue;
      w.useAbility(h, id, p.x, p.y, p.id);
    } else if (a.ai === 'flee') continue;
    else if (a.target === 'self' && Math.hypot(foe.x - h.x, foe.y - h.y) > (a.radius ?? 4) + 1) continue;
    else w.useAbility(h, id, h.x, h.y, h.id);
    if (h.orders[0]?.t === 'cast') return;
  }
  if (!h.orders.length) w.give(h, { t: 'attack', id: foe.id });
};

export const duel = (a: string, b: string, level: number, fork: number): number => {
  const w = new World({ w: 40, h: 40, sides: [UNITS[a].side as 'grove', UNITS[b].side as 'city'], fog: false, seed: 11 + fork });
  w.rules.skirmish = true;
  w.spawn(FACTIONS[UNITS[a].side].hall, 0, 4, 4);
  w.spawn(FACTIONS[UNITS[b].side].hall, 1, 35, 35);
  const x = w.spawn(a, 0, 16, 20);
  const y = w.spawn(b, 1, 24, 20);
  grow(w, x, level, fork);
  grow(w, y, level, fork);
  for (let i = 0; i < 20 * 90; i++) {
    if (x.dead || y.dead) break;
    if (i % 5 === 0) {
      brain(w, x, y);
      brain(w, y, x);
    }
    w.step();
    w.events.length = 0;
  }
  if (x.dead !== y.dead) return x.dead ? 0 : 1;
  const px = x.dead ? 0 : x.hp / x.maxHp;
  const py = y.dead ? 0 : y.hp / y.maxHp;
  return px === py ? 0.5 : px > py ? 1 : 0;
};

export const squad = (a: string, b: string, level: number, fork: number): number => {
  const w = new World({ w: 48, h: 40, sides: [UNITS[a].side as 'grove', UNITS[b].side as 'city'], fog: false, seed: 21 + fork });
  w.rules.skirmish = true;
  w.spawn(FACTIONS[UNITS[a].side].hall, 0, 4, 4);
  w.spawn(FACTIONS[UNITS[b].side].hall, 1, 43, 35);
  const x = w.spawn(a, 0, 15, 20);
  const y = w.spawn(b, 1, 33, 20);
  grow(w, x, level, fork);
  grow(w, y, level, fork);
  const army = (o: number, cx: number) => Array.from({ length: 5 }, (_, i) => w.spawn('smotr', o, cx, 17 + i * 1.5));
  const xs = army(0, 17);
  const ys = army(1, 31);
  const alive = (l: Entity[]) => l.filter((e) => !e.dead && w.get(e.id));
  const all = (o: number) => w.list.filter((e) => !e.dead && e.isUnit && e.owner === o);
  for (let i = 0; i < 20 * 120; i++) {
    const ax = all(0);
    const ay = all(1);
    if (!ax.length || !ay.length) break;
    if (i % 5 === 0) {
      const near = (h: Entity, l: Entity[]) => l.reduce((m, q) => (Math.hypot(q.x - h.x, q.y - h.y) < Math.hypot(m.x - h.x, m.y - h.y) ? q : m), l[0]);
      if (!x.dead) brain(w, x, near(x, ay), alive(xs));
      if (!y.dead) brain(w, y, near(y, ax), alive(ys));
      for (const e of ax) if (e !== x && !e.orders.length && !e.target) w.give(e, { t: 'amove', x: 33, y: 20 });
      for (const e of ay) if (e !== y && !e.orders.length && !e.target) w.give(e, { t: 'amove', x: 15, y: 20 });
    }
    w.step();
    w.events.length = 0;
  }
  const hp = (o: number) => all(o).reduce((n, e) => n + e.hp, 0);
  const hx = hp(0);
  const hy = hp(1);
  return hx === hy ? 0.5 : hx > hy ? 1 : 0;
};

export const budget = (id: string, level: number): Record<string, number> => {
  const w = skirmish('grove', 'city', 1, 3).w;
  const h = w.spawn(id, 0, 30, 30);
  grow(w, h, level, 0);
  const d = h.def;
  const dps = (w.power(h) / d.attack!.cd) * (1 + (level - 1) * (d.grow?.atk ?? 0));
  const ehp = h.maxHp * (1 + w.armor(h) * 0.06);
  let burst = 0;
  let cc = 0;
  let heal = 0;
  for (const ab of d.abilities!) {
    const r = h.ranks[ab] ?? 0;
    if (!r) continue;
    const a = w.tuned(h, ABILITIES[ab]);
    const cd = val(a.cd, r) || 1;
    for (const f of a.effects) {
      if (f.do === 'damage') burst += (f.pct ? 0.4 * 600 : val(f.n, r)) / cd;
      if (f.do === 'buff' && f.side === 'enemy' && ['stun', 'sleep', 'lost', 'shame', 'slow'].includes(f.buff)) cc += val(f.dur, r) / cd;
      if (f.do === 'zone') heal += (val(f.heal, r) * val(f.dur, r)) / cd;
      if (f.do === 'heal') heal += Math.min(800, val(f.n, r)) / cd;
    }
  }
  return { dps, ehp, burst, cc, heal };
};

describe.skipIf(env.BAL !== '1')('замер героев', () => {
  it('дуэли и бюджет силы', { timeout: 590000 }, () => {
    const out: string[] = [];
    const fmt = (n: number) => String(Math.round(n * 10) / 10).padStart(7);
    for (const lv of [1, 3, 6, 10]) {
      out.push(`\n# Бюджет, уровень ${lv}: урон/с, живучесть, урон умений/с, контроль с/с, лечение/с`);
      for (const id of HEROES) {
        const b = budget(id, lv);
        out.push(`${id.padEnd(8)} ${fmt(b.dps)} ${fmt(b.ehp)} ${fmt(b.burst)} ${fmt(b.cc * 100)}% ${fmt(b.heal)}`);
      }
    }
    for (const [name, fn] of [['Дуэли', duel], ['С отрядом', squad]] as const)
    for (const lv of [3, 6, 10]) {
      out.push(`\n# ${name}, уровень ${lv}: доля побед`);
      const score: Record<string, number> = {};
      const games: Record<string, number> = {};
      for (const a of HEROES)
        for (const b of HEROES) {
          if (a === b) continue;
          for (const fork of [0, 1]) {
            const r = fn(a, b, lv, fork);
            score[a] = (score[a] ?? 0) + r;
            score[b] = (score[b] ?? 0) + 1 - r;
            games[a] = (games[a] ?? 0) + 1;
            games[b] = (games[b] ?? 0) + 1;
          }
        }
      for (const id of [...HEROES].sort((p, q) => score[q] / games[q] - score[p] / games[p])) out.push(`${id.padEnd(8)} ${Math.round((score[id] / games[id]) * 100)}%`);
    }
    console.log(out.join('\n'));
    expect(out.length).toBeGreaterThan(0);
  });
});

describe.skipIf(env.BAL !== 'games')('замер фракций', () => {
  it('ИИ против ИИ, все пары', { timeout: 590000 }, () => {
    const seeds = (env.SEEDS ?? '101,102,103,104,105').split(',').map(Number);
    const score: Record<string, number[]> = {};
    const pair: Record<string, number[]> = {};
    for (const s of PLAYABLE) score[s] = [0, 0, 0];
    for (const a of PLAYABLE)
      for (const b of PLAYABLE) {
        if (a === b) continue;
        for (const seed of seeds) {
          const { w } = skirmish(a, b, 1, seed, true);
          for (let i = 0; i < 30000 && !w.over; i++) {
            w.step();
            w.events.length = 0;
          }
          const k = [a, b].sort().join('-');
          pair[k] ??= [0, 0, 0];
          if (!w.over) {
            score[a][2]++;
            score[b][2]++;
            pair[k][2]++;
            continue;
          }
          const [x, y] = w.over === 'win' ? [a, b] : [b, a];
          score[x][0]++;
          score[y][1]++;
          pair[k][x < y ? 0 : 1]++;
        }
      }
    const out = PLAYABLE.map((s) => `${s.padEnd(7)} ${score[s].join('/')} ${Math.round((score[s][0] / (score[s][0] + score[s][1])) * 100)}%`);
    for (const k of Object.keys(pair)) out.push(`${k.padEnd(13)} ${pair[k].join('/')}`);
    console.log(out.join('\n'));
    expect(out.length).toBeGreaterThan(0);
  });
});
