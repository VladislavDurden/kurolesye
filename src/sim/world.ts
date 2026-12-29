import { ABILITIES, BUFFS, ITEMS } from '../data/abilities';
import { FACTIONS } from '../data/factions';
import { DUEL, DUEL_UNITS, SPIES } from '../data/forks';
import { def } from '../data/units';
import { Entity } from './entity';
import { Fog } from './fog';
import { Grid, T } from './grid';
import { Rng } from './rng';
import { CALM, FOE, HUMAN, RES, WILD, val } from './types';
import type { AbilityDef, Cmd, Cost, Effect, Ev, Fork, Grow, HeroSave, Logged, Num, Order, Player, Res, SideId, Trait } from './types';
import { atan2, cos, hypot, sin } from './fmath';

export const DT = 0.05;
export const LEVELS = [0, 120, 300, 540, 840, 1200, 1620, 2100, 2640, 3240];
export const GROW: Grow = { hp: 60, dmg: 3, mana: 20 };
export const MAX_FOOD = 80;
export const ARMY_EVERY = 600;
const CARRY: Record<Res, number> = { kuk: 6, les: 6, eda: 7 };
const GATHER = 3;
const SHARE: Record<Res, number> = { kuk: 6, les: 2.4, eda: 1.8 };
const HERD_EVERY = 1100;
export const OF_RES: Record<Res, string> = { kuk: 'кукичей', les: 'дерева', eda: 'еды' };
const PAPER = 3;
const DRY = 0.2;
export const DESKS: readonly (readonly [number, number])[] = [[-0.75, 3], [0.75, 3], [-2.25, 3], [2.25, 3], [-0.75, 4.7], [0.75, 4.7], [-2.25, 4.7], [2.25, 4.7], [-3.2, 0.6], [3.2, 0.6], [-3.2, -1], [3.2, -1]];
export const SEATS = 8;
export const FEAST = 10;

interface Shot {
  x: number;
  y: number;
  px: number;
  py: number;
  id: number;
  src: number;
  owner: number;
  dmg: number;
  kind: string;
  splash: number;
}

interface Zone {
  x: number;
  y: number;
  r: number;
  until: number;
  owner: number;
  heal: number;
  fx: string;
}

interface Mods {
  speed: number;
  atk: number;
  dmg: number;
  armor: number;
  hps: number;
  stun: boolean;
  disarm: boolean;
  invis: boolean;
  panic: boolean;
  split: boolean;
  mute: boolean;
  root: boolean;
  ward: boolean;
  bare: boolean;
  dry: boolean;
}

const price = (f: Effect): boolean =>
  f.do === 'hurt' || f.do === 'gaze' || f.do === 'thanks' || (f.do === 'buff' && !BUFFS[f.buff].good && (f.on === 'self' || f.side === 'ally'));

const PLAIN: Mods = { speed: 1, atk: 1, dmg: 1, armor: 0, hps: 0, stun: false, disarm: false, invis: false, panic: false, split: false, mute: false, root: false, ward: false, bare: false, dry: false };

export interface Scenario {
  update(w: World): void;
}

export interface WorldOpts {
  w: number;
  h: number;
  terrain?: Uint8Array;
  lvl?: Uint8Array;
  seed?: number;
  sides: [SideId, SideId];
  ally?: SideId;
  fog?: boolean;
}

export class World {
  tick = 0;
  readonly rng: Rng;
  readonly grid: Grid;
  readonly fog: Fog;
  readonly useFog: boolean;
  list: Entity[] = [];
  readonly byId = new Map<number, Entity>();
  shots: Shot[] = [];
  zones: Zone[] = [];
  players: Player[] = [];
  events: Ev[] = [];
  log: Logged[] = [];
  ais: { update(): void }[] = [];
  scenario: Scenario | null = null;
  diff = 1;
  me = HUMAN;
  over: null | 'win' | 'lose' = null;
  night = false;
  dayT = 0;
  ono: { x: number; y: number; tx: number; ty: number; until: number } | null = null;
  onoNext = 30 * 20;
  rules = { croak: 0, cycle: false, ono: false, noPairs: false, dayLen: 140, nightLen: 100, skirmish: false, mist: 0, gentle: false };
  private nextId = 1;
  private dirty = false;
  private budget = 0;
  private cells: Entity[][] = [];
  private readonly cw: number;
  private readonly ch: number;
  private alarmAt: number[] = [];
  private barred = new Set<number>();
  private shut = new Set<number>();
  herds: { def: string; x: number; y: number; n: number; at: number }[] = [];
  felled = 0;

  constructor(o: WorldOpts) {
    this.rng = new Rng(o.seed ?? 7);
    this.grid = new Grid(o.w, o.h, o.terrain, o.lvl);
    this.fog = new Fog(o.w, o.h);
    this.useFog = o.fog ?? true;
    if (!this.useFog) this.fog.all();
    this.cw = Math.ceil(o.w / 4);
    this.ch = Math.ceil(o.h / 4);
    for (let i = 0; i < this.cw * this.ch; i++) this.cells.push([]);
    const mk = (id: number, side: SideId, team: number): Player => {
      const f = FACTIONS[side];
      return {
        id, side, team, color: f.color, kuk: 300, les: 120, eda: 100, myak: 0, food: 0, cap: 0, fallen: [], reveal: 0, caravanAt: 20 * 40,
        report: f.report ? { at: f.report.period * 20, got: 0, need: f.report.base, n: 0, ok: 0 } : undefined,
        stats: { koked: 0, hired: 0, trained: 0, lost: 0, built: 0, beaten: 0, got: 0, army: [] },
        manual: id === HUMAN,
      };
    };
    this.players = [mk(HUMAN, o.sides[0], 0), mk(FOE, o.sides[1], 1), mk(WILD, 'wild', 2), mk(CALM, 'wild', -1), mk(4, o.ally ?? 'wild', 0)];
    if (o.sides[0] === o.sides[1]) this.players[FOE].color = 0xc23b3b;
  }

  emit(e: Ev): void {
    if (this.events.length < 600) this.events.push(e);
  }

  msg(owner: number, text: string, bad = false): void {
    this.emit({ t: 'msg', owner, text, bad });
  }

  get(id: number): Entity | undefined {
    const e = this.byId.get(id);
    return e && !e.dead ? e : undefined;
  }

  hostile(a: number, b: number): boolean {
    const ta = this.players[a].team;
    const tb = this.players[b].team;
    return ta !== tb && ta >= 0 && tb >= 0;
  }

  mine(owner: number, defId?: string): Entity[] {
    return this.list.filter((e) => !e.dead && e.owner === owner && (!defId || e.def.id === defId));
  }

  first(owner: number, defId: string): Entity | undefined {
    return this.list.find((e) => !e.dead && e.owner === owner && e.def.id === defId);
  }

  tagged(tag: string): Entity[] {
    return this.list.filter((e) => !e.dead && e.tag === tag);
  }

  gap(a: Entity, b: Entity): number {
    if (b.def.size) {
      const h = b.def.size / 2;
      const dx = Math.max(0, Math.abs(a.x - b.x) - h);
      const dy = Math.max(0, Math.abs(a.y - b.y) - h);
      return hypot(dx, dy) - a.def.radius;
    }
    return hypot(a.x - b.x, a.y - b.y) - a.def.radius - b.def.radius;
  }

  spawn(defId: string, owner: number, x: number, y: number, o: Partial<Entity> = {}): Entity {
    const d = def(defId);
    if (d.size) {
      const half = d.size % 2 ? 0.5 : 0;
      x = Math.round(x - half) + half;
      y = Math.round(y - half) + half;
      this.grid.block(x, y, d.size, true);
    } else if (d.kind === 'unit' && !d.fly) {
      this.grid.swim = !!d.traits?.includes('swim');
      const p = this.grid.nearest(x, y);
      this.grid.swim = false;
      if (p) [x, y] = p;
    }
    const e = new Entity(this.nextId++, defId, owner, x, y);
    for (const a of d.abilities ?? []) e.ranks[a] = d.hero ? 0 : 1;
    if (d.hero) e.hp = e.maxHp += this.grow(e).hp0 ?? 0;
    const du = this.rules.skirmish ? DUEL_UNITS[defId]?.hp : undefined;
    if (du) e.hp = e.maxHp = du;
    if (d.hero) e.points = 1;
    e.croakAt = (Math.floor(this.tick / 90) + 1) * 90;
    Object.assign(e, o);
    this.list.push(e);
    this.byId.set(e.id, e);
    if (d.size) this.evict(e);
    return e;
  }

  bond(a: Entity, b: Entity): void {
    a.pair = b.id;
    b.pair = a.id;
  }

  private evict(b: Entity): void {
    for (const e of this.list) {
      if (!e.isUnit || e.dead || e.def.fly || e.has('swim')) continue;
      if (Math.abs(e.x - b.x) < b.def.size! / 2 && Math.abs(e.y - b.y) < b.def.size! / 2) {
        const p = this.grid.nearest(e.x, e.y);
        if (p) {
          [e.x, e.y] = p;
          e.path = null;
        }
      }
    }
  }

  near(x: number, y: number, r: number, fn: (e: Entity, d: number) => void): void {
    const x0 = Math.max(0, Math.floor((x - r) / 4) - 1);
    const x1 = Math.min(this.cw - 1, Math.floor((x + r) / 4) + 1);
    const y0 = Math.max(0, Math.floor((y - r) / 4) - 1);
    const y1 = Math.min(this.ch - 1, Math.floor((y + r) / 4) + 1);
    for (let cy = y0; cy <= y1; cy++)
      for (let cx = x0; cx <= x1; cx++)
        for (const e of this.cells[cy * this.cw + cx]) {
          if (e.dead) continue;
          const d = hypot(e.x - x, e.y - y);
          if (d <= r + (e.def.size ? e.def.radius : 0)) fn(e, d);
        }
  }

  private hash(): void {
    for (const c of this.cells) c.length = 0;
    for (const e of this.list) {
      const cx = Math.max(0, Math.min(this.cw - 1, Math.floor(e.x / 4)));
      const cy = Math.max(0, Math.min(this.ch - 1, Math.floor(e.y / 4)));
      this.cells[cy * this.cw + cx].push(e);
    }
  }

  step(): void {
    if (this.over) return;
    this.tick++;
    this.budget = 18;
    this.hash();
    if (this.tick === 1) this.refresh();
    this.clock();
    for (const a of this.ais) a.update();
    const snapshot = this.list;
    for (const e of snapshot) if (!e.dead) this.update(e);
    this.separate();
    this.fly();
    this.stepZones();
    if (this.tick % 10 === 0 || this.tick === 1) this.upkeep();
    if (this.tick % 5 === 0) {
      this.refresh();
      this.scenario?.update(this);
    }
    if (this.dirty) {
      this.dirty = false;
      this.list = this.list.filter((e) => {
        if (e.dead) this.byId.delete(e.id);
        return !e.dead;
      });
    }
  }

  private refresh(): void {
    if (!this.useFog) return;
    if (this.players[this.me].reveal > this.tick) {
      this.fog.all();
      return;
    }
    this.fog.fade();
    const lamps = this.rules.mist ? this.list.filter((e) => !e.dead && e.has('lamp') && e.built >= 1) : [];
    for (const e of this.list) {
      if (e.dead || this.players[e.owner].team !== this.players[this.me].team) continue;
      let s = e.def.sight * (this.night ? 0.7 : 1) * (e.built < 1 ? 0.5 : 1);
      if (this.rules.mist && !e.has('lamp') && !lamps.some((l) => hypot(l.x - e.x, l.y - e.y) < 7)) s *= 1 - this.rules.mist;
      if (s > 0) this.fog.scan(this.grid, e.x, e.y, s, !!e.def.fly || e.has('lamp'));
    }
  }

  private clock(): void {
    if (this.rules.cycle) {
      this.dayT += DT;
      const len = this.night ? this.rules.nightLen : this.rules.dayLen;
      if (this.dayT >= len) {
        this.dayT = 0;
        this.night = !this.night;
        this.emit({ t: 'dawn', day: !this.night });
        if (this.night) this.ono = null;
      }
    }
    if (this.rules.ono && !this.night) this.stepOno();
  }

  get dawn(): boolean {
    return this.rules.cycle && !this.night && this.dayT < 35;
  }

  isOffender(e: Entity): boolean {
    if (!e.isUnit || e.kok) return false;
    if (e.has('yellow') || e.buff('hands')) return true;
    return e.has('offender') && this.tick - e.strikeAt < 100;
  }

  callOno(x: number, y: number): void {
    if (!this.rules.ono || this.night || this.ono) return;
    const a = this.rng.range(0, 6.28);
    const ox = x + cos(a) * 14;
    const oy = y + sin(a) * 14;
    this.ono = { x: ox, y: oy, tx: x, ty: y, until: this.tick + 20 * 18 };
  }

  private stepOno(): void {
    const { w, h } = this.grid;
    if (!this.ono) {
      if (this.tick < this.onoNext) return;
      this.ono = { x: this.rng.range(0, w), y: this.rng.chance(0.5) ? 0 : h, tx: w / 2, ty: h / 2, until: this.tick + 20 * 22 };
      this.onoNext = this.tick + 20 * (45 + this.rng.int(25));
    }
    const o = this.ono;
    if (this.tick > o.until) {
      this.ono = null;
      return;
    }
    if (this.tick % 10 === 0) {
      let best = 16;
      for (const e of this.list) {
        if (e.dead || !this.isOffender(e)) continue;
        const d = hypot(e.x - o.x, e.y - o.y);
        if (d < best) {
          best = d;
          o.tx = e.x;
          o.ty = e.y;
        }
      }
      if (best === 16 && hypot(o.tx - o.x, o.ty - o.y) < 1) {
        o.tx = this.rng.range(6, w - 6);
        o.ty = this.rng.range(6, h - 6);
      }
    }
    const d = hypot(o.tx - o.x, o.ty - o.y);
    if (d > 0.1) {
      const s = Math.min(d, 3.1 * DT);
      o.x += ((o.tx - o.x) / d) * s;
      o.y += ((o.ty - o.y) / d) * s;
    }
    this.near(o.x, o.y, 3.4, (e) => {
      if (!this.isOffender(e)) return;
      e.gaze += DT;
      if (e.gaze < 2.4) return;
      e.gaze = 0;
      if (e.def.hero) {
        this.harm(e, e.maxHp * 0.35, null);
        this.addBuff(e, 'stun', 2);
        this.msg(e.owner, `ОНО сделало замечание: ${e.def.name}`, true);
      } else {
        this.msg(e.owner, `ОНО забрало нарушителя: ${e.def.name}`, true);
        this.take(e, null);
      }
    });
  }

  addBuff(e: Entity, id: string, dur: number, k = 1, x = 0, y = 0): void {
    const b = BUFFS[id];
    if (e.has('loyal') && !b.good && id !== 'split') return;
    const until = this.tick + Math.round(dur / DT);
    const old = e.buff(id);
    if (old) {
      old.until = Math.max(old.until, until);
      old.k = k;
      if (x || y) {
        old.x = x;
        old.y = y;
      }
    } else e.buffs.push({ id, until, k, x, y });
  }

  mods(e: Entity): Mods {
    if (!e.buffs.length) return PLAIN;
    const m: Mods = { ...PLAIN };
    for (const b of e.buffs) {
      const d = BUFFS[b.id];
      if (d.speed) m.speed *= d.speed;
      if (d.atk) m.atk *= d.atk;
      if (d.dmg) m.dmg *= d.dmg;
      if (d.scaled) m.dmg *= 1 + b.k;
      if (d.armor) m.armor += d.armor;
      if (d.hps) m.hps += d.hps;
      m.stun ||= !!d.stun;
      m.disarm ||= !!d.disarm;
      m.invis ||= !!d.invis;
      m.panic ||= !!d.panic;
      m.split ||= !!d.split;
      m.mute ||= !!d.mute;
      m.root ||= !!d.root;
      m.ward ||= !!d.ward;
      m.bare ||= !!d.bare;
      m.dry ||= !!d.dry;
    }
    return m;
  }

  pairState(e: Entity): -1 | 0 | 1 {
    if (!e.def.pairWith) return 0;
    if (this.rules.noPairs || e.buff('split')) return -1;
    const p = this.get(e.pair);
    if (!p) return -1;
    return hypot(p.x - e.x, p.y - e.y) < 7 ? 1 : 0;
  }

  private mend(e: Entity, n: number, m = this.mods(e)): void {
    e.hp = Math.min(e.maxHp, e.hp + (m.dry ? n * DRY : n));
  }

  power(e: Entity): number {
    const a = e.def.attack;
    if (!a) return 0;
    let d = a.dmg + (e.def.hero ? (e.level - 1) * this.grow(e).dmg + (this.grow(e).dmg0 ?? 0) + this.bonus(e, 'dmg') : 0);
    for (const it of e.items) d += ITEMS[it].dmg ?? 0;
    d *= this.mods(e).dmg;
    const p = this.pairState(e);
    if (p > 0) d *= 1.2;
    else if (p < 0) d *= 0.75;
    if (e.has('yellow') && this.night) d *= 1.4;
    return d;
  }

  armor(e: Entity): number {
    let a = (e.def.armor ?? 0) + this.mods(e).armor;
    if (e.def.hero) a += (e.level - 1) * (this.grow(e).armor ?? 0) + (this.grow(e).armor0 ?? 0) + this.bonus(e, 'armor');
    for (const it of e.items) a += ITEMS[it].armor ?? 0;
    return a;
  }

  concealed(e: Entity): boolean {
    if (!e.isUnit) return false;
    const m = this.mods(e);
    if (m.bare) return false;
    let hide = m.invis;
    if (!hide && e.has('dew') && this.tick - e.strikeAt > 40 && this.grid.at(e.x, e.y) === T.dew) hide = true;
    if (!hide && e.has('puddle') && this.tick - e.movedAt > 30 && this.tick - e.strikeAt > 40) hide = true;
    return hide;
  }

  hidden(e: Entity, from: number): boolean {
    if (!this.concealed(e)) return false;
    let spotted = false;
    const duel = this.rules.skirmish;
    this.near(e.x, e.y, duel ? 7 : 1.5, (o, d) => {
      if (spotted || o.kok || d > (duel ? SPIES[o.def.id] ?? 1.5 : 1.5) || !(o.isUnit || (duel && o.built >= 1 && SPIES[o.def.id]))) return;
      if (this.hostile(o.owner, e.owner) && this.players[o.owner].team === this.players[from].team) spotted = true;
    });
    return !spotted;
  }

  sees(owner: number, e: Entity): boolean {
    if (this.players[e.owner].team === this.players[owner].team) return true;
    if (this.useFog && this.fog.get(e.x, e.y) !== 2) {
      if (!e.def.size) return false;
      const r = e.def.radius + 0.6;
      if (this.fog.get(e.x + r, e.y) !== 2 && this.fog.get(e.x - r, e.y) !== 2 && this.fog.get(e.x, e.y + r) !== 2 && this.fog.get(e.x, e.y - r) !== 2) return false;
    }
    return !this.hidden(e, owner);
  }

  private update(e: Entity): void {
    e.px = e.x;
    e.py = e.y;
    e.moving = false;
    const kind = e.def.kind;
    if (kind === 'node') return;
    if (kind === 'thing') {
      this.stepThing(e);
      return;
    }
    if (e.expire && this.tick >= e.expire) {
      this.take(e, null, true);
      return;
    }
    if (e.buffs.length) {
      const gone = e.buffs.filter((b) => b.until <= this.tick);
      if (gone.length) {
        e.buffs = e.buffs.filter((b) => b.until > this.tick);
        for (const b of gone) {
          const n = BUFFS[b.id].then;
          if (n) this.addBuff(e, n.buff, n.dur);
        }
      }
    }
    if (kind === 'building') {
      this.stepBuilding(e);
      return;
    }
    const m = this.mods(e);
    if (e.kok) {
      this.stepKok(e);
      return;
    }
    if (e.has('croak')) {
      this.stepFrog(e);
      return;
    }
    if (e.has('beast')) this.stepBeast(e);
    if (e.has('koksha')) {
      if (this.tick % 80 === e.id % 80) e.orders = [{ t: 'move', x: e.homeX + this.rng.range(-3, 3), y: e.homeY + this.rng.range(-3, 3) }];
    }
    const regen = (e.def.hero ? 1 + (e.level - 1) * (this.grow(e).regen ?? 0) + this.bonus(e, 'regen') : 0.4) + m.hps + (this.pairState(e) > 0 ? 1 : 0);
    if (e.hp < e.maxHp) this.mend(e, regen * DT, m);
    if (e.mana < e.maxMana) e.mana = Math.min(e.maxMana, e.mana + (0.9 + e.level * 0.15) * DT);
    for (const k in e.cds) if (e.cds[k] > 0) e.cds[k] -= DT;
    if (e.cd > 0) e.cd -= DT * m.atk * (e.def.hero ? 1 + (e.level - 1) * (this.grow(e).atk ?? 0) + this.bonus(e, 'atk') + this.carried(e, 'atk') : 1);
    if (e.stunCd > 0) e.stunCd -= DT;
    if (e.thanks && this.tick > e.thanks) {
      e.thanks = 0;
      e.cds.press = (e.cds.press ?? 0) + val(ABILITIES.press.cd, 1);
      this.msg(e.owner, 'Педаль обиделся: его не поблагодарили нажатием', true);
    }
    if (m.stun) return;
    if (m.panic) {
      this.flee(e, m);
      return;
    }
    if (e.auto && e.has('caravan')) {
      this.stepCaravan(e);
      return;
    }
    const o = e.orders[0];
    if (!o) {
      this.idle(e, m);
      return;
    }
    this.obey(e, o, m);
  }

  private done(e: Entity): void {
    e.orders.shift();
    e.path = null;
    e.repath = 0;
    e.stuck = 0;
    e.target = 0;
    e.seat = -1;
    e.desk = false;
    e.homeX = e.x;
    e.homeY = e.y;
  }

  private obey(e: Entity, o: Order, m: Mods): void {
    switch (o.t) {
      case 'move':
        if (this.go(e, o.x, o.y, m)) this.done(e);
        return;
      case 'follow': {
        const t = this.get(o.id);
        if (!t) return this.done(e);
        if (hypot(t.x - e.x, t.y - e.y) > 1.8) this.go(e, t.x, t.y, m);
        return;
      }
      case 'amove': {
        const t = this.seek(e);
        if (t && !m.disarm) {
          this.fight(e, t, m);
          return;
        }
        if (this.go(e, o.x, o.y, m)) this.done(e);
        return;
      }
      case 'attack': {
        const t = this.get(o.id);
        if (!t || t.kok || !e.def.attack || !this.hostile(e.owner, t.owner) || this.hidden(t, e.owner)) return this.done(e);
        if (!m.disarm) this.fight(e, t, m);
        return;
      }
      case 'hold': {
        if (m.disarm) return;
        const t = this.seek(e);
        if (t && this.gap(e, t) <= e.def.attack!.range + 0.1) this.fight(e, t, m);
        return;
      }
      case 'gather':
        this.gather(e, o, m);
        return;
      case 'hunt':
        this.hunt(e, o, m);
        return;
      case 'build': {
        const d = def(o.def);
        const gapX = Math.max(Math.abs(e.x - o.x), Math.abs(e.y - o.y));
        if (gapX > d.size! / 2 + 1.1 && !this.go(e, o.x, o.y, m)) return;
        if (gapX > d.size! / 2 + 2.5) return this.done(e);
        const err = this.place(e, o.def, o.x, o.y);
        if (err) {
          this.msg(e.owner, err, true);
          this.done(e);
        }
        return;
      }
      case 'work': {
        const b = this.get(o.id);
        if (!b || b.owner !== e.owner || (b.built >= 1 && b.hp >= b.maxHp)) {
          this.done(e);
          if (b && e.def.worker && !e.orders.length) this.autoGather(e);
          return;
        }
        if (this.gap(e, b) > 0.95) {
          if (this.go(e, b.x, b.y, m) && this.gap(e, b) > 1.6) e.path = null;
          if (this.gap(e, b) > 1.6) return;
        }
        this.look(e, b.x, b.y);
        e.strikeAt = this.tick % 16 === 0 ? this.tick : e.strikeAt;
        if (b.built < 1) {
          const add = DT / (b.def.time ?? 20);
          b.built = Math.min(1, b.built + add);
          b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.9 * add);
          if (b.built >= 1) {
            this.players[b.owner].stats.built++;
            this.emit({ t: 'built', id: b.id, owner: b.owner });
          }
        } else b.hp = Math.min(b.maxHp, b.hp + 14 * DT);
        return;
      }
      case 'paper':
        this.paper(e, o, m);
        return;
      case 'swap':
        this.swap(e, o, m);
        return;
      case 'use': {
        const t = this.get(o.id);
        if (!t) return this.done(e);
        if (this.gap(e, t) > 1) {
          const end = this.go(e, t.x, t.y, m);
          if (!end) return;
          if (this.gap(e, t) > 2.2) return this.done(e);
        }
        this.done(e);
        this.interact(e, t);
        return;
      }
      case 'cast': {
        const a = ABILITIES[o.ab];
        const t = o.id ? this.get(o.id) : undefined;
        if (o.id && !t) return this.done(e);
        const x = t ? t.x : o.x;
        const y = t ? t.y : o.y;
        if (hypot(x - e.x, y - e.y) > (a.range ?? 6) + (t?.def.radius ?? 0)) {
          if (this.go(e, x, y, m)) this.done(e);
          return;
        }
        this.done(e);
        this.cast(e, a, x, y, t);
      }
    }
  }

  private look(e: Entity, x: number, y: number): void {
    e.face = atan2(x - e.x, y - e.y);
  }

  private idle(e: Entity, m: Mods): void {
    const a = e.def.attack;
    if (!a || e.passive || e.def.worker || m.disarm) return;
    const leash = e.owner === WILD ? 13 : 9;
    const away = hypot(e.x - e.homeX, e.y - e.homeY);
    const t = away < leash ? this.seek(e) : null;
    if (t) {
      e.chased = true;
      this.fight(e, t, m);
    } else if (e.chased) {
      if (away < 1.2 || this.go(e, e.homeX, e.homeY, m)) {
        e.chased = false;
        e.path = null;
      }
    }
  }

  private valid(e: Entity, t: Entity | undefined): t is Entity {
    return !!t && !t.kok && t.def.kind !== 'node' && t.def.kind !== 'thing' && !t.safe && this.hostile(e.owner, t.owner) && !this.hidden(t, e.owner);
  }

  napping(e: Entity): boolean {
    return this.night && this.rules.cycle && e.owner === WILD && !e.orders.length && !e.chased && this.tick - e.hitAt > 200;
  }

  private dozing(o: Entity): boolean {
    return o.passive && !!o.buff('sleep');
  }

  private seek(e: Entity): Entity | null {
    const got = e.target ? this.get(e.target) : undefined;
    const cur = got && this.dozing(got) ? undefined : got;
    const reach = Math.max(6.5, (e.def.attack?.range ?? 0) + 1.5) * (this.napping(e) ? 0.55 : 1);
    if (this.valid(e, cur) && cur.isUnit && hypot(cur.x - e.x, cur.y - e.y) < reach + 3) return cur;
    if ((this.tick + e.id) % 6 !== 0) return this.valid(e, cur) ? cur : null;
    let best: Entity | null = null;
    let score = Infinity;
    this.near(e.x, e.y, reach, (o, d) => {
      if (!this.valid(e, o) || this.dozing(o)) return;
      const s = d + (o.isBuilding ? (o.def.attack ? 3 : 8) : o.def.attack ? (o.def.worker ? 2.5 : 0) : 4);
      if (s < score) {
        score = s;
        best = o;
      }
    });
    e.target = best ? (best as Entity).id : 0;
    return best;
  }

  private fight(e: Entity, t: Entity, m: Mods): void {
    const a = e.def.attack;
    if (!a) return;
    if (this.gap(e, t) <= a.range + 0.05) {
      e.path = null;
      this.look(e, t.x, t.y);
      if (e.cd <= 0) this.strike(e, t);
      return;
    }
    if (e.isBuilding) return;
    if (this.go(e, t.x, t.y, m) && this.gap(e, t) > a.range) {
      e.path = null;
      e.repath = this.tick + 10;
    }
  }

  private strike(e: Entity, t: Entity): void {
    const a = e.def.attack!;
    e.cd = a.cd;
    e.strikeAt = this.tick;
    e.buffs = e.buffs.filter((b) => !BUFFS[b.id].invis);
    let d = this.power(e);
    if (e.has('thief') && this.players[t.owner].team !== this.players[e.owner].team && t.owner < 2) {
      const take = Math.min(2, this.players[t.owner].kuk);
      this.players[t.owner].kuk -= take;
      this.players[e.owner].kuk += take;
    }
    if (t.has('kok')) {
      if (e.has('comb')) d *= 2;
      for (const it of e.items) d *= ITEMS[it].kok ?? 1;
    }
    if (a.coin) {
      const p = this.players[e.owner];
      if (p.kuk >= a.coin) p.kuk -= a.coin;
      else d *= 0.4;
    }
    if (a.shot) {
      if (!e.def.fly && this.grid.high(t.x, t.y) - this.grid.high(e.x, e.y) > 4) d *= 0.75;
      this.emit({ t: 'shoot', id: e.id, kind: a.shot });
      this.shots.push({ x: e.x, y: e.y, px: e.x, py: e.y, id: t.id, src: e.id, owner: e.owner, dmg: d, kind: a.shot, splash: a.splash ?? 0 });
    } else {
      this.emit({ t: 'strike', id: e.id });
      this.land(e, t, d, a.splash ?? 0);
    }
  }

  private land(src: Entity | null, t: Entity, d: number, splash: number): void {
    const x = t.x;
    const y = t.y;
    const a = src?.def.attack;
    if (src && a?.stun && src.stunCd <= 0 && t.isUnit) {
      src.stunCd = a.stunCd ?? 4;
      this.addBuff(t, 'stun', a.stun);
    }
    if (src?.items.length && t.isUnit) for (const it of src.items) if (ITEMS[it].dry) this.addBuff(t, 'dry', ITEMS[it].dry!);
    if (a?.dispel) t.buffs = t.buffs.filter((b) => !BUFFS[b.id].good);
    this.harm(t, d, src);
    if (splash && src)
      this.near(x, y, splash, (o) => {
        if (o !== t && o.isUnit && this.valid(src, o)) this.harm(o, d * 0.6, src);
      });
  }

  harm(t: Entity, n: number, src: Entity | null): void {
    if (t.dead || t.kok || t.safe) return;
    const armor = this.armor(t);
    n *= armor >= 0 ? 1 / (1 + armor * 0.06) : 1 - armor * 0.05;
    if (t.built < 1) n *= 1.3;
    if (src && this.players[t.owner].team === 0 && this.players[src.owner].team !== 0) n *= [0.7, 1, 1.25][this.diff];
    t.hp -= n;
    t.hitAt = this.tick;
    if (t.buffs.length) t.buffs = t.buffs.filter((b) => !BUFFS[b.id].wakes);
    this.emit({ t: 'hit', id: t.id, x: t.x, y: t.y, n });
    if (this.players[t.owner].manual && src && this.tick - (this.alarmAt[t.owner] ?? -999) > 240) {
      this.alarmAt[t.owner] = this.tick;
      this.emit({ t: 'alarm', owner: t.owner, x: t.x, y: t.y });
    }
    if (src && !src.dead && t.isUnit && !t.orders.length && !t.target && !t.def.worker && !t.passive && this.valid(t, src)) {
      t.target = src.id;
      t.chased = true;
      if (t.owner === WILD)
        this.near(t.x, t.y, 5, (o) => {
          if (o.owner === WILD && o.isUnit && !o.target && !o.orders.length) {
            o.target = src.id;
            o.chased = true;
          }
        });
    }
    if (t.hp <= 0) this.fell(t, src);
  }

  private fell(t: Entity, src: Entity | null): void {
    if (t.has('beast')) {
      this.spill(t);
      return;
    }
    if (t.has('kok') && t.owner === WILD) {
      t.kok = 1;
      t.hp = 1;
      t.buffs = [];
      t.orders = [];
      t.path = null;
      t.kokUntil = this.tick + 30 * 20;
      t.tag ||= '';
      const p = src ? this.players[src.owner] : null;
      if (p) p.stats.koked++;
      t.safe = !!src?.has('comb');
      this.emit({ t: 'kok', id: t.id, x: t.x, y: t.y });
      this.reward(t, src);
      return;
    }
    this.take(t, src);
  }

  private reward(t: Entity, src: Entity | null): void {
    if (!src) return;
    const xp = t.def.xp ?? 20;
    this.players[src.owner].stats.beaten++;
    const heroes: Entity[] = [];
    this.near(t.x, t.y, 13, (o) => {
      if (o.owner === src.owner && o.def.hero && !o.expire) heroes.push(o);
    });
    for (const h of heroes) this.gainXp(h, xp / heroes.length);
  }

  gainXp(h: Entity, n: number): void {
    if (h.level >= LEVELS.length) return;
    h.xp += n;
    while (h.level < LEVELS.length && h.xp >= LEVELS[h.level]) {
      const g = this.grow(h);
      h.level++;
      h.points++;
      h.maxHp += g.hp;
      h.hp += g.hp;
      h.maxMana += g.mana;
      h.mana += g.mana;
      this.emit({ t: 'level', id: h.id, owner: h.owner });
    }
  }

  vanish(e: Entity): void {
    e.dead = true;
    this.dirty = true;
  }

  take(e: Entity, src: Entity | null, quiet = false): void {
    if (e.dead) return;
    e.dead = true;
    this.dirty = true;
    if (e.def.size) this.grid.block(e.x, e.y, e.def.size, false);
    const mate = this.get(e.pair);
    if (mate) mate.pair = 0;
    if (quiet) {
      this.emit({ t: 'fall', def: e.def.id, owner: e.owner, x: e.x, y: e.y });
      return;
    }
    if (e.isBuilding) this.emit({ t: 'fall', def: e.def.id, owner: e.owner, x: e.x, y: e.y });
    else this.emit({ t: 'taken', def: e.def.id, owner: e.owner, x: e.x, y: e.y, face: e.face });
    const p = this.players[e.owner];
    p.stats.lost++;
    if (e.def.hero && !e.expire) {
      p.fallen.push({ def: e.def.id, level: e.level, xp: e.xp, points: e.points, ranks: { ...e.ranks }, items: [...e.items], forks: [...e.forks] });
      this.msg(e.owner, this.rules.gentle ? `${e.def.name}: нужно посидеть. Скоро догонит своих.` : `${e.def.name}: забран в Сладкий хлев. Выкуп у алтаря.`, true);
    }
    for (const j of e.queue) {
      const c = this.costOf(j.def);
      p.kuk += c?.kuk ?? 0;
      p.les += c?.les ?? 0;
      p.eda += c?.eda ?? 0;
    }
    if (src) {
      this.reward(e, src);
      if (e.has('caravan')) {
        this.players[src.owner].kuk += 60;
        this.msg(src.owner, 'Караван ограблен: +60 кукичей');
      }
    }
  }

  private stepKok(e: Entity): void {
    if (e.kok !== 1 || this.tick < e.kokUntil) return;
    const boss = e.has('boss');
    const sure = e.safe ? 0.95 : 0.68;
    e.safe = false;
    if (boss || this.rng.chance(sure)) {
      e.kok = 2;
      e.owner = CALM;
      e.hp = e.maxHp;
      this.emit({ t: 'calm', id: e.id, x: e.x, y: e.y });
    } else {
      e.kok = 0;
      e.hp = e.maxHp * 0.5;
      e.homeX = e.x;
      e.homeY = e.y;
      this.emit({ t: 'wake', id: e.id, x: e.x, y: e.y });
    }
  }

  private stepFrog(e: Entity): void {
    if (this.tick < e.croakAt) return;
    e.croakAt = (Math.floor(this.tick / 90) + 1) * 90;
    const r = 5;
    let hushed = false;
    this.near(e.x, e.y, 9, (o) => {
      if (o.buff('music')) hushed = true;
    });
    if (hushed) return;
    e.strikeAt = this.tick;
    this.emit({ t: 'croak', x: e.x, y: e.y, r });
    this.near(e.x, e.y, r, (o) => {
      if (!o.has('frogFear') || o.safe || o.tag === 'brave' || this.grid.at(o.x, o.y) === T.dew) return;
      this.addBuff(o, 'panic', o.buff('dewstep') ? 1.8 : 1.3, 1, e.x, e.y);
      o.path = null;
      this.emit({ t: 'scared', id: o.id, x: o.x, y: o.y });
      if (this.rules.croak) this.harm(o, this.rules.croak, null);
    });
  }

  private flee(e: Entity, m: Mods): void {
    const b = e.buffs.find((q) => BUFFS[q.id].panic)!;
    let dx = e.x - b.x;
    let dy = e.y - b.y;
    if (BUFFS[b.id].lost) {
      const a = e.id * 2.4 + Math.floor(this.tick / 14) * 1.9;
      dx = cos(a);
      dy = sin(a);
    }
    const l = hypot(dx, dy) || 1;
    if (m.root) return;
    const s = (e.def.speed ?? 3) * m.speed * 1.2 * DT;
    for (const turn of [0, 0.7, -0.7, 1.5, -1.5]) {
      const c = cos(turn);
      const n = sin(turn);
      const nx = e.x + ((dx * c - dy * n) / l) * s;
      const ny = e.y + ((dx * n + dy * c) / l) * s;
      if (this.passable(e, nx, ny)) {
        this.look(e, nx, ny);
        e.x = nx;
        e.y = ny;
        e.moving = true;
        e.movedAt = this.tick;
        return;
      }
    }
  }

  private passable(e: Entity, x: number, y: number): boolean {
    if (e.def.fly) return this.grid.inside(Math.floor(x), Math.floor(y));
    this.grid.swim = e.has('swim');
    const ok = this.grid.walk(x, y);
    this.grid.swim = false;
    return ok;
  }

  private go(e: Entity, x: number, y: number, m: Mods): boolean {
    const d = hypot(x - e.x, y - e.y);
    if (d < 0.12) return true;
    if (m.root) return false;
    const shift = e.path ? hypot(e.gx - x, e.gy - y) : 99;
    if (!e.path || (shift > 0.9 && this.tick >= e.repath)) {
      if (this.tick < e.repath) return false;
      if (e.def.fly) e.path = [x, y];
      else {
        if (this.budget-- <= 0) return false;
        this.grid.swim = e.has('swim');
        e.path = this.grid.path(e.x, e.y, x, y);
        this.grid.swim = false;
      }
      e.pi = 0;
      e.gx = x;
      e.gy = y;
      e.repath = this.tick + 8;
    }
    if (e.pi >= e.path.length) return true;
    let left = (e.def.speed ?? 1.6) * m.speed * (e.def.hero ? 1 + this.bonus(e, 'speed') + this.carried(e, 'speed') : 1) * DT;
    if (e.has('quiet') && e.tag === 'half') left *= e.work || 1;
    while (left > 0 && e.pi < e.path.length) {
      const wx = e.path[e.pi];
      const wy = e.path[e.pi + 1];
      const dx = wx - e.x;
      const dy = wy - e.y;
      const l = hypot(dx, dy);
      if (l > 0.02) e.face = atan2(dx, dy);
      if (l <= left) {
        e.x = wx;
        e.y = wy;
        left -= l;
        e.pi += 2;
      } else {
        const nx = e.x + (dx / l) * left;
        const ny = e.y + (dy / l) * left;
        if (!e.rolling && !this.passable(e, nx, ny)) {
          e.path = null;
          e.repath = this.tick + 4;
          return false;
        }
        e.x = nx;
        e.y = ny;
        left = 0;
      }
    }
    e.moving = true;
    e.movedAt = this.tick;
    if ((this.tick + e.id) % 14 === 0) {
      if (hypot(e.x - e.sx, e.y - e.sy) < 0.3) e.stuck++;
      else e.stuck = 0;
      e.sx = e.x;
      e.sy = e.y;
      if (e.stuck === 2 || e.stuck === 4) {
        e.path = null;
        e.repath = 0;
      }
      if (e.stuck >= 6) {
        e.stuck = 0;
        return true;
      }
    }
    return false;
  }

  private separate(): void {
    for (const a of this.list) {
      if (a.dead || !a.isUnit || a.def.fly) continue;
      if (a.def.worker && a.orders[0] && (a.orders[0].t === 'gather' || a.orders[0].t === 'work' || a.orders[0].t === 'paper')) continue;
      this.near(a.x, a.y, 1.5, (b) => {
        if (b.id <= a.id || !b.isUnit || b.def.fly || (b.def.worker && (b.orders[0]?.t === 'gather' || b.orders[0]?.t === 'paper'))) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.def.radius + b.def.radius;
        let d = hypot(dx, dy);
        if (d >= min) return;
        let ux = dx / d;
        let uy = dy / d;
        if (d < 0.001) {
          const ang = (a.id * 37 + b.id * 91) % 6.28;
          ux = cos(ang);
          uy = sin(ang);
          d = 0;
        }
        const push = (min - d) * 0.5;
        const fixA = a.kok || a.has('still') || this.tick - a.strikeAt < 30;
        const fixB = b.kok || b.has('still') || this.tick - b.strikeAt < 30;
        const ka = fixA && !fixB ? 0.1 : fixB && !fixA ? 0.9 : 0.5;
        this.nudge(a, -ux * push * 2 * ka, -uy * push * 2 * ka);
        this.nudge(b, ux * push * 2 * (1 - ka), uy * push * 2 * (1 - ka));
      });
    }
  }

  private nudge(e: Entity, dx: number, dy: number): void {
    if (e.has('still')) return;
    if (this.passable(e, e.x + dx, e.y + dy)) {
      e.x += dx;
      e.y += dy;
    } else if (this.passable(e, e.x + dx, e.y)) e.x += dx;
    else if (this.passable(e, e.x, e.y + dy)) e.y += dy;
  }

  private fly(): void {
    for (const s of this.shots) {
      s.px = s.x;
      s.py = s.y;
      const t = this.get(s.id);
      if (!t) {
        s.dmg = 0;
        s.id = 0;
        continue;
      }
      const d = hypot(t.x - s.x, t.y - s.y);
      const step = 13 * DT;
      if (d <= step + t.def.radius * 0.5) {
        const src = this.byId.get(s.src) ?? null;
        this.land(src && !src.dead ? src : null, t, s.dmg, s.splash);
        s.id = 0;
      } else {
        s.x += ((t.x - s.x) / d) * step;
        s.y += ((t.y - s.y) / d) * step;
      }
    }
    this.shots = this.shots.filter((s) => s.id);
  }

  private stepZones(): void {
    if (!this.zones.length) return;
    for (const z of this.zones)
      this.near(z.x, z.y, z.r, (e) => {
        if (!e.isUnit || this.players[e.owner].team !== this.players[z.owner].team) return;
        if (z.fx === 'water' && e.has('thin')) this.harm(e, 8 * DT, null);
        else this.mend(e, z.heal * DT);
      });
    this.zones = this.zones.filter((z) => z.until > this.tick);
  }

  private stepThing(e: Entity): void {
    if (this.tick % 4) return;
    if (!e.has('firefly') && !e.has('spoon')) return;
    this.near(e.x, e.y, 1.3, (o) => {
      if (e.dead || !o.isUnit || this.players[o.owner].team !== 0 || o.kok) return;
      if (e.has('firefly')) o.hp = Math.min(o.maxHp, o.hp + 60);
      this.emit({ t: 'pick', what: e.def.id, x: e.x, y: e.y });
      e.dead = true;
      this.dirty = true;
    });
  }

  private stepCaravan(e: Entity): void {
    const hall = this.mine(e.owner).find((b) => b.def.drop && b.built >= 1);
    if (!hall) {
      e.auto = false;
      return;
    }
    const m = this.mods(e);
    if (e.work === 0) {
      if (this.go(e, e.homeX, e.homeY, m) || hypot(e.homeX - e.x, e.homeY - e.y) < 3) {
        e.work = 1;
        e.path = null;
      }
    } else {
      this.go(e, hall.x, hall.y, m);
      if (this.gap(e, hall) < 1.6) {
        const c = FACTIONS[this.players[e.owner].side].caravan!;
        this.earn(e.owner, 'kuk', c.kuk, e.x, e.y);
        this.earn(e.owner, 'les', c.les, e.x, e.y);
        this.earn(e.owner, 'eda', c.eda, e.x, e.y);
        this.take(e, null, true);
      }
    }
  }

  earn(owner: number, res: Res, n: number, x: number, y: number): void {
    const p = this.players[owner];
    p[res] += n;
    p.stats.got += n;
    this.emit({ t: 'drop', owner, res, n, x, y });
  }

  private gather(e: Entity, o: Extract<Order, { t: 'gather' }>, m: Mods): void {
    if (e.carry) {
      let best: Entity | null = null;
      let bd = Infinity;
      for (const b of this.list) {
        if (b.dead || b.owner !== e.owner || !(b.def.drop || b.def.takes?.includes(e.carry.res)) || b.built < 1 || b.rolling) continue;
        const d = hypot(b.x - e.x, b.y - e.y);
        if (d < bd) {
          bd = d;
          best = b;
        }
      }
      if (!best) return;
      if (this.gap(e, best) > 0.9) {
        const end = this.go(e, best.x, best.y, m);
        if (!end || this.gap(e, best) > 1.7) {
          if (end) e.path = null;
          return;
        }
      }
      this.earn(e.owner, e.carry.res, e.carry.n, e.x, e.y);
      e.carry = null;
      e.path = null;
      return;
    }
    if (o.cell === undefined && !o.id && e.orders.length > 1) return this.done(e);
    if (o.cell !== undefined) return this.chop(e, o, m);
    let n = this.get(o.id);
    if (!n || n.amount <= 0) {
      const res = n?.def.res ?? (RES.includes(e.tag as Res) ? (e.tag as Res) : 'kuk');
      const next = this.source(e, res, 22);
      if (!next) return this.done(e);
      e.orders[0] = next;
      e.path = null;
      return;
    }
    e.tag = n.def.res!;
    if (this.gap(e, n) > 0.85) {
      e.work = 0;
      const end = this.go(e, n.x, n.y, m);
      if (!end || this.gap(e, n) > 1.7) {
        if (!end) return;
        e.path = null;
        if (this.gap(e, n) < 3.5) return;
        this.shut.add(n.id);
        const next = this.source(e, n.def.res!, 22);
        if (next) e.orders[0] = next;
        else {
          this.msg(e.owner, 'Туда не пройти: мешают деревья или камни', true);
          this.done(e);
        }
        return;
      }
    }
    this.look(e, n.x, n.y);
    e.work += DT * (n.def.id === 'polyana' && this.dawn ? 1.7 : 1);
    if (this.tick % 14 === e.id % 14) e.strikeAt = this.tick;
    if (e.work < GATHER) return;
    e.work = 0;
    const take = Math.min(CARRY[n.def.res!], n.amount);
    n.amount -= take;
    e.carry = { res: n.def.res!, n: take };
    e.path = null;
    if (n.amount <= 0) this.take(n, null, true);
  }

  private chop(e: Entity, o: Extract<Order, { t: 'gather' }>, m: Mods): void {
    const { grid } = this;
    if (!grid.wood[o.cell!]) {
      const next = this.source(e, 'les', 26);
      if (!next) return this.done(e);
      e.orders[0] = next;
      e.path = null;
      return;
    }
    e.tag = 'les';
    const cx = (o.cell! % grid.w) + 0.5;
    const cy = Math.floor(o.cell! / grid.w) + 0.5;
    if (hypot(cx - e.x, cy - e.y) > 1.35) {
      e.work = 0;
      const end = this.go(e, cx, cy, m);
      if (!end) return;
      if (hypot(cx - e.x, cy - e.y) > 1.9) {
        this.barred.add(o.cell!);
        e.path = null;
        const next = this.source(e, 'les', 26);
        if (next) e.orders[0] = next;
        else this.done(e);
        return;
      }
    }
    this.look(e, cx, cy);
    e.work += DT;
    if (this.tick % 14 === e.id % 14) {
      e.strikeAt = this.tick;
      this.emit({ t: 'chop', x: cx, y: cy });
    }
    if (e.work < GATHER) return;
    e.work = 0;
    e.path = null;
    const take = Math.min(CARRY.les, grid.wood[o.cell!]);
    grid.wood[o.cell!] -= take;
    e.carry = { res: 'les', n: take };
    if (!grid.wood[o.cell!]) this.cut(o.cell!);
  }

  cut(cell: number): void {
    const cx = cell % this.grid.w;
    const cy = Math.floor(cell / this.grid.w);
    this.grid.wood[cell] = 0;
    this.grid.set(cx, cy, T.grass);
    this.felled++;
    this.barred.clear();
    this.shut.clear();
    this.emit({ t: 'felled', x: cx + 0.5, y: cy + 0.5 });
  }

  private hunt(e: Entity, o: Extract<Order, { t: 'hunt' }>, m: Mods): void {
    const t = this.get(o.id);
    if (e.carry) {
      e.orders.unshift({ t: 'gather', id: 0 });
      return;
    }
    if (!t || !t.has('beast') || !e.def.attack || m.disarm) {
      const next = !t && e.def.worker ? this.source(e, 'eda', 22) : null;
      if (!next) return this.done(e);
      e.orders[0] = next;
      e.path = null;
      return;
    }
    if (e.def.worker) e.tag = 'eda';
    if (this.gap(e, t) > e.def.attack.range + 0.15) {
      if (this.go(e, t.x, t.y, m)) e.path = null;
      return;
    }
    e.path = null;
    this.look(e, t.x, t.y);
    if (e.cd > 0) return;
    e.cd = e.def.attack.cd;
    e.strikeAt = this.tick;
    this.emit({ t: 'strike', id: e.id });
    t.target = e.id;
    t.chased = true;
    this.harm(t, this.power(e) * (e.def.worker ? 3 : 1), null);
  }

  private spill(t: Entity): void {
    this.vanish(t);
    this.emit({ t: 'spill', x: t.x, y: t.y });
    const n = this.spawn('uzelok', CALM, t.x, t.y);
    n.amount = t.def.meat ?? 60;
  }

  private stepBeast(e: Entity): void {
    const t = e.target ? this.get(e.target) : undefined;
    const since = this.tick - e.hitAt;
    if (e.chased && since > 160) {
      e.chased = false;
      e.target = 0;
      e.orders = [];
    }
    if (e.chased && t) {
      if (e.has('butt')) {
        if (this.gap(e, t) > 0.5) {
          if (!e.orders.length || since % 10 === 0) e.orders = [{ t: 'move', x: t.x, y: t.y }];
        } else {
          e.orders = [];
          this.look(e, t.x, t.y);
          if (e.cd <= 0) {
            e.cd = 1.6;
            e.strikeAt = this.tick;
            this.emit({ t: 'strike', id: e.id });
            this.harm(t, e.maxHp > 100 ? 11 : 5, null);
          }
        }
      } else if (since === 1) {
        const d = hypot(e.x - t.x, e.y - t.y) || 1;
        e.path = null;
        e.repath = 0;
        e.orders = [{ t: 'move', x: Math.max(3, Math.min(this.grid.w - 3, e.x + ((e.x - t.x) / d) * 3.4)), y: Math.max(3, Math.min(this.grid.h - 3, e.y + ((e.y - t.y) / d) * 3.4)) }];
      }
      return;
    }
    if (e.orders.length || (this.night && this.rules.cycle) || (this.tick + e.id * 37) % 140) return;
    const a = (e.id * 2.4 + this.tick * 0.013) % 6.28;
    e.orders = [{ t: 'move', x: e.homeX + cos(a) * 2, y: e.homeY + sin(a) * 2 }];
  }

  herd(id: string, x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) this.spawn(id, CALM, x + cos(i * 2.4) * (0.6 + i * 0.35), y + sin(i * 2.4) * (0.6 + i * 0.35));
    this.herds.push({ def: id, x, y, n, at: this.tick + HERD_EVERY });
  }

  private stepHerds(): void {
    for (const h of this.herds) {
      if (this.tick < h.at) continue;
      h.at = this.tick + HERD_EVERY;
      let left = 0;
      for (const e of this.list) if (!e.dead && e.def.id === h.def && hypot(e.x - h.x, e.y - h.y) < 12) left++;
      if (left < h.n && this.grid.walk(h.x, h.y)) this.spawn(h.def, CALM, h.x, h.y);
    }
  }

  tree(x: number, y: number, max: number, taken?: Set<number>): number {
    const { grid } = this;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    let best = -1;
    let bd = max;
    for (let r = 0; r <= Math.min(max, bd + 1); r++)
      for (let oy = -r; oy <= r; oy++)
        for (let ox = -r; ox <= r; ox += Math.abs(oy) === r ? 1 : Math.max(1, r * 2)) {
          const tx = cx + ox;
          const ty = cy + oy;
          if (!grid.inside(tx, ty)) continue;
          const i = ty * grid.w + tx;
          if (!grid.wood[i] || this.barred.has(i)) continue;
          if (!grid.open(tx + 1, ty) && !grid.open(tx - 1, ty) && !grid.open(tx, ty + 1) && !grid.open(tx, ty - 1)) continue;
          const d = hypot(tx + 0.5 - x, ty + 0.5 - y) + (taken?.has(i) ? 1.5 : 0);
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
    return best;
  }

  private source(e: Entity, res: Res, max: number): Order | null {
    if (res === 'les') {
      const taken = new Set<number>();
      for (const o of this.list) {
        const q = o.orders[0];
        if (o !== e && q?.t === 'gather' && q.cell !== undefined) taken.add(q.cell);
      }
      const cell = this.tree(e.x, e.y, max, taken);
      return cell < 0 ? null : { t: 'gather', id: 0, cell };
    }
    const n = this.findNode(e.x, e.y, res, max);
    if (res === 'kuk') return n ? { t: 'gather', id: n.id } : null;
    let best: Entity | null = null;
    let bd = n ? hypot(n.x - e.x, n.y - e.y) - 6 : max;
    for (const b of this.list) {
      if (b.dead || !b.has('beast')) continue;
      const d = hypot(b.x - e.x, b.y - e.y);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return best ? { t: 'hunt', id: (best as Entity).id } : n ? { t: 'gather', id: n.id } : null;
  }

  jobOf(e: Entity): Res | null {
    const o = e.orders[0];
    if (o?.t === 'hunt') return 'eda';
    if (o?.t !== 'gather') return null;
    return o.cell !== undefined ? 'les' : (this.get(o.id)?.def.res ?? (RES.includes(e.tag as Res) ? (e.tag as Res) : null));
  }

  send(e: Entity, res: Res, max = 26): boolean {
    const o = this.source(e, res, max);
    if (!o) return false;
    this.give(e, o);
    return true;
  }

  office(owner: number, x = 0, y = 0): Entity | undefined {
    return this.mine(owner)
      .filter((e) => e.has('office') && e.built >= 1)
      .sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y))[0];
  }

  staff(hall: Entity): Entity[] {
    return this.list.filter((e) => {
      const o = e.orders[0];
      return !e.dead && o?.t === 'paper' && o.id === hall.id;
    });
  }

  private legal(c: Cmd, one: Entity | null): boolean {
    const id = c.def ?? '';
    const at = c.id ? this.get(c.id) : undefined;
    switch (c.t) {
      case 'build':
        return !!one?.def.builds?.includes(id);
      case 'train':
        return !!one?.def.trains?.includes(id);
      case 'cast':
      case 'learn':
        return !!one?.def.abilities?.includes(id);
      case 'buy':
        return !!at?.def.sells?.includes(id);
      case 'recruit':
        return !!at?.def.hires?.includes(id);
      default:
        return true;
    }
  }

  exec(c: Cmd): string | null {
    this.log.push({ k: this.tick, ...c });
    const own = (id: number | undefined): Entity | null => {
      const e = id ? this.get(id) : null;
      return e && e.owner === c.o ? e : null;
    };
    const ids = (c.ids ?? []).filter((id) => own(id));
    const one = own(c.id);
    const x = c.x ?? 0;
    const y = c.y ?? 0;
    const q = !!c.q;
    if (!this.legal(c, one)) return 'Так нельзя';
    switch (c.t) {
      case 'fork':
        return one && c.def ? this.fork(one, c.def) : null;
      case 'smart':
        return ids.length ? this.smart(c.o, ids, x, y, c.tid ?? 0, q) : null;
      case 'move':
      case 'amove':
        this.move(ids, x, y, c.t === 'amove', q);
        return null;
      case 'halt':
        for (const id of ids) this.halt(this.get(id)!);
        return null;
      case 'hold':
        for (const id of ids) {
          const e = this.get(id)!;
          if (e.isUnit && e.def.attack) this.give(e, { t: 'hold' });
        }
        return null;
      case 'sit':
        for (const id of ids) {
          const e = this.get(id)!;
          const err = e.def.worker ? this.sit(e) : null;
          if (err) return err;
        }
        return null;
      case 'build':
        return one && c.def ? this.buildAt(one, c.def, x, y, q) : null;
      case 'train':
        return one && c.def ? this.train(one, c.def) : null;
      case 'cancel':
        if (one) this.cancel(one, c.n ?? 0);
        return null;
      case 'scrap':
        if (one) this.scrap(one);
        return null;
      case 'buy':
        return c.def && c.id ? this.buy(c.o, this.get(c.id)!, c.def) : null;
      case 'recruit':
        return c.def && c.id && this.get(c.id) ? this.recruit(c.o, this.get(c.id)!, c.def) : null;
      case 'item':
        return one ? this.useItem(one, c.n ?? 0) : null;
      case 'learn':
        return one && c.def ? this.learn(one, c.def) : null;
      case 'thank':
        return one && this.thank(one) ? 'ok' : null;
      case 'cast':
        return one && c.def ? this.useAbility(one, c.def, x, y, c.tid ?? 0, q) : null;
      case 'call':
        return one ? this.callIn(one) : null;
      case 'feast':
        return this.feast(c.o);
      case 'yield':
        if (this.rules.skirmish) this.finish(c.o !== HUMAN, c.o === HUMAN ? 'Вы сдались.' : 'Соперник сдался.');
        return null;
    }
  }

  digest(): number {
    let h = 2166136261 ^ this.tick;
    const mix = (n: number) => {
      h = Math.imul(h ^ (Math.round(n * 1000) | 0), 16777619);
    };
    for (const e of this.list) {
      if (e.dead) continue;
      mix(e.id);
      mix(e.x);
      mix(e.y);
      mix(e.hp);
      mix(e.owner);
      mix(e.orders.length);
      mix(e.mana);
      mix(e.xp);
      mix(e.buffs.length);
      mix(e.items.length);
    }
    mix(this.rng.state);
    mix(this.felled);
    for (const p of this.players) {
      mix(p.kuk);
      mix(p.les);
      mix(p.eda);
      mix(p.food);
    }
    return h >>> 0;
  }

  sit(e: Entity, queue = false): string | null {
    const hall = this.office(e.owner, e.x, e.y);
    if (!hall) return 'Конторки нет';
    if (e.orders[0]?.t === 'paper') return null;
    if (this.staff(hall).length >= SEATS) return 'В Конторке заняты все столы';
    this.give(e, { t: 'paper', id: hall.id }, queue);
    return null;
  }

  callIn(hall: Entity): string | null {
    const free = this.mine(hall.owner)
      .filter((e) => e.def.worker && (!e.orders.length || e.orders[0].t === 'gather' || e.orders[0].t === 'hunt'))
      .sort((a, b) => Number(!!a.carry) - Number(!!b.carry) || hypot(a.x - hall.x, a.y - hall.y) - hypot(b.x - hall.x, b.y - hall.y))[0];
    return free ? this.sit(free) : 'Свободных батраканов нет';
  }

  feast(owner: number): string | null {
    const p = this.players[owner];
    if (p.myak < FEAST) return 'Не хватает мякишей';
    p.myak -= FEAST;
    for (const e of this.mine(owner)) if (e.isUnit && !e.def.worker) this.addBuff(e, 'myakish', 20);
    const at = this.mine(owner).find((e) => e.has('canteen'));
    if (at) this.emit({ t: 'calm', id: at.id, x: at.x, y: at.y + 1 });
    this.msg(owner, 'Мякиши розданы, войско жуёт');
    return null;
  }

  private paper(e: Entity, o: Extract<Order, { t: 'paper' }>, m: Mods): void {
    const hall = this.get(o.id);
    const quit = () => {
      this.done(e);
      if (!e.orders.length) this.autoGather(e);
    };
    if (!hall || hall.owner !== e.owner || hall.built < 1) return quit();
    if (e.carry) {
      if (this.gap(e, hall) > 0.9) {
        const end = this.go(e, hall.x, hall.y, m);
        if (!end || this.gap(e, hall) > 1.7) {
          if (end) e.path = null;
          return;
        }
      }
      this.earn(e.owner, e.carry.res, e.carry.n, e.x, e.y);
      e.carry = null;
      e.path = null;
      return;
    }
    const open = (i: number) => this.grid.walk(hall.x + DESKS[i][0], hall.y + DESKS[i][1]);
    const taken = new Set(this.staff(hall).filter((q) => q !== e).map((q) => q.seat));
    if (e.seat < 0 || taken.has(e.seat) || !open(e.seat)) {
      e.seat = taken.size >= SEATS && !taken.has(-1) ? -1 : DESKS.findIndex((_, i) => !taken.has(i) && open(i));
      e.desk = false;
      e.path = null;
      if (e.seat < 0) return quit();
    }
    const x = hall.x + DESKS[e.seat][0];
    const y = hall.y + DESKS[e.seat][1];
    if (hypot(x - e.x, y - e.y) > 0.15) {
      e.desk = false;
      e.work = 0;
      const end = this.go(e, x, y, m);
      if (!end || hypot(x - e.x, y - e.y) > 0.9) {
        if (end) e.path = null;
        return;
      }
    }
    e.desk = true;
    e.face = 0;
    e.work += DT;
    if (this.tick % 14 === e.id % 14) e.strikeAt = this.tick;
    if (e.work < PAPER) return;
    e.work = 0;
    e.sheets++;
    const r = this.players[e.owner].report;
    if (r) r.got++;
  }

  private swap(e: Entity, o: Extract<Order, { t: 'swap' }>, m: Mods): void {
    const t = this.get(o.id);
    if (t && t.owner === e.owner && t.built >= 1 && e.kukish > 0) {
      if (this.gap(e, t) > 0.95) {
        const end = this.go(e, t.x, t.y, m);
        if (!end || this.gap(e, t) > 1.7) {
          if (end) e.path = null;
          return;
        }
      }
      this.players[e.owner].myak += e.kukish;
      this.emit({ t: 'myak', owner: e.owner, n: e.kukish, x: e.x, y: e.y });
      e.kukish = 0;
      this.addBuff(e, 'fed', 60);
    }
    this.done(e);
    if (!e.orders.length) this.autoGather(e);
  }

  private payday(p: Player, pay: number): void {
    const r = p.report!;
    const us = this.mine(p.id).filter((e) => e.def.worker && e.sheets > 0);
    const ok = r.got >= r.need;
    if (ok) {
      r.ok++;
      const prize = r.got * pay;
      p.kuk += prize;
      let sum = 0;
      for (const e of us) {
        const n = Math.max(1, Math.min(5, Math.floor(e.sheets / 7)));
        e.kukish = Math.min(10, e.kukish + n);
        sum += n;
      }
      this.msg(p.id, `Месяц закрыт. Кукичей в казну: ${prize}, кукишей батраканам: ${sum}`);
      const shops = this.mine(p.id).filter((e) => e.has('canteen') && e.built >= 1);
      if (!shops.length && sum) this.msg(p.id, 'Кукиши негде менять на мякиши: нужна Столовая', true);
      else
        for (const e of us) {
          const c = e.orders[0];
          if (c && c.t !== 'paper' && c.t !== 'gather' && c.t !== 'hunt') continue;
          const s = shops.sort((a, b) => hypot(a.x - e.x, a.y - e.y) - hypot(b.x - e.x, b.y - e.y))[0];
          e.orders.unshift({ t: 'swap', id: s.id });
          e.path = null;
          e.repath = 0;
          e.desk = false;
        }
    } else this.msg(p.id, `Месяц провален: бумажек ${r.got} из ${r.need}. Вместо кукишей выданы обещания`, true);
    for (const e of this.mine(p.id)) {
      e.sheets = 0;
      if (e.isUnit) this.addBuff(e, ok ? 'smile' : 'grim', 45);
    }
  }

  findNode(x: number, y: number, res: Res, max: number): Entity | undefined {
    let best: Entity | undefined;
    let bd = max;
    for (const n of this.list) {
      if (n.dead || n.def.res !== res || n.amount <= 0 || this.shut.has(n.id)) continue;
      const d = hypot(n.x - x, n.y - y);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  autoGather(e: Entity): void {
    const n: Record<Res, number> = { kuk: 0, les: 0, eda: 0 };
    for (const o of this.list) {
      const r = !o.dead && o !== e && o.owner === e.owner && o.def.worker ? this.jobOf(o) : null;
      if (r) n[r]++;
    }
    const order = [...RES].sort((a, b) => n[a] / SHARE[a] - n[b] / SHARE[b]);
    if (RES.includes(e.tag as Res)) order.unshift(e.tag as Res);
    for (const r of order) {
      const o = this.source(e, r, 24);
      if (!o) continue;
      e.orders = [o];
      return;
    }
  }

  private stepBuilding(e: Entity): void {
    if (e.built < 1) return;
    const o = e.orders[0];
    if (o && o.t === 'move' && e.has('wheels')) {
      if (!e.rolling) {
        e.rolling = true;
        this.grid.block(e.x, e.y, e.def.size!, false);
      }
      const end = this.go(e, o.x, o.y, PLAIN);
      if (end) this.park(e);
      return;
    }
    if (e.def.attack) {
      if (e.cd > 0) e.cd -= DT;
      const t = this.seek(e);
      if (t && e.cd <= 0) this.fight(e, t, PLAIN);
    }
    if (e.has('fork') && this.tick % 10 === e.id % 10)
      this.near(e.x, e.y, 4, (u) => {
        if (!u.isUnit || u.def.hero || u.kok || !this.hostile(e.owner, u.owner) || this.tick < u.lostAt) return;
        u.lostAt = this.tick + 200;
        this.addBuff(u, 'lost', 1.6, 1, e.x, e.y);
        this.emit({ t: 'scared', id: u.id, x: u.x, y: u.y });
      });
    const j = e.queue[0];
    if (!j) return;
    j.t += DT;
    if (j.t < j.total) return;
    e.queue.shift();
    this.deliver(e, j.def, j.revive);
  }

  private park(e: Entity): void {
    e.orders = [];
    e.path = null;
    const s = e.def.size!;
    const half = s % 2 ? 0.5 : 0;
    const bx = Math.round(e.x - half) + half;
    const by = Math.round(e.y - half) + half;
    for (let r = 0; r < 12; r++)
      for (let oy = -r; oy <= r; oy++)
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || !this.grid.clear(bx + ox, by + oy, s) || !this.grid.even(bx + ox, by + oy, s)) continue;
          e.x = bx + ox;
          e.y = by + oy;
          e.rolling = false;
          this.grid.block(e.x, e.y, s, true);
          this.evict(e);
          return;
        }
  }

  private deliver(b: Entity, id: string, revive: boolean): void {
    const ids = [id];
    const d = def(id);
    if (d.pairWith) ids.push(d.pairWith);
    const out: Entity[] = [];
    const ax = b.rally ? b.rally.x - b.x : 0;
    const ay = b.rally ? b.rally.y - b.y : 1;
    const l = hypot(ax, ay) || 1;
    for (const u of ids) {
      const e = this.spawn(u, b.owner, b.x + (ax / l) * (b.def.radius + 0.6), b.y + (ay / l) * (b.def.radius + 0.6));
      out.push(e);
      this.players[b.owner].stats.trained++;
      if (revive) {
        const p = this.players[b.owner];
        const i = p.fallen.findIndex((f) => f.def === u);
        if (i >= 0) this.restore(e, p.fallen.splice(i, 1)[0]);
      }
      this.emit({ t: 'trained', id: e.id, owner: b.owner });
      if (b.rally) this.sendTo(e, b.rally);
      else if (e.def.worker && this.players[b.owner].manual) this.autoGather(e);
    }
    if (out.length === 2) this.bond(out[0], out[1]);
  }

  restore(e: Entity, s: HeroSave): void {
    e.level = s.level;
    e.xp = s.xp;
    e.points = s.points;
    e.ranks = { ...e.ranks, ...s.ranks };
    e.items = [...s.items];
    const g = this.grow(e);
    e.maxHp += (s.level - 1) * g.hp;
    e.maxMana += (s.level - 1) * g.mana;
    for (const f of s.forks ?? []) this.fork(e, f);
    for (const it of e.items) e.maxHp += ITEMS[it].hp ?? 0;
    e.hp = e.maxHp;
    e.mana = e.maxMana * 0.5;
  }

  carried(e: Entity, k: 'atk' | 'speed'): number {
    let n = 0;
    for (const it of e.items) n += ITEMS[it][k] ?? 0;
    return n;
  }

  grow(e: Entity): Grow {
    return this.rules.skirmish ? e.def.grow ?? GROW : GROW;
  }

  bonus(e: Entity, k: keyof NonNullable<Fork['stat']>): number {
    let n = 0;
    for (const id of e.forks) n += e.def.forks?.find((f) => f.id === id)?.stat?.[k] ?? 0;
    return n;
  }

  forkDue(h: Entity): boolean {
    return !!h.def.forks?.some((f) => h.level >= f.at && !h.def.forks!.some((q) => q.at === f.at && h.forks.includes(q.id)));
  }

  fork(h: Entity, id: string): string | null {
    const f = h.def.forks?.find((q) => q.id === id);
    if (!f) return 'Такой развилки нет';
    if (h.level < f.at) return `Откроется на уровне ${f.at}`;
    if (h.forks.includes(id)) return null;
    if (h.def.forks!.some((q) => q.at === f.at && h.forks.includes(q.id))) return 'Выбор уже сделан';
    h.forks.push(id);
    if (f.stat?.hp) {
      h.maxHp += f.stat.hp;
      h.hp += f.stat.hp;
    }
    if (f.stat?.mana) {
      h.maxMana += f.stat.mana;
      h.mana += f.stat.mana;
    }
    for (const t of f.drop ?? []) h.lose.push(t);
    return null;
  }

  tuned(e: Entity, a: AbilityDef): AbilityDef {
    const duel = this.rules.skirmish ? DUEL[a.id] : undefined;
    if (!e.forks.length && !duel) return a;
    const ts = e.forks.flatMap((id) => e.def.forks?.find((f) => f.id === id)?.tune ?? []).filter((t) => t.ab === a.id);
    if (duel) ts.push(duel);
    if (!ts.length) return a;
    const k = (key: 'dur' | 'n' | 'radius' | 'heal' | 'cd' | 'mana' | 'rich') => ts.reduce((m, t) => m * (t[key] ?? 1), 1);
    const sc = <T extends Num | undefined>(n: T, m: number): T => (n === undefined || m === 1 ? n : Array.isArray(n) ? n.map((x) => x * m) : (n as number) * m) as T;
    const free = ts.some((t) => t.free);
    const effects: Effect[] = [];
    const swap = duel?.swap;
    const base = swap ? a.effects.map((f) => (f.do === 'buff' && swap[f.buff] ? { ...f, buff: swap[f.buff] } : f)) : a.effects;
    for (const f of duel?.add ? [...base, ...duel.add] : base) {
      if (free && price(f)) continue;
      if (price(f)) {
        effects.push(f);
        continue;
      }
      const g = { ...f } as Effect & { dur?: Num; n?: Num; radius?: Num; heal?: Num };
      if ('dur' in g && g.do !== 'night') g.dur = sc(g.dur, k('dur'));
      if ('n' in g && typeof g.n !== 'undefined' && !(g.do === 'damage' && g.pct)) g.n = sc(g.n, k('n'));
      if ('radius' in g) g.radius = sc(g.radius, k('radius'));
      if ('heal' in g) g.heal = sc(g.heal, k('heal'));
      if (g.do === 'damage' && duel?.foil) (g as { foil?: number }).foil = duel.foil;
      effects.push(g as Effect);
    }
    return {
      ...a,
      desc: duel?.note ? `${a.desc} ${duel.note}` : a.desc,
      radius: sc(a.radius, k('radius')),
      cd: sc(a.cd, k('cd')),
      mana: sc(a.mana, k('mana')),
      cost: free ? undefined : a.cost,
      aura: a.aura ? { ...a.aura, rich: (a.aura.rich ?? 0) * k('rich') } : undefined,
      effects,
    };
  }

  private sendTo(e: Entity, r: { x: number; y: number; id: number; cell?: number }): void {
    const t = r.id ? this.get(r.id) : undefined;
    if (r.cell !== undefined && e.def.worker && this.grid.wood[r.cell]) e.orders = [{ t: 'gather', id: 0, cell: r.cell }];
    else if (t?.has('beast') && e.def.worker) e.orders = [{ t: 'hunt', id: t.id }];
    else if (t && t.def.res && e.def.worker) e.orders = [{ t: 'gather', id: t.id }];
    else e.orders = [{ t: 'move', x: r.x, y: r.y }];
  }

  private upkeep(): void {
    for (const p of this.players) {
      if (p.side === 'wild') continue;
      p.food = 0;
      p.cap = 0;
    }
    const lone: Entity[] = [];
    const army = this.players.map(() => 0);
    for (const e of this.list) {
      if (e.dead) continue;
      const p = this.players[e.owner];
      if (e.isUnit) {
        if (!e.expire) {
          p.food += e.def.food ?? 0;
          army[e.owner] += e.def.food ?? 0;
        }
        if (e.def.pairWith && !this.get(e.pair)) lone.push(e);
        this.aura(e);
      } else if (e.isBuilding) {
        if (e.built >= 1) p.cap += e.def.feeds ?? 0;
        for (const j of e.queue) p.food += (def(j.def).food ?? 0) + (def(j.def).pairWith ? def(def(j.def).pairWith!).food ?? 0 : 0);
      }
    }
    for (const p of this.players) p.cap = Math.min(MAX_FOOD, p.cap);
    if (this.tick % ARMY_EVERY === 0) for (const p of this.players) p.stats.army.push(army[p.id]);
    if (this.tick % 40 === 0)
      for (const a of lone)
        for (const b of lone)
          if (a !== b && !a.pair && !b.pair && a.owner === b.owner && b.def.id === a.def.pairWith && hypot(a.x - b.x, a.y - b.y) < 10) {
            this.bond(a, b);
            break;
          }
    for (const p of this.players) this.faction(p);
    if (this.herds.length) this.stepHerds();
    if (this.tick % 1200 === 0) {
      this.barred.clear();
      this.shut.clear();
    }
    if (this.rules.skirmish && this.tick > 60) {
      const alive = (o: number) => this.list.some((e) => !e.dead && e.isBuilding && e.owner === o);
      if (!alive(FOE)) this.finish(true, 'Противник остался без построек и без планов.');
      else if (!alive(HUMAN)) this.finish(false, 'База потеряна. ОНО делает вид, что не смотрит.');
    }
  }

  finish(won: boolean, text: string): void {
    if (this.over) return;
    this.over = won ? 'win' : 'lose';
    this.emit({ t: 'over', won, text });
  }

  private aura(e: Entity): void {
    const apply = (id: string, r: number, k: number) =>
      this.near(e.x, e.y, r, (o) => {
        if (o.isUnit && !o.kok && this.players[o.owner].team === this.players[e.owner].team) this.addBuff(o, id, 0.8, k);
      });
    if (e.def.aura) apply(e.def.aura.buff, e.def.aura.radius, 1);
    if (!e.def.hero || this.mods(e).mute) return;
    for (const a of e.def.abilities ?? []) {
      const u = this.tuned(e, ABILITIES[a]).aura;
      const rank = e.ranks[a] ?? 0;
      if (u && rank > 0 && this.players[e.owner].kuk >= (u.rich ?? 0)) apply(u.buff, u.radius, val(u.k, rank, 1));
    }
  }

  private faction(p: Player): void {
    const f = FACTIONS[p.side];
    const r = p.report;
    if (r && f.report && this.tick >= r.at && this.mine(p.id).some((e) => e.def.drop)) {
      this.payday(p, f.report.pay);
      r.n++;
      r.got = 0;
      r.need = Math.min(f.report.max, f.report.base + f.report.step * r.n);
      r.at = this.tick + f.report.period * 20;
    }
    if (f.caravan && this.tick >= p.caravanAt) {
      p.caravanAt = this.tick + f.caravan.period * 20;
      const hall = this.mine(p.id).find((e) => e.def.drop && e.built >= 1 && !e.rolling);
      if (!hall) return;
      const shop = this.list.find((e) => !e.dead && e.def.id === 'lavka');
      const tx = shop ? shop.x : this.grid.w / 2;
      const ty = shop ? shop.y + 3 : this.grid.h / 2;
      const c = this.spawn(f.caravan.unit, p.id, hall.x, hall.y + 3, { auto: true });
      c.homeX = tx;
      c.homeY = ty;
      this.emit({ t: 'caravan', owner: p.id, x: c.x, y: c.y });
    }
  }

  canPay(owner: number, c: Cost | undefined): string | null {
    const p = this.players[owner];
    for (const r of RES) if ((c?.[r] ?? 0) > p[r]) return `Не хватает ${OF_RES[r]}`;
    return null;
  }

  private pay(owner: number, c: Cost | undefined): void {
    const p = this.players[owner];
    for (const r of RES) p[r] -= c?.[r] ?? 0;
  }

  canPlace(id: string, x: number, y: number): boolean {
    const d = def(id);
    const half = d.size! % 2 ? 0.5 : 0;
    const bx = Math.round(x - half) + half;
    const by = Math.round(y - half) + half;
    return this.grid.clear(bx, by, d.size!) && this.grid.even(bx, by, d.size!);
  }

  private place(e: Entity, id: string, x: number, y: number): string | null {
    const d = def(id);
    const err = this.canPay(e.owner, d.cost);
    if (err) return err;
    if (!this.canPlace(id, x, y)) return 'Здесь занято';
    this.pay(e.owner, d.cost);
    const b = this.spawn(id, e.owner, x, y);
    b.built = 0.02;
    b.hp = b.maxHp * 0.1;
    e.orders[0] = { t: 'work', id: b.id };
    e.path = null;
    e.repath = 0;
    this.emit({ t: 'place', id: b.id, owner: e.owner });
    return null;
  }

  interact(e: Entity, t: Entity): void {
    if (t.def.id === 'uzelok') {
      e.hp = Math.min(e.maxHp, e.hp + t.amount * 1.5);
      this.emit({ t: 'pick', what: 'uzelok', x: t.x, y: t.y });
      this.take(t, null, true);
      return;
    }
    if (t.kok === 2) {
      this.hire(e, t);
      return;
    }
    if (t.has('koksha')) {
      if (this.tick < t.petAt) {
        this.msg(e.owner, 'Кокшу недавно гладили');
        return;
      }
      t.petAt = this.tick + 20 * 60;
      this.emit({ t: 'pet', x: t.x, y: t.y });
      this.near(e.x, e.y, 9, (o) => {
        if (o.owner !== e.owner || !o.isUnit) return;
        o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.6);
        this.addBuff(o, 'petted', 20);
      });
      this.msg(e.owner, 'Кокша поглажена. Всем стало легче');
      return;
    }
    if (t.has('tube') && t.owner === e.owner && t.built >= 1) {
      const tubes = this.mine(e.owner).filter((b) => b.has('tube') && b.built >= 1).sort((a, b) => a.id - b.id);
      if (tubes.length < 2) {
        this.msg(e.owner, 'Некуда: нужна вторая труба', true);
        return;
      }
      const to = tubes[(tubes.indexOf(t) + 1) % tubes.length];
      const p = this.grid.nearest(to.x, to.y + to.def.radius + 0.5);
      if (!p) return;
      this.emit({ t: 'tube', x: e.x, y: e.y });
      [e.x, e.y] = p;
      e.px = e.x;
      e.py = e.y;
      e.homeX = e.x;
      e.homeY = e.y;
      this.emit({ t: 'tube', x: e.x, y: e.y });
    }
  }

  private hire(e: Entity, t: Entity): void {
    const p = this.players[e.owner];
    if (t.has('boss')) return;
    if (p.kuk < 40) {
      this.msg(e.owner, 'Бобыль просит 40 кукичей', true);
      return;
    }
    if (p.food + (t.def.food ?? 1) > p.cap && p.cap > 0) {
      this.msg(e.owner, 'Не хватает кашки', true);
      return;
    }
    p.kuk -= 40;
    p.stats.hired++;
    t.kok = 0;
    t.owner = e.owner;
    t.hp = t.maxHp;
    t.tag = 'hired';
    this.emit({ t: 'hire', id: t.id, owner: e.owner, x: t.x, y: t.y });
  }

  give(e: Entity, o: Order, queue = false): void {
    if (e.dead || e.kok) return;
    if (queue && e.orders.length) e.orders.push(o);
    else {
      e.orders = [o];
      e.path = null;
      e.repath = 0;
      e.stuck = 0;
      e.target = 0;
      e.chased = false;
      e.seat = -1;
      e.desk = false;
      if (o.t !== 'gather') e.work = e.tag === 'half' ? e.work : 0;
    }
  }

  halt(e: Entity): void {
    e.orders = [];
    e.seat = -1;
    e.desk = false;
    e.path = null;
    e.target = 0;
    e.chased = false;
    e.homeX = e.x;
    e.homeY = e.y;
  }

  move(ids: number[], x: number, y: number, attack = false, queue = false): void {
    const us = ids.map((i) => this.get(i)).filter((e): e is Entity => !!e && (e.isUnit || e.has('wheels')) && !e.has('auto'));
    const n = us.length;
    if (!n) return;
    const cols = Math.ceil(Math.sqrt(n));
    const cx = us.reduce((s, e) => s + e.x, 0) / n;
    const cy = us.reduce((s, e) => s + e.y, 0) / n;
    const ang = atan2(y - cy, x - cx);
    const slots: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const col = (i % cols) - (Math.min(cols, n - Math.floor(i / cols) * cols) - 1) / 2;
      const row = Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2;
      const fx = -row * 1.15;
      const fy = col * 1.15;
      slots.push([x + fx * cos(ang) - fy * sin(ang), y + fx * sin(ang) + fy * cos(ang)]);
    }
    us.sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y));
    for (const e of us) {
      let bi = 0;
      let bd = Infinity;
      slots.forEach((s, i) => {
        const d = hypot(s[0] - e.x, s[1] - e.y);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      const s = slots.splice(bi, 1)[0];
      const ok = e.def.fly || e.has('swim') || this.grid.walk(s[0], s[1]);
      const sx = ok ? s[0] : x;
      const sy = ok ? s[1] : y;
      this.give(e, attack && e.def.attack ? { t: 'amove', x: sx, y: sy } : { t: 'move', x: sx, y: sy }, queue);
    }
  }

  smart(owner: number, ids: number[], x: number, y: number, tid: number, queue = false): 'attack' | 'gather' | 'use' | 'move' | 'rally' {
    const t = tid ? this.get(tid) : undefined;
    const us = ids.map((i) => this.get(i)).filter((e): e is Entity => !!e && e.owner === owner);
    const units = us.filter((e) => e.isUnit);
    const wood = t ? undefined : this.woodAt(x, y);
    if (!units.length) {
      for (const b of us) if (b.def.trains) b.rally = { x: t ? t.x : x, y: t ? t.y : y, id: t?.def.res || t?.has('beast') ? t.id : 0, cell: t ? undefined : wood };
      return 'rally';
    }
    if (t) {
      if (this.hostile(owner, t.owner) && !t.kok) {
        for (const e of units) if (e.def.attack) this.give(e, { t: 'attack', id: t.id }, queue);
        return 'attack';
      }
      if (t.def.res) {
        const w = units.filter((e) => e.def.worker);
        for (const e of w) this.give(e, { t: 'gather', id: t.id }, queue);
        const rest = units.filter((e) => !e.def.worker);
        if (t.def.id === 'uzelok' && rest.length && !w.length) {
          const hurt = [...rest].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0];
          this.give(hurt, { t: 'use', id: t.id }, queue);
          return 'use';
        }
        this.move(rest.map((e) => e.id), x, y, false, queue);
        return w.length ? 'gather' : 'move';
      }
      if (t.has('beast')) {
        for (const e of units) if (e.def.attack) this.give(e, { t: 'hunt', id: t.id }, queue);
        return 'gather';
      }
      if (t.kok === 2 || t.has('koksha')) {
        const best = [...units].sort((a, b) => hypot(a.x - t.x, a.y - t.y) - hypot(b.x - t.x, b.y - t.y))[0];
        this.give(best, { t: 'use', id: t.id }, queue);
        return 'use';
      }
      if (t.owner === owner && t.has('tube') && t.built >= 1) {
        for (const e of units) this.give(e, { t: 'use', id: t.id }, queue);
        return 'use';
      }
      if (t.isBuilding && t.owner === owner && (t.built < 1 || t.hp < t.maxHp)) {
        const w = units.filter((e) => e.def.worker);
        for (const e of w) this.give(e, { t: 'work', id: t.id }, queue);
        if (w.length) return 'use';
      }
      if (t.owner === owner && t.built >= 1 && (t.has('office') || t.has('canteen'))) {
        const w = units.filter((e) => e.def.worker && (t.has('office') || e.kukish > 0));
        let n = 0;
        for (const e of w) {
          if (t.has('canteen')) this.give(e, { t: 'swap', id: t.id }, queue);
          else if (this.sit(e, queue)) {
            this.msg(owner, 'В Конторке заняты все столы', true);
            break;
          }
          n++;
        }
        if (n) return 'use';
      }
      if (t.isBuilding && t.owner === CALM) {
        this.move(units.map((e) => e.id), t.x, t.y + t.def.radius + 1, false, queue);
        return 'move';
      }
    }
    const cutters = wood === undefined ? [] : units.filter((e) => e.def.worker);
    if (cutters.length) {
      const taken = new Set<number>();
      for (const e of cutters) {
        const cell = taken.size ? this.tree(x, y, 6, taken) : wood!;
        taken.add(cell < 0 ? wood! : cell);
        this.give(e, { t: 'gather', id: 0, cell: cell < 0 ? wood! : cell }, queue);
      }
      this.move(units.filter((e) => !e.def.worker).map((e) => e.id), x, y, false, queue);
      return 'gather';
    }
    this.move(units.map((e) => e.id), x, y, false, queue);
    return 'move';
  }

  private woodAt(x: number, y: number): number | undefined {
    const { grid } = this;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (!grid.inside(cx, cy) || !grid.wood[cy * grid.w + cx]) return undefined;
    const near = this.tree(x, y, 4);
    return near < 0 ? cy * grid.w + cx : near;
  }

  buildAt(worker: Entity, id: string, x: number, y: number, queue = false): string | null {
    const d = def(id);
    const miss = this.lacks(worker.owner, d.needs);
    if (miss) return `Сначала нужно здание: ${miss}`;
    const err = this.canPay(worker.owner, d.cost);
    if (err) return err;
    if (!this.canPlace(id, x, y)) return 'Здесь занято';
    const half = d.size! % 2 ? 0.5 : 0;
    this.give(worker, { t: 'build', def: id, x: Math.round(x - half) + half, y: Math.round(y - half) + half }, queue);
    return null;
  }

  lacks(owner: number, needs: string[] | undefined): string | null {
    for (const n of needs ?? []) if (!this.list.some((e) => !e.dead && e.owner === owner && e.def.id === n && e.built >= 1)) return def(n).name;
    return null;
  }

  heroState(owner: number, id: string): 'none' | 'alive' | 'fallen' {
    if (this.list.some((e) => !e.dead && e.owner === owner && !e.expire && (e.def.id === id || e.queue.some((q) => q.def === id)))) return 'alive';
    return this.players[owner].fallen.some((f) => f.def === id) ? 'fallen' : 'none';
  }

  costOf(id: string): Cost {
    return (this.rules.skirmish ? DUEL_UNITS[id]?.cost : undefined) ?? def(id).cost ?? {};
  }

  heroGate(owner: number, id: string): string | null {
    const d = def(id);
    if (d.duel && !this.rules.skirmish) return 'Этот герой воюет только в бою против компьютера';
    if (!this.rules.skirmish || this.heroState(owner, id) === 'fallen') return null;
    let n = 0;
    for (const e of this.list) {
      if (e.dead || e.owner !== owner) continue;
      if (e.def.hero && !e.expire) n++;
      for (const q of e.queue) if (!q.revive && def(q.def).hero) n++;
    }
    if (n >= 3) return 'Героев уже трое';
    if (n === 0) return null;
    const elite = def(FACTIONS[this.players[owner].side].worker).builds?.find((b) => def(b).needs?.length);
    const miss = elite ? this.lacks(owner, [elite]) : null;
    return miss ? `Второй и третий герой — после здания: ${miss}` : null;
  }

  trainCost(owner: number, id: string): Cost {
    const d = def(id);
    if (!d.hero) return this.costOf(id);
    const f = this.players[owner].fallen.find((q) => q.def === id);
    if (f) return { kuk: 60 + f.level * 30 };
    const heroes = this.list.filter((e) => !e.dead && e.owner === owner && e.def.hero && !e.expire).length;
    return heroes === 0 ? { kuk: Math.round((d.cost?.kuk ?? 100) * 0.6) } : d.cost ?? {};
  }

  train(b: Entity, id: string): string | null {
    const d = def(id);
    if (b.built < 1 || b.rolling) return 'Здание не готово';
    if (b.queue.length >= 5) return 'Очередь заполнена';
    const miss = this.lacks(b.owner, d.needs);
    if (miss) return `Сначала нужно здание: ${miss}`;
    let revive = false;
    if (d.hero) {
      const s = this.heroState(b.owner, id);
      if (s === 'alive') return 'Этот герой уже здесь';
      const gate = this.heroGate(b.owner, id);
      if (gate) return gate;
      revive = s === 'fallen';
    }
    const c = this.trainCost(b.owner, id);
    const err = this.canPay(b.owner, c);
    if (err) return err;
    const p = this.players[b.owner];
    const food = (d.food ?? 0) + (d.pairWith ? def(d.pairWith).food ?? 0 : 0);
    if (p.food + food > p.cap) return 'Не хватает кашки: постройте кухню';
    this.pay(b.owner, c);
    p.food += food;
    b.queue.push({ def: id, t: 0, total: d.time ?? 15, revive });
    return null;
  }

  cancel(b: Entity, i: number): void {
    const j = b.queue[i];
    if (!j) return;
    b.queue.splice(i, 1);
    const c = j.revive ? { kuk: 60 } : this.costOf(j.def);
    for (const r of RES) this.players[b.owner][r] += (c as Cost)?.[r] ?? 0;
  }

  scrap(b: Entity): void {
    if (b.built >= 1) return;
    const c = b.def.cost;
    for (const r of RES) this.players[b.owner][r] += Math.round((c?.[r] ?? 0) * 0.75);
    this.take(b, null, true);
  }

  buy(owner: number, shop: Entity, id: string): string | null {
    const it = ITEMS[id];
    const h = this.mine(owner).find((e) => e.def.hero && !e.expire && this.gap(e, shop) < 4);
    if (!h) return 'Герой должен подойти к лавке';
    if (h.items.length >= 6) return 'У героя заняты все карманы';
    const err = this.canPay(owner, it.cost);
    if (err) return err;
    this.pay(owner, it.cost);
    h.items.push(id);
    if (it.hp) {
      h.maxHp += it.hp;
      h.hp += it.hp;
    }
    return null;
  }

  recruit(owner: number, at: Entity, id: string): string | null {
    const d = def(id);
    if (!this.mine(owner).some((e) => e.isUnit && this.gap(e, at) < 5)) return 'Подойдите к дуплу';
    if (this.first(owner, id)) return 'Он уже с вами';
    const err = this.canPay(owner, d.cost);
    if (err) return err;
    const p = this.players[owner];
    if (p.cap > 0 && p.food + (d.food ?? 1) > p.cap) return 'Не хватает кашки';
    this.pay(owner, d.cost);
    const e = this.spawn(id, owner, at.x, at.y + at.def.radius + 1);
    this.emit({ t: 'trained', id: e.id, owner });
    return null;
  }

  useItem(h: Entity, i: number): string | null {
    const it = ITEMS[h.items[i]];
    if (!it) return null;
    if (!it.effects) return 'Это носят, а не применяют';
    h.items.splice(i, 1);
    for (const f of it.effects) this.apply(h, f, 1, h.x, h.y, h);
    return null;
  }

  learn(h: Entity, id: string): string | null {
    const a = ABILITIES[id];
    const r = h.ranks[id] ?? 0;
    if (h.points <= 0) return 'Нет очков умений';
    if (r >= a.ranks) return 'Умение изучено полностью';
    if (a.level && h.level < a.level) return `Нужен уровень ${a.level}`;
    if (!a.level && h.level < r * 2 + 1) return `Следующая ступень на уровне ${r * 2 + 1}`;
    h.points--;
    h.ranks[id] = r + 1;
    return null;
  }

  thank(e: Entity): boolean {
    if (!e.thanks) return false;
    e.thanks = 0;
    return true;
  }

  private hush(e: Entity, a: AbilityDef): string | null {
    const m = this.mods(e);
    if (m.mute) return 'Герой молчит: умения не работают';
    return m.root && a.effects.some((f) => f.do === 'dash') ? 'Герой прилип к месту' : null;
  }

  useAbility(e: Entity, id: string, x: number, y: number, tid: number, queue = false): string | null {
    const a = this.tuned(e, ABILITIES[id]);
    const r = e.ranks[id] ?? 0;
    if (a.target === 'passive') return null;
    if (r <= 0) return 'Умение не изучено';
    const block = this.hush(e, a);
    if (block) return block;
    if ((e.cds[id] ?? 0) > 0) return 'Ещё не готово';
    if (e.mana < val(a.mana, r)) return 'Не хватает духа';
    const err = this.canPay(e.owner, a.cost);
    if (err) return err;
    const t = tid ? this.get(tid) : undefined;
    if (a.target === 'enemy' && (!t || !this.valid(e, t))) return 'Нужен враг';
    if (a.target === 'ally' && (!t || !t.isUnit || this.players[t.owner].team !== this.players[e.owner].team)) return 'Нужен союзник';
    if (a.target === 'self') {
      const m = this.mods(e);
      if (m.stun || m.panic) return 'Сейчас не может';
      this.cast(e, ABILITIES[id], e.x, e.y, e);
      return null;
    }
    this.give(e, { t: 'cast', ab: id, x, y, id: t?.id ?? 0 }, queue);
    return null;
  }

  private cast(e: Entity, base: AbilityDef, x: number, y: number, t?: Entity): void {
    const a = this.tuned(e, base);
    const r = e.ranks[a.id] ?? 1;
    if (e.mana < val(a.mana, r) || (e.cds[a.id] ?? 0) > 0 || this.canPay(e.owner, a.cost) || this.hush(e, a)) return;
    e.mana -= val(a.mana, r);
    e.cds[a.id] = val(a.cd, r);
    this.pay(e.owner, a.cost);
    if (t !== e) this.look(e, x, y);
    e.strikeAt = this.tick;
    this.emit({ t: 'cast', id: e.id, ab: a.id, x, y, r: a.radius ?? 1 });
    for (const f of a.effects) this.apply(e, f, r, x, y, t);
  }

  private apply(e: Entity, f: Effect, r: number, x: number, y: number, t?: Entity): void {
    const area = (radius: number, foe: boolean): Entity[] => {
      const out: Entity[] = [];
      this.near(x, y, radius, (o) => {
        if (!o.isUnit || o.kok || o.safe) return;
        if (foe ? this.hostile(e.owner, o.owner) : this.players[o.owner].team === this.players[e.owner].team) out.push(o);
      });
      return out;
    };
    const who = (on: 'self' | 'target' | 'area', radius: number, foe: boolean): Entity[] =>
      (on === 'self' ? [e] : on === 'target' ? (t ? [t] : []) : area(radius, foe)).filter((o) => !this.hostile(e.owner, o.owner) || !this.mods(o).ward);
    switch (f.do) {
      case 'buff':
        for (const o of who(f.on, val(f.radius, r, 3), f.side === 'enemy')) this.addBuff(o, f.buff, val(f.dur, r), 1, x, y);
        return;
      case 'damage':
        for (const o of who(f.on, val(f.radius, r, 3), true)) this.harm(o, (f.pct ? o.hp * val(f.n, r) : val(f.n, r)) * (o.expire ? f.foil ?? 1 : 1), e);
        return;
      case 'heal':
        for (const o of who(f.on, val(f.radius, r, 3), false)) this.mend(o, val(f.n, r));
        return;
      case 'purge':
        for (const o of who(f.on, val(f.radius, r, 3), f.side === 'enemy')) o.buffs = o.buffs.filter((b) => !!BUFFS[b.id].good !== (f.side === 'enemy'));
        return;
      case 'burn':
        for (const o of who(f.on, val(f.radius, r, 3), true)) {
          const n = Math.min(o.mana, val(f.n, r));
          if (n <= 0) continue;
          o.mana -= n;
          this.harm(o, n, e);
        }
        return;
      case 'dismiss':
        for (const o of who(f.on, val(f.radius, r, 3), true)) if (o.expire) this.harm(o, o.maxHp * 9, e);
        return;
      case 'steal':
        for (const o of who('target', 0, true)) {
          for (const b of o.buffs) if (BUFFS[b.id].good) this.addBuff(e, b.id, (b.until - this.tick) * DT, b.k, b.x, b.y);
          o.buffs = o.buffs.filter((b) => !BUFFS[b.id].good);
        }
        return;
      case 'zone': {
        const dur = val(f.dur, r);
        const rad = val(f.radius, r);
        this.zones.push({ x, y, r: rad, until: this.tick + dur * 20, owner: e.owner, heal: val(f.heal, r), fx: f.fx });
        this.emit({ t: 'zone', fx: f.fx, x, y, r: rad, dur });
        return;
      }
      case 'reveal':
        this.players[e.owner].reveal = this.tick + val(f.dur, r) * 20;
        return;
      case 'dash': {
        const p = this.grid.nearest(x, y);
        if (p) [e.x, e.y] = p;
        e.path = null;
        return;
      }
      case 'clone': {
        const src = f.on === 'self' ? [e] : f.on === 'target' ? (t ? [t] : []) : area(8, false).filter((o) => o.owner === e.owner && !o.def.hero && !o.expire && !o.def.worker && !o.has('auto')).slice(0, f.n ?? 5);
        for (const o of src) {
          if (o.def.hero && o !== e) continue;
          this.copy(o, e.owner, val(f.dur, r));
        }
        return;
      }
      case 'summon':
        for (let i = 0; i < val(f.n, r); i++) {
          const p = this.grid.nearest(x + (i ? this.rng.range(-1, 1) : 0), y + (i ? this.rng.range(-1, 1) : 0));
          if (p) this.spawn(f.unit, e.owner, p[0], p[1], { expire: this.tick + val(f.dur, r) * 20 });
        }
        return;
      case 'night':
        if (this.rules.cycle) {
          this.night = true;
          this.dayT = Math.max(0, this.rules.nightLen - f.dur);
          this.ono = null;
          this.emit({ t: 'dawn', day: false });
        }
        return;
      case 'gaze':
        this.callOno(e.x, e.y);
        return;
      case 'hurt':
        e.hp = Math.max(1, e.hp - e.maxHp * f.pct);
        return;
      case 'thanks':
        e.thanks = this.tick + f.window * 20;
        return;
      case 'mana':
        e.mana = Math.min(e.maxMana, e.mana + f.n);
        return;
      case 'respec': {
        let n = 0;
        for (const k in e.ranks) {
          n += e.ranks[k];
          e.ranks[k] = 0;
        }
        e.points += n;
        e.cds = {};
        return;
      }
      case 'recall': {
        const home = this.mine(e.owner).find((b) => b.def.drop && b.built >= 1);
        const p = home ? this.grid.nearest(home.x, home.y + home.def.radius + 1) : null;
        if (!p) return;
        [e.x, e.y] = p;
        e.path = null;
        e.orders = [];
        this.emit({ t: 'cast', id: e.id, ab: 'recall', x: e.x, y: e.y, r: 1 });
      }
    }
  }

  copy(o: Entity, owner: number, dur: number): Entity {
    const c = this.spawn(o.def.id, owner, o.x + 0.6, o.y + 0.4);
    c.maxHp = c.hp = Math.max(1, o.maxHp * 0.5);
    c.level = o.level;
    c.points = 0;
    for (const k in c.ranks) c.ranks[k] = 0;
    if (dur) c.expire = this.tick + Math.round(dur * 20);
    c.face = o.face;
    return c;
  }

  hasTrait(e: Entity, t: Trait): boolean {
    return e.has(t);
  }
}
