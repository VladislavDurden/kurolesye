import { Ai } from '../../sim/ai';
import { T } from '../../sim/grid';
import type { MissionDef } from '../../sim/mission';
import { Painter } from '../../sim/painter';
import { CALM, FOE, HUMAN, WILD } from '../../sim/types';
import type { SideId } from '../../sim/types';
import { World } from '../../sim/world';
import { FACTIONS } from '../factions';
import { past } from '../../save';
import type { Save } from '../../save';
import { m1, m2, m3, m4 } from './a';
import { BACK } from './back';
import { m5, m6, m7, m8 } from './b';
import { bonus, m10, m9 } from './c';
import { p13, p14, son } from './draft/four';
import { p1, p2, p3, p4 } from './draft/one';
import { p10, p11, p12, p9 } from './draft/three';
import { p5, p6, p7, p8 } from './draft/two';

export const MISSIONS: readonly MissionDef[] = [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10];
export const BONUS = bonus;
export const DRAFT: readonly MissionDef[] = [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14];
export const SON = son;
export const CAKES = 8;
export { BACK, LETTERS } from './back';

export const page = (d: MissionDef): number => (d.front ? d.n - 20 : d.draft ? d.n - 40 : d.n);
export const book = (d: MissionDef): 1 | 2 | 3 => (d.front ? 2 : d.draft ? 3 : 1);
const ALL = import.meta.env?.DEV && typeof location !== 'undefined' && location.search === '?all';
export const isOpen = (s: Save, d: MissionDef): boolean => ALL || (d.id === 'son' ? s.cakes.length >= CAKES : d.draft ? page(d) <= s.draft : d.front ? page(d) <= s.back && past(s, d.front) : d.n <= s.unlocked);
export const after = (d: MissionDef): MissionDef | undefined => (d.front ? BACK : d.draft ? DRAFT : MISSIONS).find((m) => m.n === d.n + 1);

export const skirmish = (a: SideId, b: SideId, diff: number, seed = 5, bots = false, net = false): { w: World; start: { x: number; y: number } } => {
  const p = new Painter(84, 84, T.grass, seed * 31 + 7);
  p.border(3, T.tree).scatter(T.tree, 52, 1, 2.7, [[14, 14, 13], [26, 46, 5], [42, 42, 6]]).scatter(T.rock, 12, 0.8, 1.6, [[14, 14, 13], [42, 42, 6]]);
  p.disc(14, 14, 11, T.grass).road([[14, 14], [28, 28], [42, 42]], 1.5, T.path, [T.grass, T.tree, T.rock]).disc(54, 24, 3, T.water, 0.6).disc(20, 40, 4.5, T.grass).disc(50, 8, 4, T.grass).mirror();
  const w = new World({ w: 84, h: 84, terrain: p.t, seed, sides: [a, b], fog: !bots });
  w.diff = net ? 1 : diff;
  w.rules.cycle = true;
  w.rules.ono = true;
  w.rules.skirmish = true;
  const base = (side: SideId, owner: number, f: (x: number, y: number) => [number, number]) => {
    const at = (id: string, o: number, x: number, y: number) => w.spawn(id, o, ...f(x, y));
    const fd = FACTIONS[side];
    at(fd.hall, owner, 14, 14);
    at('yablonya', CALM, 7, 12);
    at('yablonya', CALM, 12, 7);
    at('polyana', CALM, 7, 18);
    at('yablonya', CALM, 20, 41);
    at('polyana', CALM, 50, 8);
    for (let i = 0; i < 5; i++) {
      const e = at(fd.worker, owner, 11 + i, 17.5);
      w.autoGather(e);
      if (i === 4 && fd.report) w.sit(e);
    }
    at('bobyl', WILD, 22, 43);
    at('bobylb', WILD, 23, 42);
    at('bobyl', WILD, 48, 10);
    at('bobyl', WILD, 49, 11);
    at('bobylb', WILD, 34, 30);
    at('bobyl', WILD, 33, 31);
  };
  base(a, HUMAN, (x, y) => [x, y]);
  base(b, FOE, (x, y) => [84 - x, 84 - y]);
  w.spawn('lavka', CALM, 42.5, 42.5);
  w.spawn('korchma', CALM, 34.5, 52.5);
  w.spawn('korchma', CALM, 49.5, 31.5);
  w.spawn('koksha', CALM, 50, 34);
  w.spawn('frog', CALM, 54, 27.5);
  w.spawn('frog', CALM, 30, 56.5);
  if (net) w.players[FOE].manual = true;
  else w.ais.push(new Ai(w, FOE, { level: diff }));
  if (bots) w.ais.push(new Ai(w, HUMAN, { level: 1 }));
  return { w, start: { x: 16, y: 16 } };
};
