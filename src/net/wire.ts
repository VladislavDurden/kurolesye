import { PLAYABLE } from '../data/factions';
import type { Cmd, CmdKind, Logged, SideId } from '../sim/types';

export type NetCmd = Omit<Cmd, 'o'>;

export type Turns = [number, NetCmd[]][];

export interface Resume {
  g: number;
  seed: number;
  delay: number;
  sides: [SideId, SideId];
  seat: number;
  tick: number;
  log: Logged[];
  got: [Turns, Turns];
  sent: number;
  pauses: [number, number];
}

export type Wire =
  | { k: 'hi'; v: string }
  | { k: 'pick'; side: SideId }
  | { k: 'ready'; on: boolean }
  | { k: 'chat'; s: string }
  | { k: 'ping'; t: number }
  | { k: 'pong'; t: number }
  | { k: 'start'; g: number; seed: number; delay: number; sides: [SideId, SideId] }
  | { k: 'turn'; g: number; n: number; c: NetCmd[] }
  | { k: 'turns'; g: number; a: number; n: number; c: NetCmd[][] }
  | { k: 'hash'; g: number; t: number; h: number }
  | { k: 'pause'; g: number; on: boolean }
  | { k: 'where'; g: number; t: number }
  | ({ k: 'resume' } & Resume)
  | { k: 'part'; i: number; n: number; s: string }
  | { k: 'bye' };

export interface Link {
  send(m: Wire): void;
  fast?(m: Wire): void;
  route?(): Promise<string | null>;
  onMessage: (m: Wire) => void;
  onClose: () => void;
  close(): void;
}

const KINDS = new Set<CmdKind>(['fork', 'smart', 'move', 'amove', 'halt', 'hold', 'build', 'train', 'cancel', 'scrap', 'buy', 'recruit', 'item', 'learn', 'thank', 'cast', 'sit', 'call', 'feast', 'yield']);

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export const clean = (v: unknown): NetCmd | null => {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (!KINDS.has(o.t as CmdKind)) return null;
  const c: NetCmd = { t: o.t as CmdKind };
  if (Array.isArray(o.ids)) c.ids = o.ids.filter(num).slice(0, 300);
  if (num(o.id)) c.id = o.id;
  if (typeof o.def === 'string' && o.def.length < 40) c.def = o.def;
  if (num(o.x)) c.x = o.x;
  if (num(o.y)) c.y = o.y;
  if (num(o.tid)) c.tid = o.tid;
  if (num(o.n)) c.n = o.n;
  if (o.q === true) c.q = true;
  return c;
};

export const isSide = (v: unknown): v is SideId => PLAYABLE.includes(v as SideId);

export const cleanLog = (v: unknown): Logged[] => {
  if (!Array.isArray(v)) return [];
  const out: Logged[] = [];
  for (const x of v) {
    const c = clean(x);
    const o = (x as Logged).o;
    const k = (x as Logged).k;
    if (c && (o === 0 || o === 1) && Number.isInteger(k) && k >= 0) out.push({ ...c, o, k });
  }
  return out;
};

export const cleanTurns = (v: unknown): Turns => {
  if (!Array.isArray(v)) return [];
  const out: Turns = [];
  for (const x of v) if (Array.isArray(x) && Number.isInteger(x[0]) && Array.isArray(x[1])) out.push([x[0], x[1].map(clean).filter((c): c is NetCmd => !!c)]);
  return out;
};
