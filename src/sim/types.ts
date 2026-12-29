export type Res = 'kuk' | 'les' | 'eda';
export const RES: readonly Res[] = ['kuk', 'les', 'eda'];
export type Cost = Partial<Record<Res, number>>;
export type SideId = 'grove' | 'city' | 'circus' | 'witch' | 'dairy' | 'wild';
export type Num = number | number[];

export const val = (n: Num | undefined, rank: number, or = 0): number =>
  n === undefined ? or : Array.isArray(n) ? n[Math.max(0, Math.min(rank, n.length) - 1)] : n;

export const HUMAN = 0;
export const FOE = 1;
export const WILD = 2;
export const CALM = 3;
export const GAZE = { r: 6.5, half: 0.62 } as const;

export type Trait =
  | 'frogFear'
  | 'croak'
  | 'kok'
  | 'comb'
  | 'dew'
  | 'firefly'
  | 'spoon'
  | 'koksha'
  | 'loyal'
  | 'offender'
  | 'yellow'
  | 'wheels'
  | 'auto'
  | 'caravan'
  | 'tube'
  | 'fork'
  | 'puddle'
  | 'swim'
  | 'boss'
  | 'thin'
  | 'office'
  | 'canteen'
  | 'quiet'
  | 'thief'
  | 'gazer'
  | 'lamp'
  | 'beast'
  | 'butt'
  | 'still';

export interface AttackDef {
  dmg: number;
  range: number;
  cd: number;
  shot?: 'spore' | 'coin' | 'bolt' | 'spark' | 'paper' | 'curd' | 'ink' | 'acid';
  splash?: number;
  coin?: number;
  dispel?: boolean;
  stun?: number;
  stunCd?: number;
}

export interface Barks {
  sel: string[];
  ok: string[];
  mad: string[];
}

export interface AuraDef {
  buff: string;
  radius: number;
  k?: Num;
  rich?: number;
}

export interface Grow {
  hp: number;
  dmg: number;
  mana: number;
  armor?: number;
  regen?: number;
  atk?: number;
  hp0?: number;
  dmg0?: number;
  armor0?: number;
}

export interface Tune {
  ab: string;
  dur?: number;
  n?: number;
  radius?: number;
  heal?: number;
  cd?: number;
  mana?: number;
  rich?: number;
  free?: boolean;
  foil?: number;
  add?: Effect[];
  swap?: Record<string, string>;
  note?: string;
}

export interface Fork {
  id: string;
  name: string;
  desc: string;
  at: 4 | 8;
  tune?: Tune[];
  stat?: Partial<Grow> & { speed?: number };
  drop?: Trait[];
}

export interface UnitDef {
  id: string;
  name: string;
  desc: string;
  side: SideId;
  kind: 'unit' | 'building' | 'node' | 'thing';
  hp: number;
  radius: number;
  size?: number;
  height: number;
  sight: number;
  speed?: number;
  armor?: number;
  fly?: boolean;
  attack?: AttackDef;
  cost?: Cost;
  time?: number;
  food?: number;
  feeds?: number;
  xp?: number;
  worker?: boolean;
  builds?: string[];
  trains?: string[];
  needs?: string[];
  drop?: boolean;
  hero?: boolean;
  mana?: number;
  abilities?: string[];
  pairWith?: string;
  traits?: Trait[];
  aura?: AuraDef;
  res?: Res;
  amount?: number;
  sells?: string[];
  hires?: string[];
  barks?: Barks;
  voice?: number;
  grow?: Grow;
  forks?: Fork[];
  duel?: boolean;
  meat?: number;
  takes?: Res[];
}

export interface BuffDef {
  name: string;
  good: boolean;
  speed?: number;
  atk?: number;
  dmg?: number;
  armor?: number;
  hps?: number;
  stun?: boolean;
  wakes?: boolean;
  disarm?: boolean;
  invis?: boolean;
  panic?: boolean;
  lost?: boolean;
  split?: boolean;
  scaled?: boolean;
  mute?: boolean;
  root?: boolean;
  ward?: boolean;
  bare?: boolean;
  dry?: boolean;
  then?: { buff: string; dur: number };
}

export type Effect =
  | { do: 'buff'; buff: string; dur: Num; on: 'self' | 'target' | 'area'; radius?: Num; side?: 'ally' | 'enemy' }
  | { do: 'damage'; n: Num; on: 'target' | 'area'; radius?: Num; pct?: boolean; foil?: number }
  | { do: 'heal'; n: Num; on: 'self' | 'target' | 'area'; radius?: Num }
  | { do: 'zone'; fx: string; radius: Num; dur: Num; heal: Num }
  | { do: 'reveal'; dur: Num }
  | { do: 'dash' }
  | { do: 'clone'; dur: Num; on: 'self' | 'target' | 'area'; n?: number }
  | { do: 'summon'; unit: string; n: Num; dur: Num }
  | { do: 'night'; dur: number }
  | { do: 'gaze' }
  | { do: 'hurt'; pct: number }
  | { do: 'thanks'; window: number }
  | { do: 'mana'; n: number }
  | { do: 'purge'; on: 'self' | 'target' | 'area'; radius?: Num; side: 'ally' | 'enemy' }
  | { do: 'burn'; n: Num; on: 'target' | 'area'; radius?: Num }
  | { do: 'dismiss'; on: 'target' | 'area'; radius?: Num }
  | { do: 'steal' }
  | { do: 'respec' }
  | { do: 'recall' };

export interface AbilityDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  price?: string;
  target: 'self' | 'point' | 'ally' | 'enemy' | 'passive';
  range?: number;
  radius?: number;
  cd: Num;
  mana: Num;
  ranks: number;
  level?: number;
  cost?: Cost;
  effects: Effect[];
  aura?: AuraDef;
  ai?: 'heal' | 'nuke' | 'area' | 'buff' | 'hurt' | 'fight' | 'flee';
}

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  cost: Cost;
  effects?: Effect[];
  dmg?: number;
  armor?: number;
  kok?: number;
  hp?: number;
  atk?: number;
  speed?: number;
  dry?: number;
}

export interface FactionDef {
  id: SideId;
  name: string;
  desc: string;
  color: number;
  hall: string;
  worker: string;
  feeder: string;
  altar: string;
  heroes: string[];
  report?: { period: number; base: number; step: number; max: number; pay: number };
  caravan?: { period: number; unit: string; kuk: number; les: number; eda: number };
  ai: { build: [string, number][]; army: [string, number][] };
}

export interface Buff {
  id: string;
  until: number;
  k: number;
  x: number;
  y: number;
}

export type Order =
  | { t: 'move'; x: number; y: number }
  | { t: 'amove'; x: number; y: number }
  | { t: 'attack'; id: number }
  | { t: 'gather'; id: number; cell?: number }
  | { t: 'hunt'; id: number }
  | { t: 'build'; def: string; x: number; y: number }
  | { t: 'work'; id: number }
  | { t: 'paper'; id: number }
  | { t: 'swap'; id: number }
  | { t: 'use'; id: number }
  | { t: 'follow'; id: number }
  | { t: 'cast'; ab: string; x: number; y: number; id: number }
  | { t: 'hold' };

export interface HeroSave {
  def: string;
  level: number;
  xp: number;
  points: number;
  ranks: Record<string, number>;
  items: string[];
  forks?: string[];
}

export interface Player {
  id: number;
  side: SideId;
  team: number;
  color: number;
  kuk: number;
  les: number;
  eda: number;
  myak: number;
  food: number;
  cap: number;
  fallen: HeroSave[];
  reveal: number;
  report?: { at: number; got: number; need: number; n: number; ok: number };
  caravanAt: number;
  stats: { koked: number; hired: number; trained: number; lost: number; built: number; beaten: number; got: number; army: number[] };
  manual: boolean;
}

export type CmdKind = 'fork' | 'smart' | 'move' | 'amove' | 'halt' | 'hold' | 'build' | 'train' | 'cancel' | 'scrap' | 'buy' | 'recruit' | 'item' | 'learn' | 'thank' | 'cast' | 'sit' | 'call' | 'feast' | 'yield';

export interface Cmd {
  t: CmdKind;
  o: number;
  ids?: number[];
  id?: number;
  def?: string;
  x?: number;
  y?: number;
  tid?: number;
  n?: number;
  q?: boolean;
}

export interface Logged extends Cmd {
  k: number;
}

export type Ev =
  | { t: 'hit'; id: number; x: number; y: number; n: number }
  | { t: 'shoot'; id: number; kind: string }
  | { t: 'strike'; id: number }
  | { t: 'taken'; def: string; owner: number; x: number; y: number; face: number }
  | { t: 'fall'; def: string; owner: number; x: number; y: number }
  | { t: 'kok'; id: number; x: number; y: number }
  | { t: 'calm'; id: number; x: number; y: number }
  | { t: 'wake'; id: number; x: number; y: number }
  | { t: 'hire'; id: number; owner: number; x: number; y: number }
  | { t: 'croak'; x: number; y: number; r: number }
  | { t: 'scared'; id: number; x: number; y: number }
  | { t: 'cast'; id: number; ab: string; x: number; y: number; r: number }
  | { t: 'zone'; fx: string; x: number; y: number; r: number; dur: number }
  | { t: 'place'; id: number; owner: number }
  | { t: 'built'; id: number; owner: number }
  | { t: 'trained'; id: number; owner: number }
  | { t: 'drop'; owner: number; res: Res; n: number; x: number; y: number }
  | { t: 'myak'; owner: number; n: number; x: number; y: number }
  | { t: 'level'; id: number; owner: number }
  | { t: 'alarm'; owner: number; x: number; y: number }
  | { t: 'msg'; owner: number; text: string; bad?: boolean }
  | { t: 'say'; who: string; text: string }
  | { t: 'goal' }
  | { t: 'look'; x: number; y: number }
  | { t: 'ping'; x: number; y: number }
  | { t: 'pick'; what: string; x: number; y: number }
  | { t: 'pet'; x: number; y: number }
  | { t: 'tube'; x: number; y: number }
  | { t: 'caravan'; owner: number; x: number; y: number }
  | { t: 'dawn'; day: boolean }
  | { t: 'chop'; x: number; y: number }
  | { t: 'felled'; x: number; y: number }
  | { t: 'spill'; x: number; y: number }
  | { t: 'choice'; id: string }
  | { t: 'music'; x: number; y: number; r: number; dur: number }
  | { t: 'over'; won: boolean; text: string };
