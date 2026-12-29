import type { Painter } from './painter';
import type { Entity } from './entity';
import { BANTER, DUSK, KAZIMIR } from '../data/banter';
import { CALM, HUMAN } from './types';
import type { SideId } from './types';
import { LEVELS, World } from './world';
import { hypot } from './fmath';

export type Theme = 'forest' | 'swamp' | 'city' | 'sky' | 'cave' | 'office' | 'mist' | 'desert' | 'bread' | 'old' | 'terrace';
export type Flags = Record<string, string | number | boolean>;

export interface Goal {
  id: string;
  text: string;
  state: 'open' | 'done' | 'failed';
  optional: boolean;
}

export interface Choice {
  id: string;
  who: string;
  text: string;
  options: string[];
}

export interface Ending {
  title: string;
  text: string[];
  fates?: string[];
}

export interface MissionDef {
  id: string;
  n: number;
  title: string;
  place: string;
  brief: string[];
  ink?: string[];
  after?: string;
  front?: number;
  draft?: boolean;
  theme: Theme;
  sides: [SideId, SideId];
  ally?: SideId;
  side?: { goal: string; gift: string };
  sky?: { at?: number; night?: boolean; day?: number; dark?: number };
  map(): Painter;
  setup(m: Mission): void;
  triggers: [id: string, when: (m: Mission) => boolean, run: (m: Mission) => void][];
  tick?(m: Mission): void;
  choose?(m: Mission, id: string, pick: number): void;
}

interface Timer {
  at: number;
  run: () => void;
}

export class Mission {
  readonly w: World;
  readonly vars: Record<string, number> = {};
  readonly flags: Flags;
  readonly fired = new Set<string>();
  goals: Goal[] = [];
  choice: Choice | null = null;
  ending: Ending | null = null;
  meter: { name: string; value: number; max: number; low?: boolean } | null = null;
  start = { x: 0, y: 0 };
  private timers: Timer[] = [];
  private kept: string[] | null = [];
  private chatAt = 25;
  private quietAt = 0;
  private wasNight: boolean | null = null;
  private spoonEnt: Entity | null = null;

  constructor(readonly def: MissionDef, flags: Flags = {}, readonly spoons = 0, diff = 1) {
    const p = def.map();
    this.flags = { ...flags };
    this.w = new World({ w: p.w, h: p.h, terrain: p.t, lvl: p.l, seed: def.n * 97 + 13, sides: def.sides, ally: def.ally });
    this.w.diff = diff;
    this.w.scenario = this;
    for (const pl of this.w.players) {
      pl.kuk = 0;
      pl.les = 0;
      pl.eda = 0;
    }
    if (def.sky) {
      this.w.rules.cycle = true;
      this.w.rules.dayLen = def.sky.day ?? 150;
      this.w.rules.nightLen = def.sky.dark ?? 90;
      this.w.night = !!def.sky.night;
      this.w.dayT = def.sky.at ?? 0;
    }
    def.setup(this);
    if (def.side) this.goal('side', def.side.goal, true);
    this.spoonEnt = this.w.list.find((e) => ['spoon', 'litera', 'oguzok'].includes(e.def.id)) ?? null;
    const kept = this.kept ?? [];
    this.kept = null;
    if (kept.length && !def.front && !def.draft) this.after(4, () => this.say('artem', `Пишу по памяти, а память у меня хорошая: ${kept.join(' и ')} теперь на уровень старше, чем было задумано.`));
  }

  get time(): number {
    return this.w.tick / 20;
  }

  update(): void {
    if (this.choice || this.w.over) return;
    if (this.timers.length) {
      const due = this.timers.filter((t) => t.at <= this.w.tick);
      this.timers = this.timers.filter((t) => t.at > this.w.tick);
      for (const t of due) t.run();
    }
    this.def.tick?.(this);
    for (const [id, when, run] of this.def.triggers) {
      if (this.w.over) return;
      if (this.fired.has(id) || !when(this)) continue;
      this.fired.add(id);
      run(this);
    }
    if (this.w.over) return;
    this.spoonCheck();
    if (this.def.sky) this.duskCheck();
    this.chatter();
  }

  private duskCheck(): void {
    const { night } = this.w;
    if (this.wasNight === null) this.wasNight = night;
    if (night === this.wasNight) return;
    this.wasNight = night;
    const key = night ? 'dusk' : 'dawnsay';
    if (this.vars[key]) return;
    this.vars[key] = 1;
    const l = DUSK[this.def.front ? 2 : this.def.draft ? 3 : 1][night ? 0 : 1];
    const line = l[this.def.n % l.length];
    this.after(1.5, () => this.say(this.def.front ? 'tihon' : this.def.draft ? 'diktor' : 'artem', line));
  }

  hideSpoon(): void {
    if (this.spoonEnt) this.w.vanish(this.spoonEnt);
    this.spoonEnt = null;
  }

  private spoonCheck(): void {
    const s = this.spoonEnt;
    if (!s?.dead) return;
    this.spoonEnt = null;
    this.vars.spoon = 1;
    if (s.def.id !== 'spoon') return;
    const line = KAZIMIR[Math.min(KAZIMIR.length - 1, this.spoons)];
    if (this.w.mine(HUMAN, 'kazimir').length) {
      this.after(3, () => this.say('kazimir', line));
      return;
    }
    const k = this.add('kazimir', CALM, s.x + 1.2, s.y + 0.8, { passive: true, safe: true, tag: 'kazimir' });
    this.after(3, () => this.say('kazimir', line));
    this.after(7, () => {
      const p = this.w.mine(HUMAN).filter((e) => e.isUnit).sort((a, b) => hypot(a.x - k.x, a.y - k.y) - hypot(b.x - k.x, b.y - k.y))[0];
      const d = p ? Math.max(0.1, hypot(k.x - p.x, k.y - p.y)) : 1;
      const tx = p ? k.x + ((k.x - p.x) / d) * 9 : k.x + 9;
      const ty = p ? k.y + ((k.y - p.y) / d) * 9 : k.y;
      this.w.move([k.id], Math.max(4, Math.min(this.w.grid.w - 4, tx)), Math.max(4, Math.min(this.w.grid.h - 4, ty)));
    });
    this.after(15, () => this.w.vanish(k));
  }

  private chatter(): void {
    if ((this.def.n > 10 && !this.def.draft) || this.time < this.chatAt || this.w.tick - this.quietAt < 20 * 12) return;
    this.chatAt = this.time + 8;
    const us = this.w.list.filter((e) => !e.dead && e.owner === HUMAN && e.isUnit && !e.kok);
    const calm = (e: Entity): boolean => !e.target && !this.w.list.some((o) => !o.dead && o.isUnit && !!o.def.attack && !o.passive && !o.kok && this.w.hostile(HUMAN, o.owner) && hypot(o.x - e.x, o.y - e.y) < 10);
    for (const b of BANTER) {
      if (this.flags[`b_${b.id}`] || (b.when && !b.when(this.flags))) continue;
      const x = us.find((e) => e.def.id === b.a);
      const y = x && us.find((e) => e.def.id === b.b && e !== x && hypot(e.x - x.x, e.y - x.y) < 6);
      if (!x || !y || !calm(x) || !calm(y)) continue;
      this.flags[`b_${b.id}`] = true;
      this.chatAt = this.time + 50;
      this.talk(b.lines);
      return;
    }
  }

  was(id: string): boolean {
    return this.fired.has(id);
  }

  after(sec: number, run: () => void): void {
    this.timers.push({ at: this.w.tick + Math.round(sec * 20), run });
  }

  say(who: string, text: string): void {
    this.quietAt = this.w.tick;
    this.w.emit({ t: 'say', who, text });
  }

  talk(lines: [string, string][]): void {
    for (const [who, text] of lines) this.say(who, text);
  }

  goal(id: string, text: string, optional = false): void {
    const g = this.goals.find((q) => q.id === id);
    if (g) {
      g.text = text;
      return;
    }
    this.goals.push({ id, text, state: 'open', optional });
    this.w.emit({ t: 'goal' });
  }

  done(id: string): void {
    const g = this.goals.find((q) => q.id === id);
    if (!g || g.state !== 'open' || id === 'side') return;
    g.state = 'done';
    this.w.emit({ t: 'goal' });
  }

  fail(id: string): void {
    const g = this.goals.find((q) => q.id === id);
    if (!g || g.state !== 'open') return;
    g.state = 'failed';
    this.w.emit({ t: 'goal' });
  }

  get side(): Goal['state'] | null {
    return this.goals.find((q) => q.id === 'side')?.state ?? null;
  }

  sideDone(): void {
    const g = this.goals.find((q) => q.id === 'side');
    if (!g || g.state !== 'open') return;
    g.state = 'done';
    this.flags[`t_${this.def.id}`] = true;
    this.w.emit({ t: 'goal' });
    this.w.msg(HUMAN, 'Поручение выполнено. Летопись это запомнит');
  }

  sideFail(): void {
    const g = this.goals.find((q) => q.id === 'side');
    if (!g || g.state !== 'open') return;
    g.state = 'failed';
    this.w.emit({ t: 'goal' });
    this.w.msg(HUMAN, 'Поручение сорвалось', true);
  }

  gift(id: string): boolean {
    return !!this.flags[`t_${id}`];
  }

  ask(id: string, who: string, text: string, options: string[]): void {
    this.choice = { id, who, text, options };
    this.w.emit({ t: 'choice', id });
  }

  pick(i: number): void {
    const c = this.choice;
    if (!c) return;
    this.choice = null;
    this.def.choose?.(this, c.id, i);
  }

  win(text: string): void {
    const p = this.w.players[HUMAN];
    for (const h of [...this.w.mine(HUMAN).filter((e) => e.def.hero && !e.expire), ...p.fallen.map((f) => ({ def: { id: f.def }, xp: f.xp }))]) {
      const k = `xp_${h.def.id}`;
      this.flags[k] = Math.max(Number(this.flags[k] ?? 0), Math.floor(h.xp));
    }
    for (const h of this.w.mine(HUMAN)) if (h.def.hero && !h.expire && h.forks.length) this.flags[`fk_${h.def.id}`] = h.forks.join(',');
    for (const f of p.fallen) if (f.forks?.length) this.flags[`fk_${f.def}`] = f.forks.join(',');
    this.w.finish(true, text);
  }

  lose(text: string): void {
    this.w.finish(false, text);
  }

  begin(x: number, y: number): void {
    this.start = { x, y };
  }

  add(id: string, owner: number, x: number, y: number, o: Partial<Entity> = {}): Entity {
    return this.w.spawn(id, owner, x, y, o);
  }

  pairOf(a: string, b: string, owner: number, x: number, y: number): void {
    this.w.bond(this.add(a, owner, x, y), this.add(b, owner, x + 0.9, y));
  }

  group(ids: string[], owner: number, x: number, y: number, o: Partial<Entity> = {}): Entity[] {
    const c = Math.ceil(Math.sqrt(ids.length));
    return ids.map((id, i) => this.add(id, owner, x + (i % c) * 1.1 - c / 2, y + Math.floor(i / c) * 1.1 - c / 2, o));
  }

  raid(ids: string[], owner: number, x: number, y: number, tx: number, ty: number, o: Partial<Entity> = {}): Entity[] {
    const us = this.group(ids, owner, x, y, o);
    for (const e of us) this.w.give(e, { t: 'amove', x: tx, y: ty });
    return us;
  }

  hero(id = 'akaky'): Entity | undefined {
    return this.w.list.find((e) => !e.dead && e.owner === HUMAN && e.def.id === id && !e.expire);
  }

  within(x: number, y: number, r: number, id?: string): boolean {
    return this.w.list.some((e) => !e.dead && e.isUnit && e.owner === HUMAN && (!id || e.def.id === id) && hypot(e.x - x, e.y - y) <= r);
  }

  level(e: Entity, n: number): void {
    if (n > 1) this.w.gainXp(e, LEVELS[Math.min(5, n - 1)] + 1);
    const was = Number(this.flags[`xp_${e.def.id}`] ?? 0);
    if (e.owner === HUMAN && e.def.hero && n < LEVELS.length && was > e.xp) {
      const lv = e.level;
      this.w.gainXp(e, Math.min(was, LEVELS[n] + 1) - e.xp);
      if (e.level > lv && this.kept) this.kept.push(e.def.name);
    }
    for (const id of String(this.flags[`fk_${e.def.id}`] ?? '').split(',')) if (id && e.owner === HUMAN) this.w.fork(e, id);
    e.hp = e.maxHp;
    e.mana = e.maxMana;
  }

  patrol(e: Entity, pts: [number, number][]): void {
    if (e.dead || e.orders.length || e.target) return;
    const i = (e.work = (e.work + 1) % pts.length);
    e.orders = [{ t: 'amove', x: pts[i][0], y: pts[i][1] }];
  }
}
