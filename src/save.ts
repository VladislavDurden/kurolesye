import type { Flags } from './sim/mission';

export interface Save {
  v: 1;
  unlocked: number;
  back: number;
  letters: string[];
  draft: number;
  cakes: string[];
  last: string[];
  son: boolean;
  flags: Flags;
  spoons: string[];
  endings: string[];
  club: boolean;
  seen: string[];
  rec: Record<string, [time: number, diff: number]>;
  diff: number;
  fx: number;
  music: number;
  edge: boolean;
  res: number;
  keys: Record<string, string>;
}

const KEY = 'kurolesye.v1';
const fresh = (): Save => ({ v: 1, unlocked: 1, back: 1, letters: [], draft: 1, cakes: [], last: [], son: false, flags: {}, spoons: [], endings: [], club: false, seen: [], rec: {}, diff: 1, fx: 0.7, music: 0.45, edge: true, res: 2, keys: {} });

export const loadSave = (): Save => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (s && s.v === 1) return { ...fresh(), ...s };
  } catch {
    return fresh();
  }
  return fresh();
};

export const store = (s: Save): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    return;
  }
};

export const past = (s: Save, n: number): boolean => s.unlocked > n || (n === 10 && s.endings.length > 0);

export const wipe = (s: Save): Save => ({ ...fresh(), fx: s.fx, music: s.music, edge: s.edge, res: s.res, diff: s.diff, keys: s.keys });

export const record = (s: Save, id: string, t: number, d: number): { best: number; prev: number | null } => {
  const was = s.rec[id];
  s.rec = { ...s.rec, [id]: [was ? Math.min(was[0], t) : t, Math.max(was?.[1] ?? 0, d)] };
  return { best: s.rec[id][0], prev: was ? was[0] : null };
};
