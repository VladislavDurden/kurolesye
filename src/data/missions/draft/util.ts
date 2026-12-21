import type { Entity } from '../../../sim/entity';
import { hypot } from '../../../sim/fmath';
import type { Mission } from '../../../sim/mission';
import { HUMAN } from '../../../sim/types';

export const TRIO = ['myasochka', 'parmezanna', 'artem'];
export const STEP = 0.25;

export const trio = (m: Mission, x: number, y: number, lv: number, who: string[] = TRIO): Entity[] =>
  who.map((id, i) => {
    const e = m.add(id, HUMAN, x + [0, 1.3, -1.3][i], y + [0, 0.9, 0.9][i]);
    m.level(e, lv);
    const kit = e.def.abilities ?? [];
    for (const a of kit.slice(0, Math.min(3, lv))) m.w.learn(e, a);
    return e;
  });

export const alive = (m: Mission): Entity[] => TRIO.map((id) => m.hero(id)).filter((e): e is Entity => !!e);

export const mend = (m: Mission, sad: string, sec = 25): void => {
  const p = m.w.players[HUMAN];
  const us = alive(m);
  if (!us.length) return m.lose(sad);
  for (const f of [...p.fallen]) {
    const k = `rest_${f.def}`;
    if (!m.vars[k]) m.vars[k] = m.w.tick + sec * 20;
    if (m.w.tick < m.vars[k]) continue;
    m.vars[k] = 0;
    p.fallen.splice(p.fallen.indexOf(f), 1);
    const by = us[0];
    const e = m.add(f.def, HUMAN, by.x + 1, by.y + 1);
    m.w.restore(e, f);
    e.hp = e.maxHp * 0.5;
    m.w.msg(HUMAN, `${e.def.name}: отдых окончен`);
  }
};

export const near = (a: { x: number; y: number }, x: number, y: number, r: number): boolean => hypot(a.x - x, a.y - y) <= r;

export const foes = (m: Mission, x: number, y: number, r: number): Entity[] =>
  m.w.list.filter((e) => !e.dead && e.isUnit && !e.kok && !e.passive && !!e.def.attack && m.w.hostile(HUMAN, e.owner) && near(e, x, y, r));

export const wave = (m: Mission, ids: string[], owner: number, from: [number, number], to: [number, number], tag = ''): Entity[] => {
  m.w.emit({ t: 'ping', x: from[0], y: from[1] });
  return m.raid(ids, owner, from[0], from[1], to[0], to[1], tag ? { tag } : {});
};

export const many = (n: number, id: string): string[] => Array.from({ length: Math.max(0, n) }, () => id);

export const puffs = (m: Mission, x: number, y: number, r = 3): void => m.w.emit({ t: 'zone', fx: 'mist', x, y, r, dur: 1 });

export const say = (m: Mission, at: number, lines: [string, string][]): void => m.after(at, () => m.talk(lines));
