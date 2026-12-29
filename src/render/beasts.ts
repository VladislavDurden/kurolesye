import { PART } from './builder';
import type { Builder } from './builder';
import type { Make } from './models';

const { head, float } = PART;

const quad = (b: Builder, c: number, dx: number, dz: number, h: number, r: number, hoof = 0x2b2430): void => {
  for (const [sx, sz] of [[-1, 1], [1, -1], [1, 1], [-1, -1]]) {
    const part = sx * sz < 0 ? PART.legL : PART.legR;
    const piv: [number, number, number] = [dx * sx, h, dz * sz];
    b.cyl(r, r * 0.8, h, c, dx * sx, h / 2 + 0.02, dz * sz, { part, piv, seg: 6 });
    b.cyl(r * 0.95, r * 1.1, 0.07, hoof, dx * sx, 0.035, dz * sz, { part, piv, seg: 6 });
  }
};

export const beastModels: Record<string, Make> = {
  ovca(b) {
    quad(b, 0x4a3d3a, 0.15, 0.2, 0.3, 0.05);
    for (const [x, y, z, r] of [[0, 0.52, 0, 0.32], [-0.16, 0.6, 0.16, 0.2], [0.17, 0.6, 0.14, 0.2], [-0.16, 0.58, -0.18, 0.21], [0.16, 0.6, -0.16, 0.2], [0, 0.74, 0.02, 0.22], [0, 0.56, -0.34, 0.16], [0, 0.5, 0.26, 0.18]]) b.ball(r, 0xf0e9b8, x, y, z, { seg: 8 });
    for (const [x, y, z] of [[-0.24, 0.74, 0.06], [0.2, 0.8, -0.1], [0.04, 0.94, 0.04], [-0.1, 0.84, -0.2]]) b.ball(0.055, 0xd9d44a, x, y, z, { seg: 5, glow: true });
    b.ball(0.15, 0x5a4a46, 0, 0.72, 0.44, { part: head, s: [0.85, 1.05, 1.15] });
    for (const s of [-1, 1]) b.box(0.16, 0.05, 0.08, 0x5a4a46, s * 0.17, 0.78, 0.38, { part: head, rz: -s * 0.35 });
    b.eyes(0.07, 0.77, 0.54, 0.045);
    b.ball(0.14, 0xf0e9b8, 0, 0.86, 0.38, { part: head, seg: 7 });
  },
  zayac(b) {
    b.ball(0.2, 0xb9a894, 0, 0.3, -0.04, { s: [0.9, 1.1, 1.15], seg: 8 });
    b.ball(0.14, 0xe6dccb, 0, 0.3, 0.1, { s: [0.8, 1.1, 0.8] });
    b.ball(0.15, 0xc4b49f, 0, 0.6, 0.08, { part: head });
    for (const s of [-1, 1]) {
      b.box(0.08, 0.36, 0.045, 0xb9a894, s * 0.075, 0.86, 0.02, { part: head, rz: -s * 0.16, rx: -0.1 });
      b.box(0.045, 0.27, 0.03, 0xe8b4b0, s * 0.075, 0.86, 0.05, { part: head, rz: -s * 0.16, rx: -0.1 });
      const part = s < 0 ? PART.legL : PART.legR;
      b.box(0.13, 0.08, 0.26, 0xc2453f, s * 0.11, 0.05, 0.05, { part, piv: [s * 0.1, 0.24, 0] });
      b.box(0.14, 0.05, 0.08, 0xf2e6cf, s * 0.11, 0.1, -0.02, { part, piv: [s * 0.1, 0.24, 0] });
    }
    b.eyes(0.07, 0.64, 0.2, 0.045);
    b.ball(0.03, 0x8a4a4a, 0, 0.58, 0.23, { part: head, seg: 5 });
    b.box(0.05, 0.05, 0.02, 0xffffff, 0, 0.52, 0.22, { part: head });
    b.ball(0.08, 0xf4efe6, 0, 0.32, -0.26, { seg: 6 });
  },
  kaban(b) {
    quad(b, 0x7a5230, 0.24, 0.32, 0.3, 0.075);
    b.ball(0.44, 0xc48a4a, 0, 0.6, -0.04, { s: [0.86, 0.82, 1.35], seg: 10 });
    for (let i = 0; i < 4; i++) b.box(0.42, 0.05, 0.08, 0xe8bd7a, 0, 0.95 - Math.abs(i - 1.5) * 0.035, 0.28 - i * 0.2, { ry: 0.45, rx: (1.5 - i) * 0.12 });
    b.ball(0.28, 0xb87c40, 0, 0.62, 0.56, { part: head, s: [0.95, 0.9, 1.1] });
    b.cyl(0.12, 0.14, 0.16, 0xe0a678, 0, 0.56, 0.86, { part: head, rx: 1.57 });
    for (const s of [-1, 1]) {
      b.ball(0.026, 0x4a2a1c, s * 0.045, 0.57, 0.95, { part: head, seg: 4 });
      b.cone(0.045, 0.22, 0xf6efdc, s * 0.17, 0.58, 0.82, { part: head, seg: 5, rz: -s * 0.4, rx: 0.4 });
      b.cone(0.09, 0.2, 0x9a6634, s * 0.2, 0.88, 0.48, { part: head, seg: 4, rz: -s * 0.35 });
    }
    b.eyes(0.12, 0.72, 0.78, 0.05, { sad: -0.4, lid: 0x9a6634 });
    b.cyl(0.02, 0.02, 0.2, 0x9a6634, 0, 0.72, -0.66, { rx: -0.8, seg: 4 });
  },
  gus(b) {
    b.legs(0xf0913a, 0.08, 0.2, 0.03);
    for (const s of [-1, 1]) b.box(0.11, 0.03, 0.15, 0xf0913a, s * 0.08, 0.02, 0.05, { part: s < 0 ? PART.legL : PART.legR, piv: [s * 0.08, 0.2, 0] });
    b.ball(0.25, 0xf7f4ec, 0, 0.38, -0.02, { s: [0.8, 0.8, 1.2], seg: 9 });
    b.cone(0.13, 0.24, 0xf7f4ec, 0, 0.46, -0.34, { rx: -1.2, seg: 5 });
    for (const s of [-1, 1]) b.ball(0.18, 0xe4dfd2, s * 0.17, 0.42, -0.05, { s: [0.3, 0.7, 1.15] });
    b.cyl(0.06, 0.085, 0.44, 0xf7f4ec, 0, 0.66, 0.2, { part: head, rx: 0.12, seg: 7 });
    b.ball(0.105, 0xf7f4ec, 0, 0.9, 0.24, { part: head });
    b.cone(0.055, 0.17, 0xf0913a, 0, 0.88, 0.38, { part: head, rx: 1.57, seg: 5 });
    b.eyes(0.055, 0.93, 0.31, 0.03, { sad: -0.5, lid: 0xd8d2c2 });
    b.cyl(0.09, 0.1, 0.05, 0x2f4a86, 0, 0.55, 0.18, { part: head, rx: 0.12 });
    b.box(0.09, 0.12, 0.02, 0xf0c14a, 0, 0.45, 0.27, { part: head });
  },
  koza(b) {
    quad(b, 0xd8d0c4, 0.13, 0.22, 0.4, 0.045);
    b.ball(0.26, 0xe9e3d8, 0, 0.58, -0.02, { s: [0.8, 0.85, 1.35], seg: 8 });
    b.box(0.3, 0.1, 0.4, 0x9a8f86, 0, 0.76, -0.04, { rx: 0.05 });
    b.cyl(0.08, 0.12, 0.3, 0xe9e3d8, 0, 0.78, 0.28, { rx: 0.5, seg: 7 });
    b.ball(0.13, 0xf2ede4, 0, 0.96, 0.4, { part: head, s: [0.85, 0.95, 1.35] });
    for (const s of [-1, 1]) {
      b.cone(0.045, 0.3, 0x6a5a4a, s * 0.07, 1.14, 0.3, { part: head, rx: -0.7, rz: -s * 0.25, seg: 5 });
      b.box(0.15, 0.04, 0.07, 0xd8d0c4, s * 0.15, 0.98, 0.33, { part: head, rz: -s * 0.4 });
      b.ball(0.055, 0xf0c14a, s * 0.1, 1, 0.47, { part: head, seg: 6 });
      b.box(0.075, 0.018, 0.02, 0x15121c, s * 0.125, 1, 0.51, { part: head, ry: s * 0.6 });
    }
    b.cone(0.045, 0.16, 0xd8d0c4, 0, 0.82, 0.5, { part: head, rx: 3.14, seg: 5 });
  },
  varan(b) {
    quad(b, 0x7d7a4a, 0.22, 0.26, 0.17, 0.05);
    b.ball(0.26, 0x94904e, 0, 0.25, 0, { s: [0.85, 0.6, 1.6], seg: 9 });
    for (let i = 0; i < 5; i++) b.cone(0.05, 0.1, 0x6a6238, 0, 0.42 - Math.abs(i - 2) * 0.025, 0.28 - i * 0.14, { seg: 4 });
    b.cone(0.13, 0.75, 0x86823f, 0, 0.2, -0.72, { rx: -1.57, seg: 6 });
    b.ball(0.16, 0xa09a56, 0, 0.32, 0.5, { part: head, s: [0.85, 0.7, 1.3] });
    b.eyes(0.1, 0.4, 0.52, 0.045, { c: 0xffd23f });
    b.box(0.03, 0.012, 0.2, 0xd8486a, 0, 0.27, 0.76, { part: head });
    b.box(0.26, 0.2, 0.1, 0xb0563a, 0.02, 0.17, 0.6, { part: head });
    b.box(0.05, 0.1, 0.05, 0xe6d8b0, 0.08, 0.3, 0.6, { part: head });
  },
  uzelok(b) {
    b.ball(0.24, 0xc9483f, 0, 0.2, 0, { s: [1, 0.82, 1], seg: 9 });
    for (const [x, y, z] of [[0.14, 0.26, 0.14], [-0.15, 0.2, 0.14], [0, 0.14, 0.22], [0.2, 0.2, -0.06], [-0.18, 0.26, -0.1]]) b.ball(0.035, 0xfaf3e2, x, y, z, { seg: 5 });
    for (const s of [-1, 1]) b.cone(0.09, 0.24, 0xd9584c, s * 0.13, 0.46, 0, { rz: -s * 0.9, seg: 5, part: float });
    b.ball(0.07, 0xb83a34, 0, 0.4, 0, { seg: 6 });
  },
  stump(b) {
    b.cyl(0.17, 0.23, 0.2, 0x6b4a30, 0, 0.1, 0, { seg: 8 });
    b.cyl(0.15, 0.15, 0.03, 0xd9b27c, 0, 0.21, 0, { seg: 8 });
    b.cyl(0.08, 0.08, 0.035, 0xb98a55, 0, 0.215, 0, { seg: 8 });
  },
};
