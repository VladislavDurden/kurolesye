import { describe, expect, it } from 'vitest';
import { ABILITIES, BUFFS } from '../src/data/abilities';
import { ROLES, best, edge } from '../src/data/counters';
import { FACTIONS, PLAYABLE } from '../src/data/factions';
import { DUEL } from '../src/data/forks';
import { skirmish } from '../src/data/missions';
import { UNITS } from '../src/data/units';
import type { Entity } from '../src/sim/entity';
import { FOE, HUMAN } from '../src/sim/types';
import { LEVELS } from '../src/sim/world';
import type { World } from '../src/sim/world';

const HEROES = PLAYABLE.flatMap((s) => FACTIONS[s].heroes);

const arena = (): World => {
  const { w } = skirmish('grove', 'city', 1, 4);
  w.rules.cycle = false;
  return w;
};
const put = (w: World, id: string, owner: number, x: number, level = 10): Entity => {
  const h = w.spawn(id, owner, x, 42);
  if (h.def.hero) {
    w.gainXp(h, LEVELS[level - 1] + 1);
    for (let i = 0; i < 20; i++) for (const a of h.def.abilities!) w.learn(h, a);
    h.hp = h.maxHp;
    h.mana = h.maxMana;
  }
  h.passive = true;
  return h;
};
const run = (w: World, n: number): void => {
  for (let i = 0; i < n; i++) {
    w.step();
    w.events.length = 0;
  }
};
const cast = (w: World, h: Entity, id: string, t: Entity): string | null => {
  h.mana = h.maxMana;
  h.cds = {};
  const err = w.useAbility(h, id, t.x, t.y, t.id);
  run(w, 2);
  return err;
};

describe('контрпики', () => {
  it('роль есть у каждого героя боя, у каждого есть кого бить и кого бояться', () => {
    for (const id of HEROES) {
      expect(ROLES[id], id).toBeTruthy();
      expect(HEROES.some((q) => edge(id, q) > 0), `${id} никого не бьёт`).toBe(true);
      expect(HEROES.some((q) => edge(id, q) < 0), `${id} никого не боится`).toBe(true);
    }
    for (const s of PLAYABLE)
      for (const foe of HEROES) {
        const top = best(FACTIONS[s].heroes, [foe])[0];
        expect(edge(top, foe), `${s} против ${foe}`).toBeGreaterThanOrEqual(0);
      }
  });

  it('правки боя ссылаются на настоящие умения и состояния', () => {
    for (const [id, t] of Object.entries(DUEL)) {
      expect(ABILITIES[id], id).toBeTruthy();
      expect(t.ab).toBe(id);
      for (const [a, b] of Object.entries(t.swap ?? {})) expect(BUFFS[a] && BUFFS[b], id).toBeTruthy();
      for (const f of t.add ?? []) if (f.do === 'buff') expect(BUFFS[f.buff], id).toBeTruthy();
    }
    for (const id of HEROES) for (const a of UNITS[id].abilities!) for (const f of ABILITIES[a].effects) if (f.do === 'buff') expect(BUFFS[f.buff], a).toBeTruthy();
  });

  it('немота запрещает умения, прилипание держит на месте, веник всё снимает', () => {
    const w = arena();
    const a = put(w, 'kadry', HUMAN, 40);
    const b = put(w, 'pedal', FOE, 43);
    expect(cast(w, a, 'hush', b)).toBeNull();
    expect(b.buff('mute')).toBeTruthy();
    expect(w.useAbility(b, 'dash', 41, 42, 0)).toMatch(/молчит/);
    w.addBuff(b, 'stuck', 3);
    const x = b.x;
    w.give(b, { t: 'move', x: 50, y: 42 });
    run(w, 20);
    expect(Math.abs(b.x - x)).toBeLessThan(0.3);
    b.items.push('venik');
    expect(w.useItem(b, 0)).toBeNull();
    expect(b.buffs.filter((q) => !BUFFS[q.id].good).length).toBe(0);
    run(w, 30);
    expect(Math.abs(b.x - x)).toBeGreaterThan(1);
  });

  it('ложка не пускает чужие умения, но удар проходит', () => {
    const w = arena();
    const p = put(w, 'pompo', HUMAN, 40);
    const pal = put(w, 'krivin', HUMAN, 41);
    const foe = put(w, 'yashka', FOE, 45);
    w.addBuff(pal, 'lost', 5);
    expect(cast(w, p, 'charm', pal)).toBeNull();
    expect(pal.buff('lost')).toBeUndefined();
    const hp = pal.hp;
    expect(cast(w, foe, 'stamp', pal)).toBeNull();
    expect(pal.buff('stun')).toBeUndefined();
    expect(pal.hp).toBeGreaterThanOrEqual(hp);
    w.harm(pal, 50, foe);
    expect(pal.hp).toBeLessThan(hp);
  });

  it('вид из дупла показывает невидимку, мука тоже', () => {
    const w = arena();
    const f = put(w, 'fuks', HUMAN, 40);
    const a = put(w, 'fantas', FOE, 47.5);
    w.addBuff(a, 'vanish', 20);
    expect(w.hidden(a, HUMAN)).toBe(true);
    expect(cast(w, f, 'hollow', a)).toBeNull();
    expect(w.hidden(a, HUMAN)).toBe(false);
    a.buffs = [];
    w.addBuff(a, 'vanish', 20);
    f.items.push('muka');
    w.useItem(f, 0);
    expect(w.hidden(a, HUMAN)).toBe(false);
  });

  it('жёлудь выбивает дух, кристалл мешает лечиться, список убирает двойника', () => {
    const w = arena();
    const f = put(w, 'fuks', HUMAN, 40);
    const foe = put(w, 'zhele', FOE, 44);
    foe.mana = 100;
    cast(w, f, 'acorn', foe);
    expect(foe.mana).toBeLessThan(15);
    foe.hp = 100;
    w.addBuff(foe, 'dry', 10);
    run(w, 40);
    const slow = foe.hp - 100;
    foe.buffs = [];
    foe.hp = 100;
    run(w, 40);
    expect(foe.hp - 100).toBeGreaterThan(slow * 2);
    const k = put(w, 'kadry', HUMAN, 41);
    const twin = w.copy(foe, FOE, 30);
    twin.passive = true;
    cast(w, k, 'unlist', twin);
    expect(twin.dead).toBe(true);
  });

  it('чужое лицо забирает усиления', () => {
    const w = arena();
    const l = put(w, 'liki', HUMAN, 40);
    const foe = put(w, 'pedal', FOE, 43);
    w.addBuff(foe, 'pressed', 10);
    cast(w, l, 'newface', foe);
    expect(foe.buff('pressed')).toBeUndefined();
    expect(l.buff('pressed')).toBeTruthy();
  });

  it('в кампании умения прежние', () => {
    const w = arena();
    const j = put(w, 'joe', HUMAN, 40);
    expect(w.tuned(j, ABILITIES.holes).effects.some((f) => f.do === 'buff' && f.buff === 'sieve')).toBe(true);
    w.rules.skirmish = false;
    expect(w.tuned(j, ABILITIES.holes)).toBe(ABILITIES.holes);
  });

  it('чужие команды: нельзя нанять чего попало и крикнуть чужое умение', () => {
    const w = arena();
    const hall = w.mine(HUMAN).find((e) => e.def.drop)!;
    const h = put(w, 'akaky', HUMAN, 40);
    w.players[HUMAN].kuk = 9999;
    for (const c of [
      { t: 'train', id: hall.id, def: 'osmagr' },
      { t: 'train', id: hall.id, def: 'нет такого' },
      { t: 'cast', id: h.id, def: 'closed', x: 40, y: 42 },
      { t: 'learn', id: h.id, def: 'constructor' },
      { t: 'buy', id: hall.id, def: 'perchatka' },
      { t: 'recruit', id: hall.id, def: 'kazimir' },
      { t: 'build', id: h.id, def: 'altar', x: 20, y: 20 },
    ] as const)
      expect(w.exec({ ...c, o: HUMAN }), c.def).toBe('Так нельзя');
    expect(w.players[HUMAN].kuk).toBe(9999);
    w.players[HUMAN].cap = 80;
    expect(w.exec({ t: 'train', id: hall.id, def: hall.def.trains![0], o: HUMAN })).toBeNull();
  });
});
