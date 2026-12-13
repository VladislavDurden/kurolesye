import { expect, it } from 'vitest';
import { UNITS } from '../src/data/units';
import { geometry, hasModel } from '../src/render/models';

it('у каждого юнита есть модель без битых вершин', () => {
  for (const id of Object.keys(UNITS)) {
    expect(hasModel(id), id).toBe(true);
    const a = geometry(id).attributes.position.array;
    expect(a.length, id).toBeGreaterThan(30);
    for (const v of a) if (!Number.isFinite(v)) throw new Error(id);
  }
});
