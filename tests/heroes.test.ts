import { describe, expect, it } from 'vitest';
import { ABILITIES, ITEMS } from '../src/data/abilities';
import { FACTIONS, PLAYABLE } from '../src/data/factions';
import { skirmish } from '../src/data/missions';
import { UNITS } from '../src/data/units';
import { hasModel } from '../src/render/models';
import { HUMAN, val } from '../src/sim/types';
import { LEVELS, World } from '../src/sim/world';

const duel = () => {
  const { w } = skirmish('grove', 'city', 1, 4);
  return w;
};
const hero = (w: World, id: string, level = 1) => {
  const h = w.spawn(id, HUMAN, 20, 20);
  if (level > 1) w.gainXp(h, LEVELS[level - 1] + 1);
  return h;
};

describe('герои для боя', () => {
  it('у каждой фракции четверо героев, у каждого четыре умения, рост и четыре развилки', () => {
    for (const s of PLAYABLE) {
      expect(FACTIONS[s].heroes.length, s).toBe(4);
      for (const id of FACTIONS[s].heroes) {
        const d = UNITS[id];
        expect(d.hero, id).toBe(true);
        expect(d.abilities?.length, id).toBe(4);
        expect(d.grow, id).toBeTruthy();
        expect(d.forks?.length, id).toBe(4);
        expect(hasModel(id), id).toBe(true);
        const pts = d.abilities!.reduce((n, a) => n + ABILITIES[a].ranks, 0);
        expect(pts, id).toBe(LEVELS.length);
        for (const f of d.forks!) for (const t of f.tune ?? []) expect(d.abilities, `${id}: ${f.id} -> ${t.ab}`).toContain(t.ab);
        for (const at of [4, 8]) expect(d.forks!.filter((f) => f.at === at).length, id).toBe(2);
      }
    }
  });

  it('потолок 10 уровень, на десятом все очки потрачены на все ступени', () => {
    const w = duel();
    const h = hero(w, 'akaky', 10);
    expect(h.level).toBe(10);
    expect(h.points).toBe(10);
    for (let i = 0; i < 20; i++) for (const a of h.def.abilities!) w.learn(h, a);
    expect(h.points).toBe(0);
    for (const a of h.def.abilities!) expect(h.ranks[a]).toBe(ABILITIES[a].ranks);
  });

  it('рост свой у каждого героя в бою, а в кампании прежний', () => {
    const w = duel();
    const joe = hero(w, 'joe', 5);
    const fan = hero(w, 'fantas', 5);
    expect(joe.maxHp - UNITS.joe.hp).toBe(4 * 75 + (UNITS.joe.grow!.hp0 ?? 0));
    expect(fan.maxMana - 150).toBe(4 * 26);
    expect(w.armor(joe)).toBeCloseTo((UNITS.joe.armor ?? 0) + 4 * 0.5);
    w.rules.skirmish = false;
    const k = hero(w, 'joe', 5);
    expect(k.maxHp - UNITS.joe.hp).toBe(4 * 60);
  });

  it('развилка выбирается одна на уровень и меняет умение', () => {
    const w = duel();
    const a = hero(w, 'akaky', 3);
    expect(w.fork(a, 'thick')).toMatch(/уровне 4/);
    w.gainXp(a, LEVELS[3] - a.xp + 1);
    expect(w.forkDue(a)).toBe(true);
    expect(w.fork(a, 'thick')).toBeNull();
    expect(w.fork(a, 'nofrog')).toBe('Выбор уже сделан');
    expect(w.forkDue(a)).toBe(false);
    const t = w.tuned(a, ABILITIES.pollen);
    expect(t.radius).toBeCloseTo(3.2 * 1.3);
    expect(a.has('frogFear')).toBe(true);
    const b = hero(w, 'akaky', 4);
    w.fork(b, 'nofrog');
    expect(b.has('frogFear')).toBe(false);
  });

  it('развилка снимает цену умения', () => {
    const w = duel();
    const k = hero(w, 'krivin', 4);
    expect(w.tuned(k, ABILITIES.taste).cost).toBeTruthy();
    w.fork(k, 'cellar');
    expect(w.tuned(k, ABILITIES.taste).cost).toBeUndefined();
    const p = hero(w, 'pedal', 8);
    w.fork(p, 'tank');
    const dash = w.tuned(p, ABILITIES.dash);
    expect(dash.effects.some((f) => f.do === 'hurt')).toBe(false);
    expect(val((dash.effects.find((f) => f.do === 'damage') as { n: number[] }).n, 3)).toBeCloseTo(110 * 1.3 * 1.2);
  });

  it('развилки сохраняются, когда герой пал и его выкупили', () => {
    const w = duel();
    const h = hero(w, 'joe', 4);
    w.fork(h, 'aged');
    const armor = w.armor(h);
    w.harm(h, 99999, null);
    const fallen = w.players[HUMAN].fallen.find((f) => f.def === 'joe')!;
    expect(fallen.forks).toEqual(['aged']);
    const n = w.spawn('joe', HUMAN, 22, 22);
    w.restore(n, fallen);
    expect(w.armor(n)).toBeCloseTo(armor);
  });

  it('второй герой только после старшего здания, больше трёх нельзя, новые герои только в бою', () => {
    const w = duel();
    const altar = w.spawn('altar', HUMAN, 20, 24);
    w.players[HUMAN].kuk = 5000;
    w.players[HUMAN].eda = 5000;
    w.players[HUMAN].cap = 80;
    expect(w.train(altar, 'akaky')).toBeNull();
    expect(w.train(altar, 'pedal')).toMatch(/Сухостой/);
    w.spawn('suhostoy', HUMAN, 26, 26);
    expect(w.train(altar, 'pedal')).toBeNull();
    expect(w.train(altar, 'sator')).toBeNull();
    w.spawn('akaky', HUMAN, 10, 10);
    expect(w.heroGate(HUMAN, 'sator')).toBe('Героев уже трое');
    w.rules.skirmish = false;
    expect(w.heroGate(HUMAN, 'sator')).toMatch(/только в бою/);
    expect(w.heroGate(HUMAN, 'pedal')).toBeNull();
  });

  it('предметы: шесть карманов, шляпа даёт здоровье, лист сбрасывает умения, свисток зовёт домой', () => {
    const w = duel();
    const shop = w.list.find((e) => e.def.id === 'lavka')!;
    const h = w.spawn('akaky', HUMAN, shop.x, shop.y + 2.5);
    w.gainXp(h, LEVELS[2] + 1);
    w.learn(h, 'pollen');
    w.learn(h, 'look');
    w.players[HUMAN].kuk = 5000;
    w.players[HUMAN].eda = 5000;
    const hp = h.maxHp;
    for (const id of ['shlyapa', 'listok', 'svistok', 'korka', 'kolokol', 'meshok']) expect(w.buy(HUMAN, shop, id), id).toBeNull();
    expect(w.buy(HUMAN, shop, 'glaz')).toMatch(/карманы/);
    expect(h.maxHp).toBe(hp + 150);
    expect(w.useItem(h, h.items.indexOf('listok'))).toBeNull();
    expect(h.points).toBe(3);
    expect(h.ranks.pollen).toBe(0);
    w.useItem(h, h.items.indexOf('svistok'));
    const hall = w.mine(HUMAN).find((e) => e.def.drop)!;
    expect(Math.hypot(h.x - hall.x, h.y - hall.y)).toBeLessThan(6);
    expect(Object.keys(ITEMS).length).toBe(16);
  });

  it('Казимир из корчмы таскает кукичи ударом', () => {
    const w = duel();
    w.players[1].kuk = 100;
    const k = w.spawn('kazimir', HUMAN, 40, 40);
    const t = w.spawn('batrakan', 1, 40.5, 40);
    const before = w.players[HUMAN].kuk;
    w.give(k, { t: 'attack', id: t.id });
    for (let i = 0; i < 60; i++) w.step();
    expect(w.players[HUMAN].kuk).toBeGreaterThan(before);
    expect(w.players[1].kuk).toBeLessThan(100);
  });

  it('ИИ в бою выбирает развилки', () => {
    const w = duel();
    const h = w.spawn('medal', 1, 60, 60);
    w.gainXp(h, LEVELS[7] + 1);
    for (let i = 0; i < 40; i++) w.step();
    expect(h.forks.length).toBe(2);
  });
});
