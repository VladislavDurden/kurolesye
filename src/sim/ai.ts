import { ABILITIES, BUFFS } from '../data/abilities';
import { best } from '../data/counters';
import { FACTIONS } from '../data/factions';
import { def } from '../data/units';
import type { Entity } from './entity';
import { RES, val } from './types';
import type { Res } from './types';
import { FEAST } from './world';
import type { World } from './world';
import { atan2, cos, hypot, sin } from './fmath';

export interface AiOpts {
  level?: number;
  first?: number;
  peaceful?: boolean;
  wave?: number;
}

const cursed = (e: Entity): boolean =>
  e.buffs.some((b) => {
    const d = BUFFS[b.id];
    return !d.good && (d.stun || d.mute || d.root || d.disarm || d.panic || d.dry);
  });

export class Ai {
  private mode: 'gather' | 'attack' = 'gather';
  private wave: number;
  private sent = 0;
  private attackAt: number;
  private readonly level: number;
  peaceful: boolean;
  private pool: string[] = [];

  constructor(private readonly w: World, readonly pid: number, o: AiOpts = {}) {
    w.players[pid].manual = false;
    this.level = o.level ?? 1;
    this.wave = o.wave ?? 6 + this.level;
    this.attackAt = (o.first ?? [320, 240, 190][this.level]) * 20;
    this.peaceful = o.peaceful ?? false;
  }

  update(): void {
    const { w } = this;
    if ((w.tick + this.pid * 7) % 20) return;
    const mine = w.mine(this.pid);
    if (!mine.length) return;
    const p = w.players[this.pid];
    const f = FACTIONS[p.side];
    if (this.level === 2 && w.tick % 60 < 20) p.kuk += 2;
    const hall = mine.find((e) => e.def.drop && e.built >= 1);
    const workers = mine.filter((e) => e.def.worker);
    const army = mine.filter((e) => e.isUnit && !e.def.worker && !e.has('auto') && e.def.attack);
    const buildings = mine.filter((e) => e.isBuilding);
    if (hall) {
      this.economy(hall, workers, buildings);
      const saving = this.construct(hall, workers, buildings, army.length);
      this.recruit(buildings, army, saving);
    }
    if (p.myak >= FEAST && army.filter((e) => e.hp < e.maxHp * 0.6).length > 2) w.feast(this.pid);
    for (const h of army) if (h.def.hero || h.def.abilities) this.magic(h);
    this.tactics(army, buildings, hall);
    void f;
  }

  private economy(hall: Entity, workers: Entity[], buildings: Entity[]): void {
    const { w } = this;
    const office = w.office(this.pid, hall.x, hall.y);
    const need = w.players[this.pid].report?.need ?? 0;
    if (office && need) {
      const want = Math.min(Math.ceil(need / 32), Math.floor(workers.length / 2));
      let n = workers.filter((e) => e.orders.some((o) => o.t === 'paper')).length;
      for (const e of workers) {
        if (n >= want) break;
        if (e.orders[0]?.t === 'gather' && !e.carry && w.sit(e) === null) n++;
      }
    }
    const open = buildings.filter((b) => b.built < 1 && !workers.some((e) => e.orders[0]?.t === 'work' && e.orders[0].id === b.id));
    if (w.tick % 200 < 20) {
      const p = w.players[this.pid];
      const over = RES.find((r) => r !== 'kuk' && p[r] > 300);
      const e = over && p.kuk < 200 ? workers.find((q) => !q.carry && w.jobOf(q) === over) : undefined;
      if (e) w.send(e, 'kuk', 40);
    }
    for (const e of workers) {
      if (e.orders.length) continue;
      const b = open.pop();
      if (b) {
        w.give(e, { t: 'work', id: b.id });
        continue;
      }
      const res = this.wanted(workers);
      if (!w.send(e, res, 34) && !RES.some((r) => r !== res && w.send(e, r, 60)) && office) w.sit(e);
    }
    if (workers.length < 10 + this.level * 2 && !hall.queue.length) w.train(hall, FACTIONS[w.players[this.pid].side].worker);
  }

  private wanted(workers: Entity[]): Res {
    const { w } = this;
    const p = w.players[this.pid];
    const n: Record<Res, number> = { kuk: 0, les: 0, eda: 0 };
    for (const e of workers) {
      const r = w.jobOf(e);
      if (r) n[r]++;
    }
    const share: Record<Res, number> = { kuk: 6, les: p.les > 240 ? 0.4 : p.les > 120 ? 1.5 : 2.8, eda: p.eda > 240 ? 0.4 : p.eda > 120 ? 1.4 : 2.4 };
    return [...RES].sort((a, b) => n[a] / share[a] - n[b] / share[b])[0];
  }

  private spot(hall: Entity, id: string): [number, number] | null {
    const { w } = this;
    const size = def(id).size!;
    const tower = !!def(id).attack || size === 1;
    const toX = Math.sign(w.grid.w / 2 - hall.x) || 1;
    const toY = Math.sign(w.grid.h / 2 - hall.y) || 1;
    for (let i = 0; i < 60; i++) {
      const r = (tower ? 6 : 5) + w.rng.next() * 8;
      const a = tower ? atan2(toY, toX) + w.rng.range(-0.9, 0.9) : w.rng.range(0, 6.28);
      const x = Math.round(hall.x + cos(a) * r) + (size % 2 ? 0.5 : 0);
      const y = Math.round(hall.y + sin(a) * r) + (size % 2 ? 0.5 : 0);
      if (!w.grid.even(x, y, size) || !w.grid.clear(x, y, size + 2)) continue;
      if (w.list.some((n) => n.def.res && hypot(n.x - x, n.y - y) < 4.2 + size / 2 && hypot(n.x - hall.x, n.y - hall.y) < 16 && hypot(hall.x - x, hall.y - y) < hypot(hall.x - n.x, hall.y - n.y))) continue;
      return [x, y];
    }
    return null;
  }

  private construct(hall: Entity, workers: Entity[], buildings: Entity[], army: number): boolean {
    const { w } = this;
    const p = w.players[this.pid];
    const f = FACTIONS[p.side];
    const busy = workers.filter((e) => e.orders[0]?.t === 'build');
    if (busy.length) return army > 3;
    const count = (id: string) => buildings.filter((b) => b.def.id === id).length;
    let want: string | null = null;
    const feeding = buildings.some((b) => b.def.id === f.feeder && b.built < 1);
    if (p.cap < 60 && p.food + 5 > p.cap && !feeding) want = f.feeder;
    else
      for (const [id, n] of f.ai.build)
        if (count(id) < n) {
          if (w.lacks(this.pid, def(id).needs)) continue;
          want = id;
          break;
        }
    if (!want) return false;
    if (w.canPay(this.pid, def(want).cost)) return army > 4 || want === f.feeder;
    const at = this.spot(hall, want);
    const worker = workers.find((e) => e.orders[0]?.t === 'gather' && !e.carry) ?? workers.find((e) => e.orders[0]?.t !== 'work');
    if (at && worker) w.buildAt(worker, want, at[0], at[1]);
    return false;
  }

  private recruit(buildings: Entity[], army: Entity[], saving: boolean): void {
    const { w } = this;
    const p = w.players[this.pid];
    const f = FACTIONS[p.side];
    const altar = buildings.find((b) => b.def.id === f.altar && b.built >= 1);
    if (altar && !altar.queue.length) {
      const heroes = army.filter((e) => e.def.hero && !e.expire).length;
      if (w.rules.skirmish && !this.pool.length) {
        this.pool = [...f.heroes];
        for (let i = this.pool.length - 1; i > 0; i--) {
          const j = Math.floor(w.rng.range(0, i + 1));
          [this.pool[i], this.pool[j]] = [this.pool[j], this.pool[i]];
        }
      }
      const foes = w.list.filter((e) => !e.dead && e.def.hero && !e.expire && w.hostile(this.pid, e.owner) && e.owner !== 2).map((e) => e.def.id);
      const line = w.rules.skirmish ? best(this.pool, foes) : f.heroes;
      const fallen = line.filter((id) => w.heroState(this.pid, id) === 'fallen');
      for (const id of [...fallen, ...line.filter((q) => !fallen.includes(q))]) {
        const s = w.heroState(this.pid, id);
        if (s === 'alive') continue;
        if (s === 'fallen' || heroes === 0 || army.length > 6 + heroes * 4) {
          w.train(altar, id);
          break;
        }
      }
    }
    if (saving) return;
    for (const b of buildings) {
      if (b.built < 1 || b.queue.length > 1 || !b.def.trains || b.def.id === f.altar || b.def.drop) continue;
      const opts = f.ai.army.filter(([id]) => b.def.trains!.includes(id));
      const sum = opts.reduce((s, o) => s + o[1], 0);
      if (!sum) continue;
      let r = w.rng.range(0, sum);
      for (const [id, n] of opts) {
        r -= n;
        if (r <= 0) {
          w.train(b, id);
          break;
        }
      }
    }
  }

  private tactics(army: Entity[], buildings: Entity[], hall: Entity | undefined): void {
    const { w } = this;
    if (!army.length) return;
    const cx = army.reduce((s, e) => s + e.x, 0) / army.length;
    const cy = army.reduce((s, e) => s + e.y, 0) / army.length;
    let threat: Entity | null = null;
    for (const b of buildings) {
      w.near(b.x, b.y, 12, (o) => {
        if (!threat && o.isUnit && !o.kok && w.hostile(this.pid, o.owner) && !w.hidden(o, this.pid) && o.owner !== 2) threat = o;
      });
      if (threat) break;
    }
    if (threat) {
      const t = threat as Entity;
      for (const e of army) if (hypot(e.x - t.x, e.y - t.y) < 45 && e.orders[0]?.t !== 'cast' && !e.target) w.give(e, { t: 'amove', x: t.x, y: t.y });
      return;
    }
    if (this.mode === 'gather') {
      const hx = hall ? hall.x + Math.sign(w.grid.w / 2 - hall.x) * 5 : cx;
      const hy = hall ? hall.y + Math.sign(w.grid.h / 2 - hall.y) * 5 : cy;
      for (const e of army) if (!e.orders.length && !e.target && hypot(e.x - hx, e.y - hy) > 8) w.give(e, { t: 'amove', x: hx + w.rng.range(-3, 3), y: hy + w.rng.range(-3, 3) });
      if (!this.peaceful && army.length >= this.wave && w.tick >= this.attackAt) {
        this.mode = 'attack';
        this.sent = army.length;
      }
      return;
    }
    if (army.length < this.sent * 0.35) {
      this.mode = 'gather';
      this.wave = Math.min(22, this.wave + 2);
      this.attackAt = w.tick + 20 * 60;
      if (hall) for (const e of army) w.give(e, { t: 'move', x: hall.x + w.rng.range(-4, 4), y: hall.y + 5 });
      return;
    }
    let goal: Entity | null = null;
    let score = Infinity;
    for (const o of w.list) {
      if (o.dead || o.owner === 2 || !w.hostile(this.pid, o.owner) || o.def.kind === 'thing' || w.hidden(o, this.pid)) continue;
      const s = hypot(o.x - cx, o.y - cy) + (o.isBuilding ? 0 : 30);
      if (s < score) {
        score = s;
        goal = o;
      }
    }
    if (!goal) return;
    const g = goal as Entity;
    for (const e of army) if ((!e.orders.length && !e.target) || (e.orders[0]?.t === 'amove' && w.tick % 200 < 20)) w.give(e, { t: 'amove', x: g.x + w.rng.range(-2, 2), y: g.y + w.rng.range(-2, 2) });
  }

  private magic(h: Entity): void {
    const { w } = this;
    if (h.points > 0) {
      const list = [...(h.def.abilities ?? [])].reverse();
      for (const id of list) if (!w.learn(h, id)) break;
    }
    if (w.rules.skirmish)
      for (const at of [4, 8]) {
        const pair = h.def.forks?.filter((f) => f.at === at) ?? [];
        if (h.level >= at && pair.length && !pair.some((f) => h.forks.includes(f.id))) w.fork(h, pair[(h.id + at) % pair.length].id);
      }
    const foes: Entity[] = [];
    const pals: Entity[] = [];
    w.near(h.x, h.y, 9, (o) => {
      if (!o.isUnit || o.kok || o.safe) return;
      if (w.hostile(h.owner, o.owner)) {
        if (!w.hidden(o, h.owner)) foes.push(o);
      } else if (w.players[o.owner].team === w.players[h.owner].team) pals.push(o);
    });
    if (!foes.length) return;
    for (const id of h.def.abilities ?? []) {
      const a = ABILITIES[id];
      const r = h.ranks[id] ?? 0;
      if (!r || !a.ai || (h.cds[id] ?? 0) > 0 || h.mana < val(a.mana, r)) continue;
      const foe = foes[0];
      let done: string | null = 'x';
      const lift = w.rules.skirmish ? w.tuned(h, a).effects : [];
      const saved = lift.some((f) => f.do === 'purge' && f.side === 'ally') ? pals.find((e) => (e !== h || a.target !== 'ally' || !a.price) && !e.def.worker && cursed(e)) : undefined;
      if (saved) done = w.useAbility(h, id, saved.x, saved.y, a.target === 'ally' ? saved.id : 0);
      else if (a.ai === 'heal') {
        const hurt = pals.find((e) => e.hp < e.maxHp * 0.6);
        if (hurt) done = w.useAbility(h, id, hurt.x, hurt.y, 0);
      } else if (a.ai === 'nuke') {
        const pick = lift.some((f) => f.do === 'dismiss' || f.do === 'steal' || f.do === 'purge') ? foes.find((e) => e.buffs.some((b) => BUFFS[b.id].good && b.until - w.tick > 40)) ?? foes.find((e) => e.expire) : undefined;
        const t = pick ?? foes.find((e) => e.def.hero && !e.expire) ?? foes.find((e) => e.def.hero) ?? foe;
        done = w.useAbility(h, id, t.x, t.y, t.id);
      } else if (a.ai === 'area') {
        if (foes.length >= 2) done = w.useAbility(h, id, foe.x, foe.y, 0);
      } else if (a.ai === 'buff') {
        const t = pals.find((e) => e !== h && e.def.attack && !e.def.worker && !e.def.hero);
        if (t) done = w.useAbility(h, id, t.x, t.y, t.id);
      } else if (a.ai === 'hurt') {
        if (h.hp < h.maxHp * 0.55) done = w.useAbility(h, id, h.x, h.y, 0);
      } else if (a.ai === 'flee') {
        if (h.hp < h.maxHp * 0.3) done = w.useAbility(h, id, h.x, h.y, a.target === 'ally' ? h.id : 0);
      } else if (foes.length >= 2) done = w.useAbility(h, id, h.x, h.y, 0);
      if (done === null) {
        if (h.thanks) w.thank(h);
        return;
      }
    }
  }
}
