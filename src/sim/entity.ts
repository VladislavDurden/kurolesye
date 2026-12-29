import { def } from '../data/units';
import type { Buff, Order, Res, UnitDef } from './types';

export interface Job {
  def: string;
  t: number;
  total: number;
  revive: boolean;
}

export class Entity {
  readonly def: UnitDef;
  x: number;
  y: number;
  px: number;
  py: number;
  face = 0;
  hp: number;
  maxHp: number;
  mana = 0;
  maxMana = 0;
  orders: Order[] = [];
  path: number[] | null = null;
  pi = 0;
  gx = 0;
  gy = 0;
  repath = 0;
  sx = 0;
  sy = 0;
  stuck = 0;
  target = 0;
  cd = 0;
  stunCd = 0;
  strikeAt = -99;
  hitAt = -999;
  movedAt = 0;
  moving = false;
  buffs: Buff[] = [];
  cds: Record<string, number> = {};
  ranks: Record<string, number> = {};
  level = 1;
  xp = 0;
  points = 0;
  items: string[] = [];
  forks: string[] = [];
  lose: string[] = [];
  pair = 0;
  built = 1;
  queue: Job[] = [];
  rally: { x: number; y: number; id: number; cell?: number } | null = null;
  amount = 0;
  carry: { res: Res; n: number } | null = null;
  work = 0;
  sheets = 0;
  kukish = 0;
  seat = -1;
  desk = false;
  kok: 0 | 1 | 2 = 0;
  kokUntil = 0;
  homeX: number;
  homeY: number;
  chased = false;
  expire = 0;
  passive = false;
  ink = false;
  auto = false;
  rolling = false;
  croakAt = 0;
  thanks = 0;
  gaze = 0;
  lostAt = 0;
  petAt = 0;
  tag = '';
  safe = false;
  dead = false;

  constructor(readonly id: number, defId: string, public owner: number, x: number, y: number) {
    this.def = def(defId);
    this.x = this.px = this.homeX = x;
    this.y = this.py = this.homeY = y;
    this.hp = this.maxHp = this.def.hp;
    this.mana = this.maxMana = this.def.mana ?? 0;
    this.amount = this.def.amount ?? 0;
  }

  get isUnit(): boolean {
    return this.def.kind === 'unit';
  }

  get isBuilding(): boolean {
    return this.def.kind === 'building';
  }

  has(trait: NonNullable<UnitDef['traits']>[number]): boolean {
    return (this.def.traits?.includes(trait) ?? false) && !this.lose.includes(trait);
  }

  buff(id: string): Buff | undefined {
    return this.buffs.find((b) => b.id === id);
  }
}
