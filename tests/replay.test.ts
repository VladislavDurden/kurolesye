import { describe, expect, it } from 'vitest';
import { FACTIONS } from '../src/data/factions';
import { skirmish } from '../src/data/missions';
import { replay } from '../src/sim/replay';
import { HUMAN } from '../src/sim/types';
import type { SideId } from '../src/sim/types';
import type { World } from '../src/sim/world';

const script = (w: World, side: SideId): void => {
  const f = FACTIONS[side];
  const mine = () => w.mine(HUMAN);
  const hall = () => mine().find((e) => e.def.id === f.hall);
  const worker = () => mine().find((e) => e.def.worker);
  const at = (id: string) => mine().find((e) => e.def.id === id && e.built >= 1);
  const t = w.tick;
  if (t === 20) w.exec({ t: 'train', o: HUMAN, id: hall()?.id, def: f.worker });
  if (t === 100) w.exec({ t: 'build', o: HUMAN, id: worker()?.id, def: f.feeder, x: 20, y: 10 });
  if (t === 400) w.exec({ t: 'build', o: HUMAN, id: worker()?.id, def: f.altar, x: 10, y: 22 });
  if (t > 400 && t % 100 === 0) {
    const a = at(f.altar);
    if (a && !mine().some((e) => e.def.hero) && !a.queue.length) w.exec({ t: 'train', o: HUMAN, id: a.id, def: f.heroes[0] });
  }
  const h = mine().find((e) => e.def.hero);
  if (h && t % 200 === 0) {
    for (const ab of h.def.abilities ?? []) w.exec({ t: 'learn', o: HUMAN, id: h.id, def: ab });
    w.exec({ t: 'smart', o: HUMAN, ids: [h.id], x: 30, y: 30, tid: 0 });
    w.exec({ t: 'cast', o: HUMAN, id: h.id, def: h.def.abilities![0], x: h.x + 2, y: h.y + 2, tid: 0 });
  }
};

const live = (side: SideId, seed: number, ticks: number) => {
  const { w } = skirmish(side, 'city', 1, seed);
  while (w.tick < ticks) {
    script(w, side);
    w.step();
    w.events.length = 0;
  }
  return w;
};

describe('повтор боя', () => {
  for (const side of ['grove', 'circus', 'witch'] as SideId[])
    it(`запись команд даёт тот же бой: ${side}`, () => {
      const a = live(side, 4, 2400);
      expect(a.log.length).toBeGreaterThan(5);
      expect(a.log.some((c) => c.t === 'cast')).toBe(true);
      const { w: b } = skirmish(side, 'city', 1, 4);
      replay(b, a.log, a.tick);
      expect(b.tick).toBe(a.tick);
      expect(b.digest()).toBe(a.digest());
      expect(b.log.length).toBe(a.log.length);
    });

  it('два одинаковых боя ИИ против ИИ совпадают', () => {
    const run = () => {
      const { w } = skirmish('witch', 'circus', 1, 9, true);
      for (let i = 0; i < 3000; i++) {
        w.step();
        w.events.length = 0;
      }
      return w.digest();
    };
    expect(run()).toBe(run());
  });

  it('чужими юнитами командовать нельзя', () => {
    const { w } = skirmish('grove', 'city', 1, 4);
    const foe = w.list.find((e) => e.owner !== HUMAN && e.isUnit && e.def.worker)!;
    const before = foe.orders.length ? foe.orders[0].t : '';
    w.exec({ t: 'halt', o: HUMAN, ids: [foe.id] });
    expect(foe.orders.length ? foe.orders[0].t : '').toBe(before);
  });
});
