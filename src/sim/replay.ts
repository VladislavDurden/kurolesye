import type { Logged } from './types';
import type { World } from './world';

export const replay = (w: World, log: readonly Logged[], until: number): void => {
  let i = 0;
  while (w.tick < until && !w.over) {
    while (i < log.length && log[i].k <= w.tick) w.exec(log[i++]);
    w.step();
  }
};
