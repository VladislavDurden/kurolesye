import { describe, expect, it } from 'vitest';
import { ABILITIES, BUFFS } from '../src/data/abilities';
import { FACTIONS, PLAYABLE } from '../src/data/factions';
import { BACK, MISSIONS, BONUS, skirmish } from '../src/data/missions';
import { UNITS, def } from '../src/data/units';
import { Grid, T } from '../src/sim/grid';
import { Mission } from '../src/sim/mission';
import { CALM, FOE, HUMAN, WILD } from '../src/sim/types';
import { World } from '../src/sim/world';

const flat = (sides: ['grove', 'city'] = ['grove', 'city']) => new World({ w: 40, h: 40, sides, fog: false, seed: 3 });
const run = (w: World, sec: number) => {
  for (let i = 0; i < sec * 20; i++) {
    w.step();
    w.events.length = 0;
  }
};

describe('данные', () => {
  it('все ссылки между юнитами, зданиями и умениями существуют', () => {
    for (const u of Object.values(UNITS)) {
      for (const id of [...(u.builds ?? []), ...(u.trains ?? []), ...(u.needs ?? []), ...(u.hires ?? []), ...(u.pairWith ? [u.pairWith] : [])]) expect(UNITS[id], `${u.id} -> ${id}`).toBeTruthy();
      for (const a of u.abilities ?? []) expect(ABILITIES[a], `${u.id} -> ${a}`).toBeTruthy();
    }
    for (const a of Object.values(ABILITIES)) for (const f of a.effects) if (f.do === 'buff') expect(BUFFS[f.buff], `${a.id} -> ${f.buff}`).toBeTruthy();
    for (const s of PLAYABLE) for (const id of [FACTIONS[s].hall, FACTIONS[s].worker, FACTIONS[s].feeder, FACTIONS[s].altar, ...FACTIONS[s].heroes]) expect(def(id)).toBeTruthy();
  });
});

describe('поиск пути', () => {
  it('обходит стену и не застревает у недостижимой цели', () => {
    const g = new Grid(20, 20);
    for (let y = 0; y < 18; y++) g.set(10, y, T.tree);
    const p = g.path(5, 5, 15, 5);
    expect(p.slice(-2)).toEqual([15, 5]);
    for (let y = 18; y < 20; y++) g.set(10, y, T.tree);
    expect(g.path(5, 5, 15, 5).length).toBeGreaterThan(0);
  });
});

describe('экономика', () => {
  it('рабочие носят кукичи и строят кухню', () => {
    const w = flat();
    w.spawn('pen', HUMAN, 20, 20);
    const n = w.spawn('yablonya', CALM, 27, 20);
    const a = w.spawn('gribnik', HUMAN, 23, 23);
    w.give(a, { t: 'gather', id: n.id });
    const k = w.players[HUMAN].kuk;
    run(w, 40);
    expect(w.players[HUMAN].kuk).toBeGreaterThan(k + 15);
    expect(w.buildAt(a, 'kuhnya', 14, 14)).toBeNull();
    run(w, 40);
    expect(w.mine(HUMAN, 'kuhnya')[0].built).toBe(1);
    expect(w.players[HUMAN].cap).toBe(18);
  });

  it('рабочий рубит дерево: клетка открывается, дерево приходит на склад', () => {
    const w = flat();
    w.spawn('pen', HUMAN, 20, 20);
    w.grid.set(25, 20, T.tree);
    w.grid.wood[20 * 40 + 25] = 30;
    const a = w.spawn('gribnik', HUMAN, 23, 23);
    expect(w.grid.walk(25.5, 20.5)).toBe(false);
    expect(w.smart(HUMAN, [a.id], 25.5, 20.5, 0)).toBe('gather');
    const les = w.players[HUMAN].les;
    run(w, 60);
    expect(w.players[HUMAN].les).toBe(les + 30);
    expect(w.grid.walk(25.5, 20.5)).toBe(true);
    expect(w.felled).toBe(1);
  });

  it('зверь убегает и оставляет узелок, рабочий несёт еду на кухню', () => {
    const w = flat();
    w.spawn('pen', HUMAN, 20, 20);
    w.spawn('kuhnya', HUMAN, 28, 28);
    const o = w.spawn('ovca', CALM, 31, 31);
    const a = w.spawn('gribnik', HUMAN, 29, 31);
    w.give(a, { t: 'hunt', id: o.id });
    const eda = w.players[HUMAN].eda;
    run(w, 25);
    expect(o.dead).toBe(true);
    run(w, 90);
    expect(w.players[HUMAN].eda).toBe(eda + 90);
  });

  it('боец съедает узелок и лечится', () => {
    const w = flat();
    const n = w.spawn('uzelok', CALM, 12, 12);
    const p = w.spawn('klerk', HUMAN, 10, 10);
    p.hp = 20;
    expect(w.smart(HUMAN, [p.id], 12, 12, n.id)).toBe('use');
    run(w, 5);
    expect(n.dead).toBe(true);
    expect(p.hp).toBeGreaterThan(80);
  });

  it('стадо возвращается, пока цело место', () => {
    const w = flat();
    w.herd('zayac', 20, 20, 2);
    w.vanish(w.first(CALM, 'zayac')!);
    run(w, 60);
    expect(w.mine(CALM, 'zayac').length).toBe(2);
  });

  it('деревья и обрывы закрывают обзор, с горы видно вниз', () => {
    const w = new World({ w: 40, h: 40, sides: ['grove', 'city'], seed: 3 });
    for (let y = 0; y < 40; y++) for (let x = 20; x < 23; x++) w.grid.set(x, y, T.tree);
    w.spawn('klerk', HUMAN, 17, 20);
    run(w, 1);
    expect(w.fog.get(18, 20)).toBe(2);
    expect(w.fog.get(24, 20)).toBe(0);
    const v = new World({ w: 40, h: 40, sides: ['grove', 'city'], seed: 3 });
    for (let y = 0; y < 40; y++) for (let x = 20; x < 40; x++) v.grid.lvl[y * 40 + x] = 8;
    v.spawn('klerk', HUMAN, 17, 20);
    run(v, 1);
    expect(v.fog.get(22, 20)).toBe(0);
    v.spawn('klerk', HUMAN, 23, 20);
    run(v, 1);
    expect(v.fog.get(18, 20)).toBe(2);
  });

  it('пара пацаноидов нанимается вместе, поодиночке слабее', () => {
    const w = flat();
    w.spawn('pen', HUMAN, 20, 20);
    const b = w.spawn('parnaya', HUMAN, 26.5, 20.5);
    run(w, 1);
    expect(w.train(b, 'patsanoid')).toBeNull();
    run(w, 22);
    const [p, q] = w.mine(HUMAN, 'patsanoid');
    expect(p.pair).toBe(q.id);
    const together = w.power(p);
    w.take(q, null);
    expect(w.power(p)).toBeLessThan(together * 0.7);
  });
});

describe('бой', () => {
  it('бобыль кокается, окумекивается и нанимается', () => {
    const w = flat();
    const a = w.spawn('arepych', HUMAN, 10, 10);
    const b = w.spawn('bobyl', WILD, 12, 10);
    run(w, 20);
    expect(b.kok).toBe(1);
    run(w, 25);
    expect(b.kok).toBe(2);
    w.smart(HUMAN, [a.id], b.x, b.y, b.id);
    run(w, 6);
    expect(b.owner).toBe(HUMAN);
  });

  it('герой попадает в хлев и выкупается с уровнем', () => {
    const w = flat();
    w.spawn('pen', HUMAN, 20, 20);
    const al = w.spawn('altar', HUMAN, 27, 20);
    const h = w.spawn('akaky', HUMAN, 10, 10);
    w.gainXp(h, 400);
    expect(h.level).toBe(3);
    w.take(h, null);
    run(w, 1);
    w.players[HUMAN].kuk = 500;
    expect(w.train(al, 'akaky')).toBeNull();
    run(w, 30);
    expect(w.first(HUMAN, 'akaky')?.level).toBe(3);
  });

  it('роса прячет от кваканья, без росы Акакий пугается', () => {
    const w = flat();
    const a = w.spawn('akaky', HUMAN, 10, 10);
    w.spawn('frog', CALM, 12, 10);
    w.grid.set(10, 10, T.dew);
    run(w, 6);
    expect(Math.hypot(a.x - 10, a.y - 10)).toBeLessThan(1);
    w.grid.set(10, 10, T.grass);
    run(w, 6);
    expect(a.x).toBeLessThan(9.5);
  });

  it('умение Педали требует нажатия', () => {
    const w = flat();
    const p = w.spawn('pedal', HUMAN, 10, 10);
    const a = w.spawn('patsanoid', HUMAN, 11, 10);
    w.learn(p, 'press');
    expect(w.useAbility(p, 'press', 0, 0, a.id)).toBeNull();
    run(w, 1);
    expect(a.buff('pressed')).toBeTruthy();
    const cd = p.cds.press;
    run(w, 6);
    expect(p.cds.press).toBeGreaterThan(cd - 6 + 5);
  });

  it('ОНО забирает щекотуна днём', () => {
    const w = flat();
    w.rules.ono = true;
    const s = w.spawn('shchekun', HUMAN, 20, 20);
    w.callOno(20, 20);
    for (let i = 0; i < 400; i++) {
      s.strikeAt = w.tick;
      w.step();
    }
    expect(s.dead).toBe(true);
  });

  it('батраканы перебирают бумажки, получают кукиши и меняют их на мякиши', () => {
    const w = new World({ w: 60, h: 60, sides: ['city', 'grove'], fog: false });
    const k = w.spawn('kontorka', HUMAN, 20, 20);
    w.spawn('stolovaya', HUMAN, 30, 20);
    const us = [0, 1, 2].map((i) => w.spawn('batrakan', HUMAN, 14 + i, 26));
    w.smart(HUMAN, us.map((e) => e.id), k.x, k.y, k.id);
    run(w, 30);
    expect(us.every((e) => e.desk)).toBe(true);
    const p = w.players[HUMAN];
    expect(p.report!.got).toBeGreaterThan(15);
    const kuk = p.kuk;
    run(w, 91);
    expect(p.report!.ok).toBe(1);
    expect(p.kuk).toBeGreaterThan(kuk + 100);
    expect(us.some((e) => e.kukish > 0)).toBe(true);
    run(w, 25);
    expect(p.myak).toBeGreaterThanOrEqual(10);
    expect(us.every((e) => e.kukish === 0 && e.orders[0]?.t === 'paper')).toBe(true);
    const s = w.spawn('klerk', HUMAN, 40, 40);
    s.hp = 50;
    expect(w.feast(HUMAN)).toBeNull();
    run(w, 10);
    expect(s.hp).toBeGreaterThan(90);
  });

  it('за проваленный месяц кукишей не дают, без Столовой они остаются в кармане', () => {
    const w = new World({ w: 60, h: 60, sides: ['city', 'grove'], fog: false });
    w.spawn('kontorka', HUMAN, 20, 20);
    const us = [0, 1, 2].map((i) => w.spawn('batrakan', HUMAN, 14 + i, 26));
    run(w, 121);
    expect(w.players[HUMAN].report!.ok).toBe(0);
    expect(us.every((e) => e.kukish === 0)).toBe(true);
    for (const e of us) expect(w.sit(e)).toBeNull();
    run(w, 121);
    expect(w.players[HUMAN].report!.ok).toBe(1);
    expect(us.every((e) => e.kukish > 0)).toBe(true);
    expect(w.players[HUMAN].myak).toBe(0);
  });

  it('за столами Конторки восемь мест', () => {
    const w = new World({ w: 60, h: 60, sides: ['city', 'grove'], fog: false });
    const k = w.spawn('kontorka', HUMAN, 20, 20);
    const us = Array.from({ length: 10 }, (_, i) => w.spawn('batrakan', HUMAN, 14 + i, 28));
    w.smart(HUMAN, us.map((e) => e.id), k.x, k.y, k.id);
    run(w, 25);
    expect(us.filter((e) => e.desk).length).toBe(8);
    const at = us.filter((e) => e.desk).map((e) => `${e.seat}`);
    expect(new Set(at).size).toBe(8);
  });

  it('трубы перебрасывают войска', () => {
    const w = new World({ w: 60, h: 60, sides: ['witch', 'city'], fog: false });
    w.spawn('logovo', HUMAN, 10, 10);
    const t = w.spawn('truba', HUMAN, 50, 50);
    const u = w.spawn('vedma', HUMAN, 48, 48);
    w.smart(HUMAN, [u.id], t.x, t.y, t.id);
    run(w, 3);
    expect(u.x).toBeLessThan(20);
  });

  it('шатёр переезжает', () => {
    const w = new World({ w: 60, h: 60, sides: ['circus', 'city'], fog: false });
    const s = w.spawn('shapito', HUMAN, 10, 10);
    w.move([s.id], 30, 30);
    run(w, 30);
    expect(Math.hypot(s.x - 30, s.y - 30)).toBeLessThan(3);
    expect(w.grid.walk(s.x, s.y)).toBe(false);
    expect(w.grid.walk(10, 10)).toBe(true);
  });
});

describe('миссии', () => {
  for (const d of [...MISSIONS, BONUS, ...BACK])
    it(`${d.n}. ${d.title}: запускается и минуту идёт без ошибок`, () => {
      const m = new Mission(d, { kazna: 'self', medal: 'spared', arepych: 'hunter' }, 8);
      expect(m.goals.length === 0 || m.goals[0].text.length > 0).toBe(true);
      for (let i = 0; i < 1200; i++) {
        m.w.step();
        m.w.events.length = 0;
      }
      expect(m.w.over).toBeNull();
      for (const e of m.w.list) expect(Number.isFinite(e.x + e.y + e.hp), e.def.id).toBe(true);
    });
});

describe('компьютер против компьютера, 10 минут', () => {
  const games: [typeof PLAYABLE[number], typeof PLAYABLE[number]][] = [['grove', 'city'], ['circus', 'witch'], ['city', 'circus'], ['witch', 'grove']];
  for (const [a, b] of games)
    it(`${a} против ${b}`, { timeout: 120000 }, () => {
      const { w } = skirmish(a, b, 1, 5, true);
      let fights = 0;
      const t0 = performance.now();
      for (let i = 0; i < 12000 && !w.over; i++) {
        w.step();
        for (const e of w.events) if (e.t === 'hit') fights++;
        w.events.length = 0;
      }
      const ms = (performance.now() - t0) / w.tick;
      const s = w.players.slice(0, 2).map((p) => `${p.side}: нанято ${p.stats.trained}, построено ${p.stats.built}, потеряно ${p.stats.lost}, еда ${p.food}/${p.cap}, кукичи ${Math.round(p.kuk)}, пыльца ${Math.round(p.les)}`);
      console.log(`${a}/${b}`, w.over ?? 'ничья', `${Math.round(w.tick / 20)}с`, `${ms.toFixed(2)} мс/шаг`, s.join(' | '));
      for (const p of w.players.slice(0, 2)) expect(p.stats.trained).toBeGreaterThan(15);
      expect(fights).toBeGreaterThan(100);
      expect(ms).toBeLessThan(20);
    });
});
