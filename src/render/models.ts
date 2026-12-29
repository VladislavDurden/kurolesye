import { ConeGeometry, TorusGeometry } from 'three';
import * as THREE from 'three';
import { Builder, PART } from './builder';
import { beastModels } from './beasts';
import { draftModels } from './models3';

const { head, armL, armR, spin, float, sway, wing } = PART;
export type Make = (b: Builder) => void;

export interface Man {
  skin: number;
  coat: number;
  pants?: number;
  w?: number;
  h?: number;
  smile?: boolean;
  sad?: number;
  hair?: number;
}

const man = (b: Builder, o: Man): number => {
  const w = o.w ?? 1;
  const h = o.h ?? 1;
  const hip = 0.36 * h;
  const top = hip + 0.52 * h;
  b.legs(o.pants ?? 0x2b2430, 0.12 * w, hip, 0.075);
  b.cyl(0.22 * w, 0.29 * w, 0.52 * h, o.coat, 0, hip + 0.26 * h, 0);
  b.cyl(0.27 * w, 0.275 * w, 0.09, 0xffffff, 0, hip + 0.2 * h, 0, { team: true });
  const y = top + 0.17;
  b.ball(0.2, o.skin, 0, y, 0, { part: head });
  b.eyes(0.08, y + 0.04, 0.16, 0.05, { sad: o.sad });
  if (o.smile) b.box(0.22, 0.085, 0.05, 0xffffff, 0, y - 0.09, 0.17, { part: head });
  else b.box(0.1, 0.025, 0.04, 0x40202a, 0, y - 0.09, 0.18, { part: head });
  b.arms(o.coat, 0.29 * w, top - 0.05, 0.42 * h, 0.065, o.skin);
  b.cyl(0.09, 0.11, 0.12, o.skin, 0, top + 0.02, 0);
  b.cyl(0.15 * w, 0.23 * w, 0.08, o.coat, 0, top - 0.02, 0);
  b.box(0.1, 0.075, 0.03, 0xf0c14a, 0, hip + 0.2 * h, 0.275 * w);
  b.ball(0.038, o.skin, 0, y - 0.025, 0.205, { part: head, s: [1, 0.95, 1.1] });
  for (const s of [-1, 1]) b.ball(0.05, o.skin, s * 0.2, y, 0, { part: head, s: [0.5, 1, 0.8] });
  for (let i = 0; i < 2; i++) b.ball(0.02, 0xf0c14a, 0, hip + (0.32 + i * 0.11) * h, (0.262 - i * 0.012) * w);
  if (o.hair !== undefined) b.dome(0.215, o.hair, 0, y + 0.02, -0.03, { part: head });
  return y;
};

const spots = (b: Builder, y: number, r: number, c: number, part?: number): void => {
  const list: [number, number][] = [[0.4, 0.5], [2.1, 0.75], [3.6, 0.45], [5.1, 0.8], [0, 0.05], [1.2, 0.95], [4.3, 1]];
  for (const [a, k] of list) b.ball(r * 0.17, c, Math.sin(a) * r * k * 0.82, y + r * 0.62 * Math.sqrt(1 - k * k * 0.75), Math.cos(a) * r * k * 0.82, { s: [1, 0.5, 1], part, seg: 5 });
};

const egg = (b: Builder, k: number, shell: number, o: { moss?: boolean; soft?: boolean } = {}): void => {
  b.legs(0xb08a5a, 0.16 * k, 0.22 * k, 0.06 * k);
  b.ball(0.42 * k, shell, 0, 0.62 * k, 0, { s: [0.92, 1.22, 0.92], seg: 8 });
  b.cyl(0.405 * k, 0.41 * k, 0.1 * k, 0x6e5a44, 0, 0.34 * k, 0);
  b.eyes(0.14 * k, 0.74 * k, 0.31 * k, 0.095 * k, { sad: o.soft ? 0.4 : -0.45, lid: o.soft ? 0xd9c8a4 : 0x5a4632, part: 0 });
  b.box(0.2 * k, 0.05 * k, 0.06 * k, 0x3a2418, 0, 0.5 * k, 0.37 * k);
  b.box(0.04 * k, 0.2 * k, 0.04 * k, 0x5a4632, 0.2 * k, 0.95 * k, 0.2 * k, { rz: 0.5, rx: -0.5 });
  b.box(0.04 * k, 0.16 * k, 0.04 * k, 0x5a4632, 0.1 * k, 1 * k, 0.2 * k, { rz: -0.6, rx: -0.6 });
  if (o.moss) {
    b.dome(0.36 * k, 0x5d7a35, 0, 0.82 * k, -0.02, { s: [1, 0.95, 1] });
    for (let i = 0; i < 7; i++) b.cone(0.05 * k, 0.4 * k, 0x8a9a45, Math.sin(i * 0.9) * 0.26 * k, 1.2 * k, Math.cos(i * 0.9) * 0.26 * k, { seg: 4 });
  }
};

const green = (b: Builder, c: number): void => {
  b.legs(0x3c8a3a, 0.14, 0.24, 0.07);
  b.ball(0.38, c, 0, 0.56, 0, { seg: 9 });
  b.arms(0x3c8a3a, 0.38, 0.62, 0.3, 0.055);
  b.eyes(0.11, 0.66, 0.31, 0.085, { part: 0 });
  b.box(0.16, 0.04, 0.05, 0x1d4a20, 0, 0.47, 0.36);
  b.cyl(0.385, 0.385, 0.07, 0xffffff, 0, 0.4, 0, { team: true, seg: 9 });
};

const pedal = (b: Builder, plate: number, trim: number): void => {
  b.legs(0x3a3540, 0.14, 0.26, 0.075);
  b.box(0.56, 0.16, 0.44, 0x4a4452, 0, 0.36, 0);
  b.box(0.5, 0.82, 0.13, plate, 0, 0.82, -0.05, { rx: -0.22 });
  for (let i = 0; i < 3; i++) b.box(0.4, 0.045, 0.05, trim, 0, 0.98 + i * 0.1, -0.02 - i * 0.02, { rx: -0.22 });
  b.eyes(0.12, 0.8, 0.07, 0.085, { part: 0 });
  b.arms(0x4a4452, 0.31, 0.78, 0.36, 0.055);
  b.box(0.52, 0.09, 0.15, 0xffffff, 0, 0.5, 0, { team: true });
};

const M: Record<string, Make> = {
  akaky(b) {
    b.legs(0xe6d9bd, 0.14, 0.28, 0.085);
    b.cyl(0.21, 0.29, 0.56, 0xefe4ca, 0, 0.54, 0);
    b.cyl(0.24, 0.24, 0.3, 0xefe4ca, 0, 0.86, 0.02);
    b.dome(0.56, 0xa92c44, 0, 1, -0.14, { s: [1, 0.72, 1], rx: -0.38 });
    b.cyl(0.54, 0.26, 0.08, 0xd9c7a6, 0, 0.98, -0.14, { rx: -0.38 });
    for (const [x, y, z, r] of [[0, 1.24, 0.2, 0.1], [-0.3, 1.2, 0.06, 0.08], [0.3, 1.22, 0.04, 0.09], [0.12, 1.4, -0.12, 0.09], [-0.2, 1.36, -0.2, 0.08], [0.36, 1.06, -0.3, 0.08], [-0.4, 1, -0.28, 0.09], [0, 1.3, -0.4, 0.09]]) b.ball(r, 0xf6ead2, x, y, z, { seg: 5 });
    b.eyes(0.13, 0.82, 0.24, 0.115, { sad: 0.5, lid: 0xd3c3a2, part: 0 });
    b.ball(0.035, 0x8fd0ff, -0.15, 0.66, 0.3, { seg: 4, glow: true });
    b.box(0.13, 0.03, 0.04, 0x6a3a3a, 0, 0.6, 0.27);
    b.arms(0xe6d9bd, 0.28, 0.6, 0.34, 0.055);
    b.cyl(0.27, 0.29, 0.1, 0xffffff, 0, 0.36, 0, { team: true });
    b.box(0.07, 0.24, 0.05, 0xffffff, 0.12, 0.26, 0.27, { team: true });
    b.ball(0.13, 0xd9e06a, -0.32, 0.4, 0.02, { seg: 6 });
  },
  gribnik(b) {
    b.legs(0xcbb48c, 0.12, 0.22, 0.075);
    b.cyl(0.18, 0.24, 0.42, 0xdcc9a2, 0, 0.42, 0);
    b.dome(0.38, 0x8a5a34, 0, 0.68, -0.08, { s: [1, 0.65, 1], rx: -0.3 });
    b.eyes(0.1, 0.57, 0.19, 0.085, { part: 0 });
    b.arms(0xcbb48c, 0.23, 0.5, 0.3, 0.05);
    b.cyl(0.24, 0.17, 0.3, 0xb98f52, 0, 0.42, -0.3);
    b.cyl(0.235, 0.24, 0.07, 0xffffff, 0, 0.28, 0, { team: true });
    b.ball(0.09, 0xc23b3b, 0.07, 0.6, -0.3, { seg: 5 });
  },
  patsanoid: (b) => green(b, 0x5fbf4a),
  vtoroy(b) {
    green(b, 0x7fc46a);
    b.box(0.07, 0.04, 0.03, 0xbfe6ff, -0.11, 0.55, 0.35);
    b.box(0.3, 0.1, 0.06, 0xf2e6cf, 0.1, 0.86, 0.12, { rz: -0.5 });
  },
  svetlyak(b) {
    b.ball(0.2, 0xffe27a, 0, 0.5, -0.1, { part: float, glow: true });
    b.ball(0.15, 0x4a3a52, 0, 0.56, 0.16, { part: float, seg: 6 });
    b.eyes(0.07, 0.6, 0.26, 0.05, { part: float });
    for (const s of [-1, 1]) b.box(0.34, 0.02, 0.2, 0xcfeaff, s * 0.24, 0.66, 0, { part: wing, piv: [s * 0.06, 0.64, 0] });
    b.cyl(0.16, 0.16, 0.06, 0xffffff, 0, 0.5, 0.04, { team: true, rx: 1.57, part: float });
  },
  gromik(b) {
    for (const [x, y, z, r] of [[0, 0.7, 0, 0.4], [-0.32, 0.6, 0, 0.26], [0.32, 0.62, 0.02, 0.28], [0.08, 0.98, -0.05, 0.26]]) b.ball(r, 0x5a6484, x, y, z, { part: float });
    b.eyes(0.13, 0.76, 0.34, 0.09, { sad: -0.5, lid: 0x39415c, part: float });
    b.cone(0.09, 0.4, 0xffe27a, -0.1, 0.24, 0.1, { rx: 3.14, part: float, glow: true, seg: 4 });
    b.cone(0.07, 0.3, 0xffe27a, 0.18, 0.28, 0, { rx: 3.14, part: float, glow: true, seg: 4 });
    b.cyl(0.3, 0.36, 0.08, 0xffffff, 0, 0.48, 0, { team: true, part: float });
  },
  polenych(b) {
    b.legs(0x5c4028, 0.18, 0.32, 0.11);
    b.cyl(0.32, 0.36, 1.1, 0x7a5636, 0, 0.86, 0, { seg: 8 });
    b.cyl(0.3, 0.3, 0.05, 0xd9b27c, 0, 1.42, 0, { seg: 8 });
    b.cyl(0.14, 0.14, 0.06, 0xa87a48, 0, 1.43, 0);
    b.eyes(0.13, 1.1, 0.3, 0.085, { part: 0 });
    b.box(0.22, 0.04, 0.05, 0x3a2414, 0, 0.9, 0.34);
    b.arms(0x5c4028, 0.4, 1.05, 0.6, 0.08);
    b.cone(0.08, 0.4, 0x5c4028, -0.3, 1.3, 0, { rz: 0.8, seg: 4 });
    b.cyl(0.35, 0.36, 0.12, 0xffffff, 0, 0.55, 0, { team: true, seg: 8 });
  },
  kolenych(b) {
    b.legs(0x6d4a30, 0.18, 0.3, 0.11);
    b.cyl(0.36, 0.3, 0.6, 0x8a6240, 0, 0.6, -0.08, { seg: 8, rx: 0.35 });
    b.ball(0.36, 0x9a7048, 0, 0.9, 0.12, { seg: 8 });
    b.cyl(0.26, 0.34, 0.5, 0x8a6240, 0, 1.2, -0.06, { seg: 8, rx: -0.3 });
    b.eyes(0.13, 0.96, 0.4, 0.085, { part: 0 });
    b.arms(0x6d4a30, 0.38, 0.86, 0.5, 0.08);
    b.cyl(0.35, 0.34, 0.1, 0xffffff, 0, 0.52, -0.05, { team: true, seg: 8 });
  },
  pedal: (b) => pedal(b, 0xd8a23a, 0x8a5f1c),
  medal(b) {
    b.legs(0x2a2230, 0.14, 0.26, 0.075);
    b.cyl(0.44, 0.44, 0.14, 0x6f5a8a, 0, 0.78, 0, { rx: 1.57, seg: 12 });
    b.cyl(0.34, 0.34, 0.16, 0x9a82b8, 0, 0.78, 0, { rx: 1.57, seg: 12 });
    b.eyes(0.12, 0.86, 0.1, 0.085, { sad: -0.4, lid: 0x3a2c50, part: 0, c: 0xffe9a8 });
    b.box(0.2, 0.05, 0.05, 0xffffff, 0.03, 0.64, 0.1, { rz: 0.25 });
    b.box(0.2, 0.36, 0.07, 0xffffff, -0.1, 1.3, 0, { team: true, rz: 0.3 });
    b.box(0.2, 0.36, 0.07, 0xffffff, 0.1, 1.3, 0, { team: true, rz: -0.3 });
    b.arms(0x2a2230, 0.46, 0.82, 0.36, 0.055);
    b.gem(0.17, 0x7a2bd9, 0.5, 0.44, 0.16, { part: armR, piv: [0.46, 0.82, 0], glow: true, s: [0.7, 1.3, 0.7] });
  },
  arepych(b) {
    const y = man(b, { skin: 0xe0b48f, coat: 0x6b6a5c, h: 1.1 });
    b.cyl(0.21, 0.36, 0.4, 0x6b6a5c, 0, 0.36, 0);
    b.cyl(0.24, 0.22, 0.22, 0x2b2622, 0, y + 0.24, 0, { part: head });
    b.box(0.26, 0.06, 0.08, 0x4a3020, 0, y - 0.07, 0.2, { part: head });
    b.box(0.05, 0.36, 0.12, 0xd9b27c, 0.34, 0.42, 0.22, { part: armR, piv: [0.29, 0.87, 0] });
    for (let i = 0; i < 4; i++) b.box(0.04, 0.03, 0.12, 0xd9b27c, 0.34, 0.3 + i * 0.09, 0.33, { part: armR, piv: [0.29, 0.87, 0] });
  },
  list(b) {
    b.legs(0x5a4a2a, 0.1, 0.3, 0.06);
    b.ball(0.46, 0x86a83c, 0, 0.82, 0, { s: [0.85, 1.15, 0.28], seg: 8 });
    b.cone(0.16, 0.4, 0x86a83c, 0, 1.44, 0, { seg: 5 });
    b.box(0.03, 0.9, 0.04, 0x5f7a26, 0, 0.82, 0.12);
    b.eyes(0.14, 0.95, 0.12, 0.08, { part: 0 });
    b.box(0.2, 0.2, 0.05, 0xffffff, 0, 0.56, 0.12);
    b.box(0.14, 0.05, 0.06, 0xc23b3b, 0, 0.56, 0.13);
    b.arms(0x5f7a26, 0.38, 0.84, 0.36, 0.05);
    b.cyl(0.14, 0.1, 0.14, 0xb5803f, 0.4, 0.46, 0.1, { part: armR, piv: [0.38, 0.84, 0] });
    b.cyl(0.2, 0.22, 0.08, 0xffffff, 0, 0.36, 0, { team: true });
  },
  skripach(b) {
    const y = man(b, { skin: 0x8fae7a, coat: 0x3d4a3a, h: 1.15, w: 0.85, sad: 0.3 });
    for (let i = 0; i < 5; i++) b.cone(0.05, 0.3, 0x56703a, Math.sin(i * 1.3) * 0.12, y + 0.22, Math.cos(i * 1.3) * 0.12, { part: head, seg: 4, rz: Math.sin(i * 1.3) });
    b.ball(0.16, 0xa5602c, -0.22, 0.78, 0.24, { s: [0.8, 1.3, 0.5], part: armL, piv: [-0.25, 0.9, 0] });
    b.box(0.03, 0.03, 0.6, 0xe8dcc0, 0.2, 0.74, 0.3, { part: armR, piv: [0.25, 0.9, 0] });
  },
  sator(b) {
    const y = man(b, { skin: 0xe0b48f, coat: 0x4f5a46, h: 1.15 });
    b.cyl(0.21, 0.38, 0.42, 0x4f5a46, 0, 0.36, 0);
    for (const x of [-0.27, 0.27]) b.box(0.16, 0.05, 0.14, 0xd9a441, x, y - 0.17, 0, { glow: true });
    for (let i = 0; i < 3; i++) b.ball(0.025, 0xd9a441, 0, 0.66 + i * 0.12, 0.25, { seg: 4 });
    b.cyl(0.24, 0.22, 0.22, 0x2b2622, 0, y + 0.24, 0, { part: head });
    b.box(0.5, 0.05, 0.18, 0x2b2622, 0, y + 0.14, 0, { part: head });
    b.box(0.26, 0.06, 0.08, 0x4a3020, 0, y - 0.07, 0.2, { part: head });
    b.box(0.06, 0.46, 0.14, 0xd9b27c, 0.36, 0.4, 0.24, { part: armR, piv: [0.29, 0.92, 0] });
    for (let i = 0; i < 5; i++) b.box(0.04, 0.03, 0.14, 0xd9b27c, 0.36, 0.24 + i * 0.09, 0.36, { part: armR, piv: [0.29, 0.92, 0] });
  },
  yashka(b) {
    b.legs(0x16121f, 0.13, 0.42, 0.07);
    b.cone(0.38, 0.95, 0x1f1a2c, 0, 0.88, 0, { seg: 7 });
    b.cyl(0.3, 0.32, 0.08, 0xffffff, 0, 0.56, 0, { team: true, seg: 7 });
    b.box(0.26, 0.3, 0.26, 0x16121f, -0.12, 1.5, 0, { rz: 0.2, part: head });
    b.box(0.26, 0.3, 0.26, 0x2c2540, 0.14, 1.53, 0.01, { rz: -0.25, part: head });
    b.box(0.06, 0.06, 0.03, 0xffffff, -0.12, 1.53, 0.14, { part: head, glow: true });
    b.box(0.09, 0.03, 0.03, 0xffffff, 0.14, 1.56, 0.15, { part: head, glow: true, rz: 0.8 });
    b.box(0.09, 0.03, 0.03, 0xffffff, 0.14, 1.56, 0.15, { part: head, glow: true, rz: -0.8 });
    b.arms(0x16121f, 0.36, 1.12, 0.62, 0.06);
    b.box(0.22, 0.28, 0.02, 0xe8dcc0, -0.4, 0.66, 0.16, { part: armL, piv: [-0.36, 1.12, 0] });
    for (let i = 0; i < 3; i++) b.box(0.16, 0.2, 0.02, 0xe8dcc0, Math.sin(i * 2.1) * 0.6, 0.9 + i * 0.2, Math.cos(i * 2.1) * 0.6, { part: spin, piv: [0, 0, 0], rz: i });
  },
  skrip(b) {
    const y = man(b, { skin: 0x8fae7a, coat: 0x3d4a3a, h: 1.2, w: 0.9, sad: 0.3 });
    for (let i = 0; i < 5; i++) b.cone(0.05, 0.32, 0x56703a, Math.sin(i * 1.3) * 0.12, y + 0.22, Math.cos(i * 1.3) * 0.12, { part: head, seg: 4, rz: Math.sin(i * 1.3) });
    b.cyl(0.3, 0.32, 0.05, 0x56703a, 0, y + 0.12, 0, { part: head, seg: 8 });
    b.ball(0.18, 0xa5602c, -0.24, 0.8, 0.26, { s: [0.8, 1.3, 0.5], part: armL, piv: [-0.27, 0.92, 0] });
    b.box(0.03, 0.03, 0.7, 0xe8dcc0, 0.22, 0.76, 0.32, { part: armR, piv: [0.27, 0.92, 0], glow: true });
  },
  gosha(b) {
    b.ball(0.4, 0x3f7f8f, 0, 0.3, 0, { s: [0.9, 0.8, 1.4], seg: 8 });
    b.cone(0.24, 0.5, 0x2f6474, 0, 0.35, -0.65, { rx: -1.57, seg: 4, s: [1.4, 1, 0.4] });
    b.ball(0.26, 0x56a0ae, 0, 0.6, 0.35, {});
    b.eyes(0.12, 0.7, 0.5, 0.08, { part: 0 });
    b.cyl(0.03, 0.03, 0.5, 0xffd23f, 0.2, 0.95, 0.3, { seg: 4 });
    b.box(0.34, 0.14, 0.06, 0xd9a441, 0, 0.7, 0.52);
  },
  krivin(b) {
    const y = man(b, { skin: 0xd99a6c, coat: 0x7a2440, h: 1.15, smile: true });
    b.cyl(0.32, 0.32, 0.07, 0xf2ead6, 0, y - 0.2, 0, { seg: 10 });
    b.cyl(0.14, 0.17, 0.36, 0x2b1a22, 0.06, y + 0.32, 0, { rz: -0.25, part: head });
    b.cyl(0.28, 0.28, 0.04, 0x2b1a22, 0.02, y + 0.16, 0, { rz: -0.25, part: head });
    b.box(0.05, 0.6, 0.05, 0xd9a441, 0.36, 0.4, 0.14, { part: armR, piv: [0.29, 0.95, 0] });
    b.cyl(0.09, 0.03, 0.16, 0xc94f6d, -0.36, 0.5, 0.16, { part: armL, piv: [-0.29, 0.95, 0], glow: true });
  },
  batrakan(b) {
    b.legs(0x2f3850, 0.1, 0.4, 0.065);
    b.cyl(0.17, 0.2, 0.5, 0xf1f1f4, 0, 0.64, 0);
    b.cyl(0.205, 0.21, 0.08, 0xffffff, 0, 0.43, 0, { team: true });
    b.box(0.075, 0.36, 0.04, 0x1f3f86, 0, 0.68, 0.19);
    b.box(0.09, 0.08, 0.05, 0x17306a, 0, 0.86, 0.18);
    b.box(0.11, 0.08, 0.03, 0xffffff, 0.12, 0.76, 0.18, { team: true });
    b.ball(0.19, 0xe3b48c, 0, 1.06, 0, { part: head, s: [0.9, 1.1, 0.95] });
    b.eyes(0.085, 1.1, 0.15, 0.055, { sad: 0.3, lid: 0xb98a68 });
    for (const s of [-1, 1]) b.box(0.09, 0.02, 0.03, 0x9a7aa0, s * 0.085, 1.03, 0.175, { part: head });
    b.box(0.09, 0.022, 0.04, 0x7a3a34, 0, 0.955, 0.175, { part: head });
    b.dome(0.2, 0x4a3626, 0, 1.13, -0.03, { part: head, s: [0.95, 0.7, 1] });
    for (const [x, z, r] of [[-0.06, 0.1, 0.5], [0.07, 0.08, -0.3], [0, -0.08, 0.1]]) b.cone(0.045, 0.15, 0x4a3626, x, 1.29, z, { part: head, rz: r, seg: 4 });
    b.box(0.025, 0.025, 0.22, 0xf0b93a, 0.185, 1.12, 0.02, { part: head });
    b.arms(0xe3b48c, 0.21, 0.84, 0.38, 0.045);
    for (const [s, p] of [[-1, armL], [1, armR]]) b.cyl(0.075, 0.085, 0.16, 0xf1f1f4, s * 0.22, 0.79, 0.01, { part: p, piv: [s * 0.21, 0.84, 0], seg: 6 });
    b.box(0.07, 0.34, 0.28, 0xc9a35c, -0.28, 0.58, 0.06, { part: armL, piv: [-0.21, 0.84, 0], rz: -0.12 });
    b.box(0.05, 0.36, 0.22, 0xfffaf0, -0.28, 0.62, 0.06, { part: armL, piv: [-0.21, 0.84, 0], rz: -0.12 });
    b.box(0.18, 0.02, 0.22, 0xfffaf0, 0.24, 0.46, 0.12, { part: armR, piv: [0.21, 0.84, 0], rx: 0.3 });
  },
  tihon(b) {
    M.batrakan(b);
    b.box(0.5, 0.05, 0.05, 0x3a2f2a, 0, 1.1, 0.19, { part: head });
    for (const s of [-1, 1]) b.cyl(0.07, 0.07, 0.03, 0xbfe0ea, s * 0.085, 1.1, 0.2, { part: head, rx: 1.57, glow: true });
    b.box(0.34, 0.44, 0.13, 0xc9a35c, 0.02, 0.66, -0.25);
    b.box(0.3, 0.4, 0.15, 0xfffaf0, 0.02, 0.68, -0.25);
    b.box(0.03, 0.22, 0.03, 0xc8d2e0, -0.12, 0.78, 0.21, { glow: true });
    b.box(0.09, 0.03, 0.03, 0xc8d2e0, -0.09, 0.88, 0.21, { glow: true });
  },
  kukanoid(b) {
    b.legs(0x1d1a22, 0.13, 0.7, 0.07);
    b.cone(0.46, 1.5, 0x4a4650, 0, 1.25, 0, { seg: 8 });
    b.cyl(0.2, 0.3, 0.1, 0x8a2f2a, 0, 1.78, 0);
    b.ball(0.24, 0xb7a58c, 0, 2.02, 0, { part: head, s: [0.85, 1.25, 0.9] });
    b.cone(0.2, 0.36, 0x8a6a44, 0, 2.42, 0, { part: head, seg: 6 });
    for (const s of [-1, 1]) {
      b.ball(0.1, 0xffd23f, s * 0.12, 2.04, 0.19, { part: head, glow: true, seg: 6 });
      b.ball(0.04, 0x1a1206, s * 0.12, 2.04, 0.285, { part: head, seg: 4 });
    }
    b.box(0.16, 0.025, 0.04, 0x40202a, 0, 1.83, 0.2, { part: head });
    b.arms(0x4a4650, 0.34, 1.62, 0.95, 0.06);
    b.box(0.3, 0.4, 0.05, 0xfffaf0, -0.36, 1, 0.16, { part: armL, piv: [-0.34, 1.62, 0] });
  },
  alesya(b) {
    b.cone(0.44, 0.9, 0x5a3f7a, 0, 0.45, 0, { seg: 9 });
    b.cyl(0.17, 0.22, 0.48, 0xf3d9e2, 0, 0.98, 0);
    b.ball(0.2, 0xe8bd98, 0, 1.36, 0, { part: head });
    b.eyes(0.08, 1.4, 0.16, 0.052, { sad: 0.2, lid: 0x7a5aa0 });
    b.box(0.13, 0.03, 0.04, 0xc23b4a, 0, 1.27, 0.18, { part: head });
    b.dome(0.235, 0xc9782c, 0, 1.39, -0.04, { part: head });
    b.ball(0.15, 0xc9782c, 0, 1.64, -0.06, { part: head, seg: 6 });
    b.box(0.03, 0.26, 0.03, 0xffe27a, 0.1, 1.68, -0.02, { part: head, rz: -0.6, glow: true });
    b.arms(0xf3d9e2, 0.23, 1.14, 0.42, 0.05);
    b.cyl(0.05, 0.05, 0.16, 0x6b3f22, 0.23, 0.76, 0.12, { part: armR, piv: [0.23, 1.14, 0] });
    b.cyl(0.11, 0.11, 0.07, 0xa02f3a, 0.23, 0.66, 0.12, { part: armR, piv: [0.23, 1.14, 0] });
    b.cyl(0.25, 0.26, 0.07, 0xffffff, 0, 0.78, 0, { team: true });
  },
  fuks(b) {
    const y = man(b, { skin: 0xe9b98c, coat: 0x6b4a2a, h: 1.05, w: 0.95, hair: 0xc8551f });
    b.cone(0.36, 0.42, 0x6b4a2a, 0, 0.36, 0);
    b.box(0.3, 0.34, 0.05, 0x3f6b4a, 0, 0.72, 0.235);
    for (const s of [-1, 1]) {
      b.cone(0.085, 0.24, 0xc8551f, s * 0.14, y + 0.25, -0.02, { part: head, seg: 4, rz: -s * 0.25 });
      b.cone(0.045, 0.14, 0x2b1a14, s * 0.14, y + 0.24, 0.025, { part: head, seg: 4, rz: -s * 0.25 });
      b.cone(0.05, 0.2, 0xc8551f, s * 0.13, y - 0.08, 0.15, { part: head, seg: 4, rz: s * 1.9 });
    }
    b.cyl(0.06, 0.06, 0.02, 0xffd98a, 0.08, y + 0.045, 0.21, { part: head, seg: 10, rx: 1.57, glow: true });
    b.ball(0.2, 0xc8551f, 0, 0.42, -0.36, { s: [0.8, 0.8, 1.3], seg: 7, rx: 0.6 });
    b.ball(0.15, 0xe07030, 0, 0.6, -0.56, { s: [0.8, 1.2, 0.9], seg: 7 });
    b.cone(0.1, 0.22, 0xf5e6cc, 0, 0.84, -0.6, { seg: 6 });
    b.box(0.22, 0.28, 0.08, 0x8a5a2a, -0.34, 0.46, 0.14, { part: armL, piv: [-0.27, 0.86, 0] });
    b.box(0.18, 0.22, 0.09, 0xf2ead6, -0.34, 0.47, 0.145, { part: armL, piv: [-0.27, 0.86, 0] });
    b.ball(0.1, 0xb5782e, 0.33, 0.46, 0.14, { part: armR, piv: [0.27, 0.86, 0], s: [0.9, 1.2, 0.9], seg: 8 });
    b.dome(0.115, 0x6b4a2a, 0.33, 0.52, 0.14, { part: armR, piv: [0.27, 0.86, 0], seg: 8 });
  },
  kadry(b) {
    b.cone(0.46, 0.95, 0x5a3f7a, 0, 0.47, 0, { seg: 10 });
    b.cone(0.48, 0.16, 0xc9a0ff, 0, 0.09, 0, { seg: 10, glow: true });
    b.cyl(0.17, 0.22, 0.5, 0xf3d9e2, 0, 1.02, 0);
    b.cone(0.3, 0.3, 0x7a5aa0, 0, 1.18, -0.03, { seg: 8 });
    b.ball(0.2, 0xe8bd98, 0, 1.42, 0, { part: head });
    b.eyes(0.08, 1.46, 0.16, 0.052, { sad: 0.2, lid: 0x7a5aa0 });
    b.box(0.13, 0.03, 0.04, 0xc23b4a, 0, 1.33, 0.18, { part: head });
    b.dome(0.235, 0xc9782c, 0, 1.45, -0.04, { part: head });
    b.ball(0.16, 0xc9782c, 0, 1.71, -0.06, { part: head, seg: 7 });
    b.box(0.03, 0.34, 0.03, 0xffe27a, 0.1, 1.75, -0.02, { part: head, rz: -0.6, glow: true });
    b.box(0.03, 0.34, 0.03, 0xffe27a, -0.1, 1.75, -0.02, { part: head, rz: 0.6, glow: true });
    b.arms(0xf3d9e2, 0.24, 1.2, 0.46, 0.05);
    b.cyl(0.055, 0.055, 0.24, 0x6b3f22, 0.25, 0.76, 0.14, { part: armR, piv: [0.24, 1.2, 0] });
    b.cyl(0.16, 0.16, 0.09, 0xa02f3a, 0.25, 0.62, 0.14, { part: armR, piv: [0.24, 1.2, 0] });
    b.cyl(0.15, 0.15, 0.02, 0xff6a7a, 0.25, 0.57, 0.14, { part: armR, piv: [0.24, 1.2, 0], glow: true });
    b.box(0.26, 0.6, 0.02, 0xf2ead6, -0.27, 0.62, 0.17, { part: armL, piv: [-0.24, 1.2, 0], rx: -0.1 });
    for (let i = 0; i < 4; i++) b.box(0.18, 0.02, 0.01, i % 2 ? 0xc23b4a : 0x5a4a6a, -0.27, 0.8 - i * 0.12, 0.17 + i * 0.012, { part: armL, piv: [-0.24, 1.2, 0] });
    for (let i = 0; i < 3; i++) b.box(0.13, 0.17, 0.015, 0xf2ead6, Math.sin(i * 2.1) * 0.62, 1 + i * 0.16, Math.cos(i * 2.1) * 0.62, { part: spin, piv: [0, 0, 0], rz: i });
    b.cyl(0.25, 0.26, 0.07, 0xffffff, 0, 0.82, 0, { team: true });
  },
  tolik(b) {
    b.cyl(0.62, 0.7, 1.2, 0x5a3a2a, 0, 0.6, -0.3, { seg: 8 });
    b.cyl(0.16, 0.16, 1.5, 0x6a5a50, 0.35, 1.5, -0.4, { seg: 6 });
    b.box(0.74, 0.52, 0.3, 0x0a080c, 0, 0.52, 0.28);
    for (const s of [-1, 1]) b.ball(0.085, 0xfff2b0, s * 0.15, 0.56, 0.43, { glow: true, seg: 6 });
  },
  debik(b) {
    b.ball(0.38, 0x8a93a4, 0, 0.62, 0, { part: float, s: [1, 1.15, 0.9], seg: 8 });
    b.cone(0.3, 0.5, 0x7a8394, 0, 0.28, -0.04, { part: float, rx: 3.14, seg: 6 });
    b.eyes(0.13, 0.7, 0.31, 0.085, { sad: 0.5, lid: 0x5f687a, part: float });
    b.box(0.2, 0.03, 0.05, 0x3a4250, 0, 0.5, 0.35, { part: float });
    b.box(0.42, 0.05, 0.32, 0xfffaf0, 0, 1.04, 0, { part: float, ry: 0.3 });
    b.box(0.4, 0.05, 0.3, 0xe6dcc4, 0, 1.1, 0, { part: float, ry: -0.1 });
  },
  kredik(b) {
    b.ball(0.26, 0xd9583f, 0, 0.52, 0, { part: float, seg: 7 });
    for (let i = 0; i < 6; i++) b.cone(0.07, 0.26, 0xf0884a, Math.sin(i * 1.05) * 0.2, 0.74, Math.cos(i * 1.05) * 0.2, { part: float, rx: Math.cos(i * 1.05) * 0.6, rz: -Math.sin(i * 1.05) * 0.6, seg: 4 });
    b.eyes(0.1, 0.58, 0.21, 0.095, { part: float });
    b.box(0.14, 0.06, 0.04, 0x3a100a, 0, 0.42, 0.24, { part: float });
    for (const s of [-1, 1]) b.box(0.05, 0.3, 0.05, 0xd9583f, s * 0.26, 0.44, 0.08, { part: wing, piv: [s * 0.2, 0.5, 0], rz: s * 0.7 });
  },
  bigdebik(b) {
    b.ball(0.78, 0x78819a, 0, 1.1, 0, { part: float, s: [1, 1.15, 0.9], seg: 9 });
    b.cone(0.6, 0.9, 0x687189, 0, 0.42, -0.06, { part: float, rx: 3.14, seg: 7 });
    b.eyes(0.27, 1.26, 0.62, 0.17, { sad: 0.55, lid: 0x4f586e, part: float });
    b.box(0.42, 0.06, 0.08, 0x2c3342, 0, 0.86, 0.7, { part: float });
    for (let i = 0; i < 5; i++) b.box(0.8, 0.08, 0.6, i % 2 ? 0xfffaf0 : 0xe6dcc4, 0, 1.98 + i * 0.085, 0, { part: float, ry: (i % 3) * 0.25 });
  },
  bigkredik(b) {
    b.ball(0.56, 0xc9452f, 0, 0.98, 0, { part: float, seg: 8 });
    for (let i = 0; i < 9; i++) b.cone(0.12, 0.5, 0xf0884a, Math.sin(i * 0.7) * 0.42, 1.42, Math.cos(i * 0.7) * 0.42, { part: float, rx: Math.cos(i * 0.7) * 0.6, rz: -Math.sin(i * 0.7) * 0.6, seg: 4 });
    b.eyes(0.21, 1.1, 0.45, 0.19, { part: float });
    b.box(0.32, 0.12, 0.06, 0x3a100a, 0, 0.74, 0.5, { part: float });
    for (const s of [-1, 1]) b.box(0.09, 0.6, 0.09, 0xc9452f, s * 0.58, 0.8, 0.16, { part: wing, piv: [s * 0.45, 0.98, 0], rz: s * 0.7 });
  },
  shkap(b) {
    b.box(0.86, 1.6, 0.5, 0x7a5232, 0, 0.8, -0.1);
    for (const s of [-1, 1]) b.box(0.36, 1.36, 0.05, 0x946840, s * 0.2, 0.82, 0.16);
    for (const s of [-1, 1]) b.ball(0.04, 0xf0c14a, s * 0.05, 0.82, 0.2, { seg: 4 });
    b.box(0.94, 0.1, 0.58, 0x5e3e26, 0, 1.64, -0.1);
    b.box(0.5, 0.14, 0.36, 0xe6dcc4, 0.1, 1.76, -0.1, { ry: 0.2 });
    b.box(0.46, 0.1, 0.32, 0xfffaf0, 0.08, 1.88, -0.1, { ry: -0.15 });
  },
  dver(b) {
    b.box(0.26, 2.7, 0.46, 0x4a3a2a, -0.9, 1.35, 0);
    b.box(0.26, 2.7, 0.46, 0x4a3a2a, 0.9, 1.35, 0);
    b.box(2.2, 0.3, 0.5, 0x4a3a2a, 0, 2.75, 0);
    b.box(1.56, 2.5, 0.16, 0x2f5a5c, 0, 1.3, 0);
    for (const y of [0.75, 1.85]) b.box(1.1, 0.75, 0.2, 0x3d7073, 0, y, 0);
    b.box(0.06, 2.4, 0.22, 0xbfffe8, 0.76, 1.3, 0, { glow: true });
    b.ball(0.1, 0xf0c14a, 0.52, 1.28, 0.16, { seg: 6 });
  },
  litera(b) {
    b.box(0.46, 0.5, 0.26, 0x8f979f, 0, 0.62, 0, { part: spin, piv: [0, 0, 0] });
    b.box(0.34, 0.07, 0.3, 0xffe9a8, 0, 0.76, 0, { part: spin, piv: [0, 0, 0], glow: true });
    b.box(0.07, 0.34, 0.3, 0xffe9a8, -0.12, 0.62, 0, { part: spin, piv: [0, 0, 0], glow: true });
  },
  zapis(b) {
    b.box(1, 1.1, 0.04, 0xfff6dc, 0, 0.7, 0, { rz: 0.08 });
    b.box(0.62, 0.07, 0.06, 0x2b2430, 0, 0.78, 0.02, { rz: 0.08 });
    b.box(0.16, 0.07, 0.06, 0x2b2430, 0.2, 0.6, 0.02, { rz: 0.5 });
    b.cyl(0.13, 0.13, 0.06, 0xa02f3a, 0.3, 0.36, 0.03, { rx: 1.57 });
  },
  papers(b) {
    for (let i = 0; i < 7; i++) b.box(0.52, 0.09, 0.4, i % 2 ? 0xfffaf0 : 0xe2d6ba, Math.sin(i * 2.1) * 0.06, 0.05 + i * 0.095, Math.cos(i * 1.7) * 0.05, { ry: Math.sin(i * 1.9) * 0.5 });
    b.box(0.3, 0.02, 0.4, 0xfffaf0, 0.34, 0.02, 0.2, { ry: 0.7 });
  },
  stol(b) {
    b.box(1.02, 0.07, 0.5, 0x9a6436, 0, 0.5, 0);
    b.box(0.96, 0.34, 0.06, 0x7a4c28, 0, 0.3, 0.2);
    for (const s of [-1, 1]) b.box(0.08, 0.48, 0.44, 0x7a4c28, s * 0.46, 0.24, 0);
    for (let i = 0; i < 5; i++) b.box(0.26, 0.045, 0.32, i % 2 ? 0xfffaf0 : 0xe6dcc4, -0.33, 0.56 + i * 0.048, 0, { ry: (i % 3) * 0.14 - 0.14 });
    for (let i = 0; i < 3; i++) b.box(0.26, 0.045, 0.32, i % 2 ? 0xfffaf0 : 0xe6dcc4, 0.33, 0.56 + i * 0.048, 0, { ry: 0.12 - i * 0.1 });
    b.box(0.22, 0.015, 0.28, 0xffffff, 0, 0.55, -0.04, { ry: 0.1 });
    b.cyl(0.05, 0.07, 0.12, 0xb03a3a, 0.14, 0.6, 0.12, { seg: 6 });
    b.box(0.3, 0.16, 0.03, 0xffffff, 0, 0.3, 0.24, { team: true });
  },
  klerk(b) {
    const y = man(b, { skin: 0xd08a55, coat: 0x5a6070, smile: true });
    b.box(0.07, 0.26, 0.05, 0xb03a3a, 0, 0.68, 0.26);
    b.box(0.34, 0.26, 0.12, 0x6b3f22, 0.36, 0.4, 0.12, { part: armR, piv: [0.29, 0.83, 0] });
    b.dome(0.21, 0x2b2020, 0, y + 0.03, -0.04, { part: head, s: [1, 0.8, 1] });
  },
  bankir(b) {
    const y = man(b, { skin: 0xd99a6c, coat: 0x2f3a34, w: 1.4, smile: true });
    b.ball(0.36, 0x2f3a34, 0, 0.6, 0.06, { s: [1.1, 0.9, 1] });
    b.cyl(0.17, 0.17, 0.3, 0x1c1a1e, 0, y + 0.28, 0, { part: head });
    b.cyl(0.27, 0.27, 0.04, 0x1c1a1e, 0, y + 0.14, 0, { part: head });
    b.cyl(0.07, 0.07, 0.02, 0xffe27a, 0.1, y + 0.04, 0.22, { rx: 1.57, part: head, glow: true });
    b.ball(0.16, 0xb98f52, -0.46, 0.4, 0.1, { part: armL, piv: [-0.4, 0.83, 0] });
  },
  auditor(b) {
    const y = man(b, { skin: 0xc9b09a, coat: 0x3a3048, h: 1.25, w: 0.8, sad: -0.3 });
    b.box(0.3, 0.4, 0.04, 0xf2ead6, -0.3, 0.7, 0.22, { part: armL, piv: [-0.23, 1.05, 0] });
    b.cyl(0.14, 0.14, 0.03, 0xbfe6ff, 0.3, 0.66, 0.28, { rx: 1.57, part: armR, piv: [0.23, 1.05, 0] });
    b.box(0.44, 0.04, 0.3, 0x1c1a1e, 0, y + 0.17, 0, { part: head });
    b.box(0.26, 0.16, 0.24, 0x1c1a1e, 0, y + 0.25, 0, { part: head });
  },
  bitub(b) {
    b.legs(0x6b3f22, 0.2, 0.34, 0.12);
    b.box(0.82, 0.95, 0.56, 0xb5713a, 0, 0.84, 0);
    b.box(0.84, 0.12, 0.58, 0xffffff, 0, 0.5, 0, { team: true });
    b.box(0.5, 0.3, 0.06, 0x7a4420, 0, 1.06, 0.28);
    b.eyes(0.14, 1.1, 0.3, 0.085, { part: 0, c: 0xffe9a8 });
    b.box(0.44, 0.13, 0.06, 0xffffff, 0, 0.8, 0.29);
    for (let i = -2; i <= 2; i++) b.box(0.02, 0.13, 0.02, 0x6b3f22, i * 0.085, 0.8, 0.32);
    b.arms(0xb5713a, 0.52, 1.12, 0.66, 0.12);
    b.ball(0.18, 0x8f979f, 0.56, 0.44, 0.06, { part: armR, piv: [0.52, 1.12, 0] });
    b.ball(0.14, 0xff5bd0, 0, 1.42, 0, { glow: true });
  },
  fantas(b) {
    const y = man(b, { skin: 0xead0b0, coat: 0x8f1f55, h: 1.2 });
    b.cone(0.44, 0.62, 0x6a1740, 0, 0.5, -0.08, {});
    b.cyl(0.2, 0.16, 0.42, 0x2a1030, 0, y + 0.34, 0, { part: head });
    b.cyl(0.36, 0.36, 0.04, 0x2a1030, 0, y + 0.14, 0, { part: head });
    b.cyl(0.205, 0.2, 0.08, 0xffd23f, 0, y + 0.2, 0, { part: head });
    for (const s of [-1, 1]) b.cone(0.05, 0.24, 0x2a1a12, s * 0.16, y - 0.06, 0.2, { rz: -s * 1.2, part: head, seg: 4 });
    b.box(0.04, 0.6, 0.04, 0xf2ead6, 0.36, 0.6, 0.2, { part: armR, piv: [0.29, 0.98, 0], rx: 0.7 });
  },
  edgar(b) {
    const y = man(b, { skin: 0xd8b08a, coat: 0x8a6a3a, h: 1.15, sad: 0.15, hair: 0x4a3020 });
    for (const s of [-1, 1]) b.ball(0.07, 0xd8b08a, s * 0.08, y + 0.075, 0.17, { part: head, s: [1.2, 0.6, 1] });
    b.box(0.3, 0.2, 0.3, 0xd8b08a, 0.34, 0.42, 0.06, { part: armR, piv: [0.29, 0.92, 0], s: [0.6, 0.6, 0.6] });
    b.box(0.3, 0.2, 0.3, 0xd8b08a, -0.34, 0.42, 0.06, { part: armL, piv: [-0.29, 0.92, 0], s: [0.6, 0.6, 0.6] });
    b.ball(0.18, 0xe8e2d0, 0, 0.76, -0.3, { seg: 6 });
    b.box(0.1, 0.6, 0.06, 0xe8e2d0, 0, 0.72, 0.27, { rz: 0.5 });
  },
  joe(b) {
    b.legs(0xc98f1f, 0.2, 0.26, 0.11);
    b.cyl(0.52, 0.52, 0.95, 0xf2c230, 0, 0.78, 0, { seg: 10, rx: 1.57 });
    b.cyl(0.46, 0.46, 0.98, 0xffdf6b, 0, 0.78, 0, { seg: 10, rx: 1.57 });
    for (const [x, y, r] of [[0.28, 1.02, 0.09], [-0.3, 0.6, 0.11], [0.2, 0.5, 0.08], [-0.2, 1.08, 0.07]]) b.ball(r, 0xb8860f, x, y, 0.47, { s: [1, 1, 0.4], seg: 6 });
    b.eyes(0.16, 0.88, 0.48, 0.1, { part: 0, sad: -0.3, lid: 0xb8860f });
    b.box(0.3, 0.06, 0.05, 0x7a4a00, 0, 0.66, 0.5);
    b.arms(0xe0ad1c, 0.56, 0.84, 0.44, 0.08);
    b.cyl(0.53, 0.53, 0.12, 0xffffff, 0, 0.78, -0.2, { seg: 10, rx: 1.57, team: true });
  },
  nosil(b) {
    const y = man(b, { skin: 0xcaa27c, coat: 0x9a7f5a, sad: 0.3, hair: 0x6b5334 });
    b.cyl(0.2, 0.24, 0.5, 0xd9c08a, 0, y + 0.3, -0.06, { rz: 1.57 });
    for (let i = 0; i < 3; i++) b.box(0.6, 0.05, 0.03, 0x4a4038, 0, 0.5 + i * 0.14, 0.27, { s: [0.7, 1, 1] });
  },
  jongl(b) {
    const y = man(b, { skin: 0xf0dcc4, coat: 0x2f7f9a, pants: 0xd83a7c });
    b.ball(0.07, 0xd8202a, 0, y, 0.2, { part: head, seg: 5 });
    for (const s of [-1, 1]) b.ball(0.13, 0xff8a3d, s * 0.2, y + 0.06, -0.02, { part: head, seg: 5 });
    for (let i = 0; i < 3; i++) b.cyl(0.05, 0.08, 0.26, 0xf2e6cf, Math.sin(i * 2.1) * 0.46, y + 0.34, Math.cos(i * 2.1) * 0.46, { part: spin, piv: [0, 0, 0] });
  },
  korova(b) {
    for (const [x, z] of [[-0.22, 0.34], [0.22, 0.34]]) b.cyl(0.08, 0.09, 0.4, 0xe8e2d0, x, 0.2, z, { part: x < 0 ? PART.legL : PART.legR, piv: [x, 0.4, z], seg: 5 });
    for (const [x, z] of [[-0.22, -0.38], [0.22, -0.38]]) b.cyl(0.08, 0.09, 0.4, 0xe8e2d0, x, 0.2, z, { part: x < 0 ? PART.legR : PART.legL, piv: [x, 0.4, z], seg: 5 });
    b.box(0.62, 0.56, 1.1, 0xf3ead6, 0, 0.66, 0);
    b.box(0.64, 0.3, 0.4, 0x4a3630, 0.02, 0.74, -0.2);
    b.box(0.4, 0.4, 0.36, 0xf3ead6, 0, 0.96, 0.66, { part: head });
    b.box(0.3, 0.18, 0.14, 0xe8a0a0, 0, 0.86, 0.86, { part: head });
    b.eyes(0.13, 1.04, 0.82, 0.065);
    for (const s of [-1, 1]) b.cone(0.07, 0.26, 0xc9b48a, s * 0.2, 1.24, 0.62, { rz: -s * 0.5, part: head, seg: 5 });
    b.box(0.66, 0.12, 0.6, 0xffffff, 0, 0.94, -0.05, { team: true });
    b.box(0.5, 0.1, 0.12, 0xffd23f, 0, 0.72, 0.56);
  },
  pompo(b) {
    const y = man(b, { skin: 0xe8b48c, coat: 0x24202e, h: 1.12, w: 1.45, smile: false });
    b.ball(0.36, 0xf2ead6, 0, 0.68, 0.12, { s: [0.85, 0.95, 0.8] });
    b.cyl(0.41, 0.42, 0.09, 0xffffff, 0, 0.56, 0, { team: true });
    for (const s of [-1, 1]) {
      b.cone(0.11, 0.55, 0x24202e, s * 0.16, 0.34, -0.36, { rx: 3.5 });
      b.cone(0.06, 0.3, 0x2b1a12, s * 0.17, y - 0.055, 0.19, { rz: -s * 1.25, part: head, seg: 5 });
      b.box(0.12, 0.07, 0.05, 0xc23b4a, s * 0.07, y - 0.2, 0.25, { rz: s * 0.3 });
    }
    b.cyl(0.21, 0.21, 0.36, 0x24202e, 0, y + 0.33, 0, { part: head });
    b.cyl(0.34, 0.34, 0.04, 0x24202e, 0, y + 0.16, 0, { part: head });
    b.cyl(0.215, 0.215, 0.07, 0xc23b4a, 0, y + 0.21, 0, { part: head });
    for (let i = 0; i < 5; i++) {
      const x = -0.24 + i * 0.12;
      b.box(0.022, 0.2, 0.02, 0xd9dde2, x, 0.93 - Math.abs(i - 2) * 0.02, 0.36, { rx: -0.25 });
      b.ball(0.045, 0xe8ecf2, x, 1.04 - Math.abs(i - 2) * 0.02, 0.33, { s: [1, 1.4, 0.5], seg: 6 });
    }
    b.box(0.05, 0.9, 0.05, 0xb9c0ca, 0.5, 0.66, 0.2, { part: armR, piv: [0.42, 0.93, 0], rx: 0.25 });
    b.ball(0.2, 0xe0e4ea, 0.5, 1.2, 0.36, { part: armR, piv: [0.42, 0.93, 0], s: [1, 1.25, 0.5] });
    b.ball(0.14, 0x9aa4b2, 0.5, 1.2, 0.41, { part: armR, piv: [0.42, 0.93, 0], s: [1, 1.25, 0.4] });
  },
  shpreh(b) {
    const y = man(b, { skin: 0xead0b0, coat: 0xb02a2a, h: 1.2, w: 0.9, smile: false });
    b.cone(0.16, 0.42, 0xf0c14a, 0.36, 0.72, 0.36, { rx: -1.9, part: armR, piv: [0.26, 0.96, 0] });
    b.dome(0.21, 0x1c1a1e, 0, y + 0.02, -0.03, { part: head });
    b.cone(0.1, 0.5, 0xb02a2a, -0.12, 0.3, -0.26, { rx: 3.5 });
    b.cone(0.1, 0.5, 0xb02a2a, 0.12, 0.3, -0.26, { rx: 3.5 });
  },
  feodal(b) {
    b.legs(0xe8dfc8, 0.12, 0.4, 0.03);
    b.box(0.6, 0.9, 0.025, 0xf2ead6, 0, 0.86, 0, { rx: -0.05 });
    b.box(0.5, 0.18, 0.03, 0xffffff, 0, 0.6, 0.005, { team: true });
    b.box(0.36, 0.36, 0.025, 0xf2ead6, 0, 1.46, 0, { part: head });
    b.eyes(0.09, 1.5, 0.02, 0.045, { c: 0x2b2430, pupil: 0x2b2430 });
    for (let i = -1; i <= 1; i++) b.cone(0.07, 0.18, 0xe0b040, i * 0.12, 1.72, 0, { part: head, seg: 4, s: [1, 1, 0.3] });
    b.box(0.2, 0.05, 0.02, 0x2b2430, 0, 1.36, 0.015, { part: head });
    b.arms(0xe8dfc8, 0.36, 1.2, 0.5, 0.025);
    b.box(0.04, 0.9, 0.02, 0xb9b0a0, 0.4, 0.8, 0.2, { part: armR, piv: [0.36, 1.2, 0], rx: 0.4 });
  },
  furgon(b) {
    b.box(0.9, 0.5, 1.2, 0x8a5a34, 0, 0.6, -0.2);
    b.cyl(0.5, 0.5, 1.15, 0xe8dcc0, 0, 0.9, -0.2, { rx: 1.57, seg: 8 });
    b.cyl(0.51, 0.51, 0.2, 0xffffff, 0, 0.9, -0.1, { rx: 1.57, seg: 8, team: true });
    for (const [x, z] of [[-0.5, 0.2], [0.5, 0.2], [-0.5, -0.6], [0.5, -0.6]]) b.cyl(0.28, 0.28, 0.1, 0x4a3020, x, 0.28, z, { rz: 1.57, seg: 8 });
    b.box(0.44, 0.4, 0.7, 0xf3ead6, 0, 0.56, 0.86);
    b.box(0.3, 0.3, 0.26, 0xf3ead6, 0, 0.82, 1.26);
    b.eyes(0.1, 0.88, 1.38, 0.05, { part: 0 });
    b.box(0.12, 0.1, 0.1, 0x5fbf4a, 0.2, 0.7, -0.82);
  },
  rudessa(b) {
    const y = man(b, { skin: 0xf0d4bc, coat: 0x8a55b8, h: 1.2, hair: 0xd85a35 });
    b.cone(0.46, 0.7, 0x7a48a8, 0, 0.5, 0, {});
    b.cyl(0.36, 0.36, 0.04, 0x5a3a80, 0, y + 0.18, -0.1, { part: head, rx: -0.4 });
    b.cone(0.22, 0.6, 0x5a3a80, 0.03, y + 0.46, -0.2, { part: head, rx: -0.45 });
    b.box(0.05, 1.1, 0.05, 0xd6d0c0, 0.38, 0.66, 0.16, { part: armR, piv: [0.29, 0.98, 0] });
    for (let i = -1; i <= 1; i++) b.box(0.04, 0.26, 0.04, 0xd6d0c0, 0.38 + i * 0.09, 1.3, 0.16, { part: armR, piv: [0.29, 0.98, 0] });
    for (const s of [-1, 1]) b.box(0.13, 0.07, 0.26, 0xe8c8b0, s * 0.13, 0.04, 0.12, { part: s < 0 ? PART.legL : PART.legR, piv: [s * 0.12, 0.43, 0] });
  },
  zhele(b) {
    b.ball(0.62, 0x7fcf4a, 0, 0.16, 0, { s: [1, 0.3, 1], seg: 9 });
    b.ball(0.4, 0x9be36b, 0, 0.44, 0, { part: float, s: [1, 0.9, 1], seg: 8 });
    b.eyes(0.14, 0.56, 0.32, 0.09, { part: float });
    for (let i = 0; i < 5; i++) b.cone(0.07, 0.22, 0xffd23f, Math.sin(i * 1.257) * 0.2, 0.92, Math.cos(i * 1.257) * 0.2, { part: float, seg: 4 });
    b.cyl(0.24, 0.24, 0.09, 0xffffff, 0, 0.82, 0, { part: float, team: true });
  },
  liki(b) {
    b.legs(0x2a2436, 0.17, 0.34, 0.1);
    b.cyl(0.26, 0.44, 0.86, 0x4a4168, 0, 0.76, 0, { seg: 10 });
    b.cyl(0.4, 0.42, 0.09, 0xffffff, 0, 0.5, 0, { team: true });
    b.cone(0.42, 0.3, 0x2f2946, 0, 1.12, 0, { seg: 10 });
    [0xe0b48f, 0x7fbf6a, 0xb5713a, 0xead0b0].forEach((c, i) => {
      const a = (i * Math.PI) / 2;
      const h = 1.44 + (i % 2) * 0.12;
      b.ball(0.21, c, Math.sin(a) * 0.2, h, Math.cos(a) * 0.2, { part: head });
      for (const s of [-0.22, 0.22]) b.ball(0.038, 0x15121c, Math.sin(a + s) * 0.395, h + 0.04, Math.cos(a + s) * 0.395, { part: head, seg: 5 });
      b.ball(0.034, c, Math.sin(a) * 0.415, h - 0.02, Math.cos(a) * 0.415, { part: head, seg: 5 });
      b.box(0.11, 0.025, 0.03, 0x40202a, Math.sin(a) * 0.39, h - 0.095, Math.cos(a) * 0.39, { part: head, ry: a, rz: i === 2 ? 0.3 : 0 });
    });
    b.cone(0.13, 0.3, 0xc77dff, 0, 1.84, 0, { part: head, seg: 6, glow: true });
    b.arms(0x4a4168, 0.38, 1.08, 0.6, 0.085, 0xe0b48f);
    b.box(0.06, 1.35, 0.06, 0x6b4a2a, 0.42, 0.68, 0.2, { part: armR, piv: [0.38, 1.08, 0] });
    b.box(0.34, 0.24, 0.05, 0xc23b4a, 0.42, 1.36, 0.2, { part: armR, piv: [0.38, 1.08, 0] });
    b.box(0.22, 0.05, 0.02, 0xffffff, 0.42, 1.36, 0.235, { part: armR, piv: [0.38, 1.08, 0] });
    b.cyl(0.1, 0.1, 0.02, 0xd9a441, -0.42, 0.5, 0.14, { part: armL, piv: [-0.38, 1.08, 0], rx: 1.57, seg: 10 });
    for (let i = -1; i <= 1; i++) b.box(0.03, 0.16, 0.02, 0xd9a441, -0.42 + i * 0.06, 0.38, 0.14, { part: armL, piv: [-0.38, 1.08, 0], rz: i * 0.3 });
  },
  poslush(b) {
    const y = man(b, { skin: 0xf0d4bc, coat: 0x8a78b0 });
    b.cone(0.34, 0.5, 0x8a78b0, 0, 0.34, 0, {});
    b.dome(0.24, 0x6a5890, 0, y - 0.02, -0.07, { part: head, s: [1, 1.1, 1], rx: -0.3 });
    b.cyl(0.16, 0.12, 0.2, 0x8a6a4c, 0.36, 0.3, 0.06, { part: armR, piv: [0.29, 0.83, 0] });
  },
  vedma(b) {
    const y = man(b, { skin: 0xe8d2b8, coat: 0x5878a8, h: 1.1, hair: 0x8fa060 });
    b.cone(0.4, 0.6, 0x5878a8, 0, 0.42, 0, {});
    b.cone(0.2, 0.5, 0x3a5078, 0, y + 0.36, -0.16, { part: head, rx: -0.5 });
    b.cyl(0.3, 0.3, 0.04, 0x3a5078, 0, y + 0.15, -0.08, { part: head, rx: -0.4 });
    b.gem(0.12, 0xc77dff, 0.36, 0.46, 0.16, { part: armR, piv: [0.29, 0.9, 0], glow: true });
  },
  luzha(b) {
    b.ball(0.56, 0x4f7fa0, 0, 0.08, 0, { s: [1, 0.2, 1], seg: 9 });
    b.ball(0.28, 0x6ba5c9, 0, 0.18, 0.05, { s: [1, 0.6, 1], part: float });
    b.eyes(0.12, 0.3, 0.2, 0.08, { part: float });
    b.cyl(0.4, 0.42, 0.04, 0xffffff, 0, 0.11, 0, { team: true });
  },
  shchekun(b) {
    const y = man(b, { skin: 0xd0b0c0, coat: 0x7a3a6a, w: 0.9 });
    for (const s of [-1, 1]) {
      b.box(0.28, 0.26, 0.1, 0xf2e6cf, s * 0.36, 0.42, 0.18, { part: s < 0 ? armL : armR, piv: [s * 0.26, 0.83, 0] });
      for (let i = 0; i < 4; i++) b.box(0.04, 0.2, 0.06, 0xf2e6cf, s * 0.36 - 0.1 + i * 0.068, 0.24, 0.2, { part: s < 0 ? armL : armR, piv: [s * 0.26, 0.83, 0] });
    }
    b.box(0.34, 0.1, 0.08, 0x1c1a1e, 0, y + 0.04, 0.16, { part: head });
    b.box(0.3, 0.05, 0.04, 0xffffff, 0, y - 0.1, 0.18, { part: head });
  },
  bobyl: (b) => egg(b, 0.85, 0xe6d8b8),
  bobylb: (b) => egg(b, 1.05, 0xc9b48a),
  artem(b) {
    egg(b, 0.95, 0xe9dcc0, { soft: true });
    for (const s of [-1, 1]) {
      b.raw(new Torus(0.125, 0.016), 0x4a3a52, s * 0.14, 0.7, 0.42);
      b.box(0.08, 0.02, 0.02, 0x2a2030, s * 0.04, 0.72, 0.43);
    }
    b.box(0.04, 0.6, 0.04, 0xf2ead6, 0.44, 0.7, 0.2, { rz: -0.4 });
    b.box(0.07, 0.09, 0.03, 0x3c3a7a, 0.12, 0.43, 0.385);
    b.box(0.04, 0.05, 0.03, 0x3c3a7a, 0.17, 0.36, 0.37);
  },
  diktor(b) {
    b.box(1.2, 0.8, 0.5, 0x7a5636, 0, 0.5, 0);
    b.cyl(0.28, 0.28, 0.06, 0x2a2030, -0.25, 0.52, 0.26, { rx: 1.57, seg: 12 });
    for (let i = -1; i <= 1; i++) b.box(0.4, 0.03, 0.08, 0xd9b27c, -0.25, 0.52 + i * 0.12, 0.28);
    for (const y of [0.4, 0.68]) b.cyl(0.08, 0.08, 0.08, 0xd9b27c, 0.36, y, 0.27, { rx: 1.57 });
    b.box(0.03, 0.8, 0.03, 0x8f979f, 0.4, 1.2, 0, { rz: -0.5 });
  },
  starshiy: (b) => egg(b, 1.75, 0xb0a070, { moss: true }),
  frog(b) {
    b.ball(0.4, 0x6f9a2f, 0, 0.3, 0, { s: [1.1, 0.75, 1], seg: 8 });
    b.ball(0.3, 0xb8c26a, 0, 0.2, 0.2, { s: [1.1, 0.6, 0.8] });
    for (const s of [-1, 1]) {
      b.ball(0.15, 0x86b03a, s * 0.2, 0.6, 0.14, { seg: 6 });
      b.ball(0.1, 0xffe27a, s * 0.2, 0.64, 0.24, { seg: 5 });
      b.box(0.05, 0.12, 0.05, 0x15121c, s * 0.2, 0.64, 0.32);
      b.ball(0.2, 0x5f8a2a, s * 0.4, 0.16, -0.12, { s: [0.7, 0.7, 1.3] });
    }
    b.box(0.5, 0.04, 0.06, 0x3a4a1a, 0, 0.3, 0.42);
  },
  koksha(b) {
    b.ball(0.34, 0xf6dfe6, 0, 0.36, 0, { part: float, seg: 8 });
    for (const s of [-1, 1]) {
      b.cone(0.12, 0.3, 0xf6dfe6, s * 0.18, 0.74, 0, { rz: -s * 0.25, part: float, seg: 4 });
      b.cone(0.06, 0.2, 0xff9ab5, s * 0.18, 0.73, 0.06, { rz: -s * 0.25, part: float, seg: 4 });
    }
    b.eyes(0.12, 0.42, 0.28, 0.07, { part: float, c: 0x2a2030, pupil: 0xffffff });
    b.ball(0.04, 0xff7a9a, 0, 0.34, 0.34, { part: float, seg: 5 });
    b.ball(0.14, 0xf6dfe6, 0.1, 0.3, -0.36, { part: float });
  },
  evgen(b) {
    const y = man(b, { skin: 0xe6bd98, coat: 0x4a5f7a, sad: 0.2, hair: 0x7a5a30 });
    for (const s of [-1, 1]) b.ball(0.13, 0xff6a5a, s * 0.24, y, 0, { part: head, s: [0.5, 1.2, 1], seg: 6 });
  },
  kazimir(b) {
    const y = man(b, { skin: 0xd8b08a, coat: 0x3f5a3a, w: 0.85, h: 1.05, sad: -0.2 });
    b.cyl(0.22, 0.23, 0.07, 0x5a4a36, 0, y + 0.15, 0, { part: head });
    b.box(0.26, 0.03, 0.14, 0x5a4a36, 0, y + 0.12, 0.17, { part: head });
    b.ball(0.24, 0xb89a6a, 0, 0.82, -0.3, { s: [1, 1.25, 0.8] });
    b.box(0.08, 0.04, 0.05, 0x7a6040, 0, 1.08, -0.28);
    b.box(0.035, 0.34, 0.03, 0xd9dde2, 0.31, 0.5, 0.2, { part: armR, piv: [0.25, 0.85, 0] });
    b.ball(0.07, 0xd9dde2, 0.31, 0.33, 0.2, { part: armR, piv: [0.25, 0.85, 0], s: [1, 1.4, 0.5] });
  },
  vyshib(b) {
    const y = man(b, { skin: 0xc99a72, coat: 0x1f1a28, w: 1.5, h: 1.15 });
    b.box(0.34, 0.08, 0.06, 0x0c0a10, 0, y + 0.05, 0.18, { part: head });
    b.ball(0.12, 0xffc86b, 0.46, 0.5, 0.18, { part: armR, piv: [0.43, 0.95, 0], glow: true });
  },
  smotr(b) {
    const y = man(b, { skin: 0xd9a98a, coat: 0xb05a7a, w: 1.15, h: 1.1, sad: -0.4 });
    b.cyl(0.22, 0.24, 0.2, 0xf6dfe6, 0, y + 0.2, 0, { part: head });
    b.box(0.05, 0.9, 0.05, 0xf2e6cf, 0.38, 0.6, 0.2, { part: armR, piv: [0.33, 0.9, 0] });
    b.ball(0.16, 0xff8fc7, 0.38, 1.1, 0.2, { part: armR, piv: [0.33, 0.9, 0] });
  },
  filipp(b) {
    b.legs(0x2a2436, 0.22, 0.36, 0.12);
    b.cyl(0.34, 0.52, 0.95, 0x3f3a52, 0, 0.84, 0, { seg: 8 });
    const faces = [0xe0b48f, 0x5fbf4a, 0xb5713a, 0xead0b0, 0xe6d8b8];
    faces.forEach((c, i) => {
      const a = i * 1.257;
      b.ball(0.26, c, Math.sin(a) * 0.34, 1.55 + (i % 2) * 0.2, Math.cos(a) * 0.34, { part: head });
      b.ball(0.05, 0x15121c, Math.sin(a - 0.2) * 0.6, 1.6 + (i % 2) * 0.2, Math.cos(a - 0.2) * 0.6, { part: head, seg: 5 });
      b.ball(0.05, 0x15121c, Math.sin(a + 0.2) * 0.6, 1.6 + (i % 2) * 0.2, Math.cos(a + 0.2) * 0.6, { part: head, seg: 5 });
    });
    b.arms(0x3f3a52, 0.5, 1.15, 0.7, 0.1);
  },
  osmagr(b) {
    b.legs(0x16121f, 0.26, 0.6, 0.11);
    b.cone(0.75, 1.5, 0x1f1a2c, 0, 1.3, 0, { seg: 7 });
    b.box(0.5, 0.6, 0.5, 0x16121f, -0.22, 2.3, 0, { rz: 0.2, part: head });
    b.box(0.5, 0.6, 0.5, 0x2c2540, 0.26, 2.36, 0.02, { rz: -0.25, part: head });
    b.box(0.1, 0.1, 0.04, 0xffffff, -0.22, 2.36, 0.27, { part: head, glow: true });
    b.box(0.16, 0.04, 0.04, 0xffffff, 0.26, 2.4, 0.29, { part: head, glow: true, rz: 0.8 });
    b.box(0.16, 0.04, 0.04, 0xffffff, 0.26, 2.4, 0.29, { part: head, glow: true, rz: -0.8 });
    b.box(0.6, 0.04, 0.04, 0xffffff, 0.02, 2.14, 0.28, { part: head, rz: 0.3, glow: true });
    b.arms(0x16121f, 0.7, 1.7, 1.1, 0.09);
    for (let i = 0; i < 6; i++) b.box(0.24, 0.3, 0.02, 0xe8dcc0, Math.sin(i) * 1.1, 1.1 + (i % 3) * 0.5, Math.cos(i) * 1.1, { part: spin, piv: [0, 0, 0], rz: i });
  },

  pen(b) {
    b.cyl(1.35, 1.85, 1.9, 0x7a5636, 0, 0.95, 0, { seg: 9 });
    b.cyl(1.3, 1.3, 0.08, 0xd9b27c, 0, 1.92, 0, { seg: 9 });
    b.cyl(0.8, 0.8, 0.1, 0xb98f52, 0, 1.93, 0, { seg: 9 });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.52;
      b.cone(0.42, 1.5, 0x6b4a2e, Math.sin(a) * 1.95, 0.16, Math.cos(a) * 1.95, { rx: 1.42 * Math.cos(a), rz: -1.42 * Math.sin(a), seg: 5, rough: 0.08 });
    }
    for (let i = 0; i < 18; i++) {
      const a = i * 0.349 + 0.17;
      b.cyl(0.05, 0.1, 1.7, i % 2 ? 0x694829 : 0x8a6442, Math.sin(a) * 1.57, 0.92, Math.cos(a) * 1.57, { rx: -0.26 * Math.cos(a), rz: 0.26 * Math.sin(a) });
    }
    for (const r of [1.15, 0.55, 0.3]) b.raw(new Torus(r, 0.018), 0xa87a48, 0, 1.97, 0, { rx: 1.57 });
    b.box(0.7, 1, 0.2, 0x2b1a12, 0, 0.5, 1.58, { rx: -0.2 });
    b.ball(0.07, 0xffd166, 0.2, 0.5, 1.72, { glow: true, seg: 5 });
    for (const [x, z, r, h] of [[-0.6, -0.3, 0.8, 0.9], [0.7, -0.5, 0.6, 0.6], [0.1, 0.6, 0.42, 0.4]]) {
      b.cyl(r * 0.22, r * 0.3, h, 0xefe4ca, x, 1.9 + h / 2, z);
      b.dome(r, 0xffffff, x, 1.9 + h, z, { s: [1, 0.7, 1], team: true });
    }
    for (const s of [-1, 1]) b.ball(0.16, 0xffe27a, s * 0.85, 1.2, 1.3, { glow: true, seg: 6 });
  },
  kuhnya(b) {
    b.cyl(0.6, 0.72, 0.7, 0x9a7048, 0, 0.36, 0, { seg: 8 });
    b.dome(0.95, 0x86a83c, 0, 0.7, 0, { s: [1, 0.6, 1] });
    b.cyl(0.14, 0.16, 0.5, 0x6a6470, 0.4, 1.3, -0.1);
    b.cyl(0.5, 0.34, 0.4, 0x4a4452, 0, 0.3, 0.72);
    b.ball(0.4, 0xf2e6b8, 0, 0.46, 0.72, { s: [1, 0.25, 1] });
    b.box(0.5, 0.2, 0.06, 0xffffff, -0.4, 0.8, 0.8, { team: true });
  },
  altar(b) {
    b.cyl(0.9, 1, 0.3, 0x8a8078, 0, 0.15, 0, { seg: 8 });
    b.cyl(0.5, 0.65, 0.7, 0x9a9088, 0, 0.6, 0, { seg: 8 });
    b.dome(0.62, 0x8fd8d0, 0, 0.95, 0, { s: [1, 0.25, 1], glow: true });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.78;
      b.cyl(0.08, 0.12, 1.3, 0xefe4ca, Math.sin(a) * 0.85, 0.75, Math.cos(a) * 0.85);
      b.dome(0.28, 0xffffff, Math.sin(a) * 0.85, 1.4, Math.cos(a) * 0.85, { team: true });
    }
    b.gem(0.22, 0xbff3ee, 0, 1.7, 0, { part: spin, piv: [0, 0, 0], glow: true });
  },
  parnaya(b) {
    b.box(2.3, 1.3, 2, 0x8a6240, 0, 0.65, 0);
    for (let i = 0; i < 4; i++) b.box(2.4, 0.06, 2.1, 0x6d4a30, 0, 0.2 + i * 0.34, 0);
    b.cyl(0.02, 1.75, 1.2, 0xffffff, 0, 1.88, 0, { seg: 4, ry: 0.785, team: true });
    for (const s of [-1, 1]) {
      b.box(0.5, 0.85, 0.1, 0x2b1a12, s * 0.5, 0.44, 1.02);
      b.ball(0.14, 0x7fe06a, s * 0.5, 1.02, 1.06, { glow: true });
      b.cyl(0.16, 0.2, 0.9, 0x6a6470, s * 0.8, 2, -0.5);
    }
  },
  suhostoy(b) {
    for (const [x, z, h, r] of [[-0.8, -0.5, 2.4, 0.24], [0.7, -0.7, 2.9, 0.28], [0.9, 0.6, 1.9, 0.2], [-0.6, 0.7, 1.6, 0.2], [0, -0.1, 2.1, 0.3]]) {
      b.cyl(r * 0.5, r * 1.3, h, 0x6f6258, x, h / 2, z, { seg: 6 });
      b.cone(r * 0.5, h * 0.4, 0x6f6258, x + 0.25, h * 0.8, z, { rz: -0.8, seg: 4 });
      b.cone(r * 0.5, h * 0.35, 0x6f6258, x - 0.22, h * 0.62, z, { rz: 0.9, seg: 4 });
    }
    for (const [x, y, z, r] of [[0, 2.6, 0, 0.6], [-0.6, 2.4, 0.1, 0.44], [0.6, 2.5, -0.1, 0.46]]) b.ball(r, 0x5a6484, x, y, z, { part: float });
    b.cone(0.14, 0.7, 0xffe27a, 0.1, 1.9, 0.5, { rx: 3.14, glow: true, part: float, seg: 4 });
    b.box(1, 0.5, 0.06, 0xffffff, 0, 1.1, 1, { team: true });
  },
  pyhun(b) {
    b.cyl(0.34, 0.5, 1.5, 0xefe4ca, 0, 0.75, 0);
    b.dome(0.8, 0xffffff, 0, 1.5, 0, { s: [1, 0.75, 1], team: true });
    b.cyl(0.26, 0.34, 0.5, 0xd9e06a, 0, 2.1, 0);
    b.eyes(0.18, 1.1, 0.38, 0.12, { sad: -0.3, lid: 0xcbb48c, part: 0 });
    b.ball(0.2, 0x3a2414, 0, 0.75, 0.38, { s: [1, 1, 0.5] });
  },

  kontorka(b) {
    b.box(3.5, 1.5, 3.1, 0xb5713a, 0, 0.75, 0);
    b.box(3.62, 0.16, 3.22, 0x7a4420, 0, 1.5, 0);
    b.box(2.5, 1.7, 2.2, 0xc98448, 0, 2.35, -0.2);
    b.box(2.62, 0.14, 2.32, 0x7a4420, 0, 3.2, -0.2);
    b.cyl(0.06, 1.5, 1.1, 0xffffff, 0, 3.8, -0.2, { seg: 4, ry: 0.785, team: true });
    b.box(0.7, 1.3, 0.8, 0xc98448, -1.2, 3.1, -0.9);
    b.cone(0.62, 0.9, 0x4f9a82, -1.2, 4.2, -0.9, { seg: 4, ry: 0.785 });
    b.ball(0.3, 0x6fc2a8, 1.1, 3.5, -0.8, {});
    for (const s of [-1, 1]) {
      for (const k of [0, 1]) b.box(0.36, 0.5, 0.08, 0xffe9a8, s * (0.85 + k * 0.52), 0.78, 1.56, { glow: true });
      b.box(0.34, 0.5, 0.08, 0xffe9a8, s * 0.75, 2.45, 0.92, { glow: true });
      b.cyl(0.16, 0.2, 1.3, 0xe0a060, s * 0.5, 0.65, 1.66);
    }
    b.box(0.64, 1.05, 0.12, 0x3a2012, 0, 0.53, 1.58);
    b.box(2.5, 0.66, 0.12, 0x2b1a12, 0, 1.86, 1.36);
    b.box(1.2, 0.12, 0.5, 0x8a8078, 0, 0.06, 1.9);
  },
  stolovaya(b) {
    b.box(1.6, 0.9, 1.4, 0xb5713a, 0, 0.45, 0);
    b.box(1.75, 0.14, 1.55, 0xffffff, 0, 0.97, 0, { team: true });
    b.cyl(0.14, 0.16, 0.7, 0x6a6470, 0.5, 1.3, -0.4);
    b.box(0.9, 0.36, 0.1, 0xffe9a8, 0, 0.52, 0.7, { glow: true });
    b.cyl(0.34, 0.26, 0.3, 0x8f979f, -0.3, 1.18, 0.1);
    b.ball(0.28, 0xf2e6b8, -0.3, 1.32, 0.1, { s: [1, 0.3, 1] });
  },
  doska(b) {
    b.box(1.7, 0.2, 1, 0x8a8078, 0, 0.1, 0);
    b.box(1.7, 1.5, 0.16, 0x7a2440, 0, 1.1, -0.1);
    b.box(1.84, 0.14, 0.24, 0xf0c14a, 0, 1.9, -0.1);
    for (let i = 0; i < 6; i++) b.box(0.34, 0.42, 0.05, i === 4 ? 0x2b2430 : 0xf2ead6, -0.52 + (i % 3) * 0.52, 0.8 + Math.floor(i / 3) * 0.56, 0);
    b.cone(0.3, 0.5, 0xffffff, 0, 2.2, -0.1, { team: true, seg: 5 });
  },
  buhg(b) {
    b.box(2.5, 1.5, 2.1, 0xc98448, 0, 0.75, 0);
    b.box(2.6, 0.16, 2.2, 0x7a4420, 0, 1.58, 0);
    b.box(2.2, 0.2, 1.8, 0xffffff, 0, 1.75, 0, { team: true });
    for (let i = 0; i < 4; i++) b.box(0.3, 0.6, 0.08, 0xffe9a8, -0.87 + i * 0.58, 0.95, 1.06, { glow: true });
    b.box(0.9, 0.5, 0.5, 0x8f979f, 0.4, 2.05, 0);
    for (let i = 0; i < 3; i++) b.box(0.6, 0.12, 0.4, 0xf2ead6, -0.6, 1.92 + i * 0.13, 0.1, { ry: i * 0.3 });
  },
  otdel(b) {
    b.cyl(1.15, 1.35, 1.5, 0x9a5a30, 0, 0.75, 0, { seg: 6 });
    b.dome(1.2, 0xffffff, 0, 1.5, 0, { s: [1, 0.8, 1], team: true, seg: 6 });
    b.ball(0.36, 0xff5bd0, 0, 2.6, 0, { glow: true });
    b.box(0.6, 0.95, 0.14, 0x2b1a12, 0, 0.48, 1.22);
    for (const s of [-1, 1]) b.box(0.2, 1.8, 0.2, 0xe0a060, s * 1.1, 0.9, 0.9);
  },
  okno(b) {
    b.box(1, 2, 1, 0xb5713a, 0, 1, 0);
    b.box(1.16, 0.16, 1.16, 0x7a4420, 0, 2.05, 0);
    b.cone(0.86, 0.7, 0xffffff, 0, 2.45, 0, { seg: 4, ry: 0.785, team: true });
    b.box(0.6, 0.6, 0.1, 0xffe9a8, 0, 1.35, 0.5, { glow: true });
    b.box(0.6, 0.06, 0.14, 0x3a2012, 0, 1.35, 0.52);
    b.box(0.76, 0.08, 0.36, 0x7a4420, 0, 1, 0.62);
  },

  shapito(b) {
    b.cyl(1.75, 1.8, 1.1, 0xf2e6cf, 0, 0.75, 0, { seg: 12 });
    for (let i = 0; i < 6; i++) b.box(0.4, 1.12, 0.1, 0xffffff, Math.sin(i * 1.047) * 1.76, 0.75, Math.cos(i * 1.047) * 1.76, { ry: i * 1.047, team: true });
    b.cone(2, 1.7, 0xffffff, 0, 2.15, 0, { seg: 12, team: true });
    for (let i = 0; i < 18; i++) b.ball(0.2, i % 2 ? 0xf2e6cf : 0xffd23f, Math.sin(i * 0.349) * 1.92, 1.3, Math.cos(i * 0.349) * 1.92, { s: [0.85, 1, 0.35], ry: i * 0.349 });
    for (let i = 0; i < 8; i++) b.ball(0.06, i % 2 ? 0xff8a5a : 0xffe27a, Math.sin(i * 0.785 + 0.4) * 1.86, 1.02, Math.cos(i * 0.785 + 0.4) * 1.86, { glow: true });
    b.cone(1.2, 1.05, 0xf2e6cf, 0, 2.56, 0, { seg: 12 });
    b.cyl(0.05, 0.05, 1, 0x6b4a2e, 0, 3.3, 0);
    b.box(0.6, 0.3, 0.03, 0xffd23f, 0.3, 3.6, 0);
    b.box(0.7, 0.9, 0.14, 0x2a1030, 0, 0.66, 1.76);
    for (const [x, z] of [[-1.4, 1.2], [1.4, 1.2], [-1.4, -1.2], [1.4, -1.2]]) b.cyl(0.34, 0.34, 0.16, 0x4a3020, x * 1.1, 0.3, z, { rz: 1.57, seg: 8 });
  },
  bufet(b) {
    b.box(1.5, 0.8, 1, 0xf2e6cf, 0, 0.62, 0);
    b.box(1.7, 0.1, 1.2, 0xffffff, 0, 1.4, 0.1, { team: true, rx: 0.15 });
    for (const s of [-1, 1]) {
      b.cyl(0.05, 0.05, 0.5, 0x6b4a2e, s * 0.7, 1.2, 0.4);
      b.cyl(0.26, 0.26, 0.12, 0x4a3020, s * 0.6, 0.26, 0.5, { rz: 1.57, seg: 8 });
    }
    b.ball(0.3, 0xff9ad5, -0.35, 1.2, 0.1, {});
    b.ball(0.24, 0x9ad5ff, 0.3, 1.16, 0.05, {});
  },
  tumba(b) {
    b.cyl(0.62, 0.66, 1.7, 0xf2e6cf, 0, 0.95, 0, { seg: 9 });
    b.dome(0.74, 0xffffff, 0, 1.8, 0, { team: true });
    b.ball(0.16, 0xffd23f, 0, 2.45, 0, { glow: true });
    for (let i = 0; i < 4; i++) b.box(0.42, 0.6, 0.04, [0xd83a7c, 0x2f7f9a, 0xffd23f, 0x8f1f55][i], Math.sin(i * 1.57) * 0.65, 1, Math.cos(i * 1.57) * 0.65, { ry: i * 1.57 });
    for (const s of [-1, 1]) b.cyl(0.24, 0.24, 0.14, 0x4a3020, s * 0.62, 0.24, 0.3, { rz: 1.57, seg: 8 });
  },
  manezh(b) {
    b.cyl(1.35, 1.4, 0.6, 0xffffff, 0, 0.4, 0, { seg: 10, team: true });
    b.cyl(1.15, 1.15, 0.62, 0xd9b48f, 0, 0.42, 0, { seg: 10 });
    for (let i = 0; i < 5; i++) b.cyl(0.06, 0.06, 1.5, 0xf2e6cf, Math.sin(i * 1.257) * 1.25, 1.2, Math.cos(i * 1.257) * 1.25);
    b.cone(1.5, 0.8, 0x8f1f55, 0, 2.3, 0, { seg: 5 });
    b.raw(new Torus(0.42, 0.06), 0xff8a3d, 0, 1.2, 0, { glow: true, part: spin, piv: [0, 0, 0] });
  },
  volier(b) {
    b.box(2.4, 0.24, 2, 0x6b4a2e, 0, 0.34, 0);
    for (let i = 0; i < 7; i++) for (const z of [-0.95, 0.95]) b.cyl(0.04, 0.04, 1.4, 0xd9a441, -1.1 + i * 0.366, 1.1, z, { seg: 4 });
    b.box(2.5, 0.2, 2.1, 0xffffff, 0, 1.85, 0, { team: true });
    b.box(0.5, 0.8, 0.02, 0xf2ead6, -0.4, 0.95, 0);
    b.ball(0.3, 0xb02a2a, 0.5, 0.8, 0, {});
    for (const s of [-1, 1]) b.cyl(0.3, 0.3, 0.14, 0x4a3020, s * 1.1, 0.3, 0.9, { rz: 1.57, seg: 8 });
  },
  pushka(b) {
    b.box(0.9, 0.3, 1, 0x6b4a2e, 0, 0.45, 0);
    b.cyl(0.34, 0.44, 1.6, 0xffffff, 0, 1.1, 0.2, { rx: 0.7, seg: 9, team: true });
    b.cyl(0.37, 0.37, 0.14, 0xffd23f, 0, 1.6, 0.62, { rx: 0.7, seg: 9 });
    b.ball(0.26, 0xf0dcc4, 0, 1.72, 0.72, {});
    for (const s of [-1, 1]) b.cyl(0.4, 0.4, 0.14, 0x4a3020, s * 0.56, 0.4, 0, { rz: 1.57, seg: 9 });
  },

  logovo(b) {
    b.dome(1.9, 0x4a4258, 0, 0, 0, { s: [1, 0.9, 1], rough: 0.05 });
    for (let i = 0; i < 9; i++) b.crag(0.34, 0x6a6076, Math.sin(i * 0.7 + 0.75) * 1.85, 0.08, Math.cos(i * 0.7 + 0.75) * 1.85, { ry: i });
    for (const [x, y, z] of [[-1.1, 1.2, 0.8], [0.5, 1.6, 0.4], [-0.6, 1.5, -0.8], [1.2, 0.95, -0.6]]) b.leaf(0.34, 0x5f7a4a, x, y, z, { s: [1.2, 0.35, 1.1] });
    b.dome(1.1, 0x5a5068, 0.8, 0, 0.9, { s: [1, 0.9, 1] });
    b.box(0.8, 1.1, 0.5, 0x15101c, -0.2, 0.5, 1.6);
    for (let i = 0; i < 3; i++) b.box(0.06, 0.9, 0.06, 0xd6d0c0, -0.2 + (i - 1) * 0.22, 2.3, 0);
    b.box(0.6, 0.08, 0.08, 0xd6d0c0, -0.2, 1.86, 0);
    b.box(0.09, 0.9, 0.09, 0xd6d0c0, -0.2, 1.5, 0);
    b.cyl(0.5, 0.5, 0.5, 0x6a5a4a, 1.35, 1, -0.7, { seg: 8 });
    b.cyl(0.4, 0.4, 0.52, 0x15101c, 1.35, 1.02, -0.7, { seg: 8 });
    b.box(1.1, 0.34, 0.1, 0xffffff, -0.2, 1.2, 1.72, { team: true });
    for (const s of [-1, 1]) b.ball(0.13, 0xc77dff, -0.2 + s * 0.62, 0.8, 1.72, { glow: true });
  },
  kotel(b) {
    b.ball(0.72, 0x2f2a38, 0, 0.62, 0, { s: [1, 0.8, 1], seg: 9 });
    b.cyl(0.66, 0.7, 0.14, 0xffffff, 0, 1.06, 0, { seg: 9, team: true });
    b.ball(0.56, 0x9be36b, 0, 1.08, 0, { s: [1, 0.2, 1], glow: true });
    for (let i = 0; i < 3; i++) b.cone(0.16, 0.4, 0xff8a3d, Math.sin(i * 2.1) * 0.5, 0.18, Math.cos(i * 2.1) * 0.5, { glow: true, seg: 4 });
  },
  porog(b) {
    for (let i = 0; i < 3; i++) b.box(1.7 - i * 0.3, 0.22, 1.5 - i * 0.4, 0x7a7088, 0, 0.11 + i * 0.22, 0);
    for (const s of [-1, 1]) b.box(0.22, 1.9, 0.22, 0x5a5068, s * 0.7, 0.95, -0.3);
    b.box(1.8, 0.24, 0.3, 0xffffff, 0, 1.96, -0.3, { team: true });
    for (const s of [-1, 1]) b.box(0.2, 0.06, 0.36, 0xe8c8b0, s * 0.2, 0.69, 0.1);
    b.ball(0.24, 0xc77dff, 0, 1.4, -0.3, { glow: true, part: float });
  },
  krug(b) {
    b.cyl(1.4, 1.45, 0.14, 0x4a4258, 0, 0.07, 0, { seg: 10 });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.8976;
      const x = Math.sin(a) * 1.2;
      const z = Math.cos(a) * 1.2;
      b.box(0.07, 1.1, 0.07, 0xd6d0c0, x, 0.6, z);
      for (let k = -1; k <= 1; k++) b.box(0.05, 0.34, 0.05, 0xd6d0c0, x + k * 0.1 * Math.cos(a), 1.3, z - k * 0.1 * Math.sin(a));
    }
    b.cone(0.5, 1, 0xffffff, 0, 0.6, 0, { team: true });
    b.ball(0.26, 0xc77dff, 0, 1.4, 0, { glow: true, part: float });
  },
  shchek(b) {
    b.box(2.3, 1.3, 2, 0x5a3a52, 0, 0.65, 0);
    b.box(2.5, 0.2, 2.2, 0xffffff, 0, 1.4, 0, { team: true });
    b.box(0.6, 1, 0.1, 0x1c1018, 0, 0.5, 1.02);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(0.09, 0.6, 0.09, 0xf2e6cf, s * 0.8 - 0.2 + i * 0.13, 1.9 + Math.sin(i) * 0.1, 0.4, { part: sway });
    b.box(0.9, 0.14, 0.06, 0xff5bd0, 0, 1.16, 1.06, { glow: true });
  },
  vilka(b) {
    b.box(0.09, 1.1, 0.09, 0xd6d0c0, 0, 0.55, 0);
    b.box(0.5, 0.09, 0.09, 0xd6d0c0, 0, 1.1, 0);
    for (let i = -1; i <= 1; i++) b.box(0.07, 0.6, 0.07, 0xd6d0c0, i * 0.2, 1.42, 0);
    b.box(0.3, 0.16, 0.05, 0xffffff, 0, 0.8, 0.07, { team: true });
  },
  truba(b) {
    b.cyl(0.75, 0.8, 1, 0x6a5a4a, 0, 0.5, 0, { seg: 10 });
    b.cyl(0.92, 0.92, 0.26, 0xffffff, 0, 1.05, 0, { seg: 10, team: true });
    b.cyl(0.7, 0.7, 0.28, 0x120d1c, 0, 1.06, 0, { seg: 10 });
  },

  lavka(b) {
    b.box(2.2, 1.2, 1.6, 0x7a5a6a, 0, 0.6, -0.2);
    b.cyl(0.05, 1.7, 1.1, 0x8f6fb0, 0, 1.75, -0.2, { seg: 4, ry: 0.785 });
    b.box(1.5, 0.12, 0.6, 0xb98f52, 0, 0.75, 0.86);
    b.ball(0.26, 0x8f6fb0, 0, 1.05, 0.66, { seg: 8 });
    b.ball(0.17, 0xb79ad0, 0, 1.0, 0.86, { s: [1.2, 0.7, 0.6] });
    b.eyes(0.1, 1.12, 0.86, 0.06, { part: 0 });
    b.ball(0.16, 0xf2b870, 0.5, 0.94, 0.86, { s: [1.4, 0.8, 1] });
    for (const s of [-1, 1]) b.cone(0.05, 0.12, 0xf2b870, 0.62 + s * 0.06, 1.1, 0.9, { seg: 4 });
    b.cyl(0.1, 0.08, 0.2, 0xd9a441, -0.5, 0.9, 0.86);
  },
  duplo(b) {
    b.cyl(0.8, 1.2, 2.6, 0x5c4a3a, 0, 1.3, 0, { rough: 0.05 });
    for (let i = 0; i < 12; i++) b.cyl(0.05, 0.09, 2.3, 0x4b3b2d, Math.sin(i * 0.52 + 0.26) * 0.98, 1.2, Math.cos(i * 0.52 + 0.26) * 0.98, { rx: -0.15 * Math.cos(i * 0.52 + 0.26), rz: 0.15 * Math.sin(i * 0.52 + 0.26) });
    b.ball(0.5, 0x1c1410, 0, 1.3, 0.72, { s: [0.8, 1.1, 0.5], seg: 8 });
    b.eyes(0.14, 1.34, 0.9, 0.08, { part: 0, c: 0xffe27a });
    for (const [x, y, z, r] of [[-0.6, 2.9, 0, 0.7], [0.6, 3.1, -0.2, 0.8], [0, 3.4, 0.3, 0.7], [-0.2, 3, -0.6, 0.6], [0.9, 2.7, 0.4, 0.45]]) b.leaf(r, r > 0.65 ? 0x3f6a4a : 0x4d7a56, x, y, z, { part: sway });
  },
  korchma(b) {
    b.box(2.2, 1.6, 2, 0x6b4a2e, 0, 0.8, 0);
    b.cone(1.75, 1.1, 0x8a3a2a, 0, 2.15, 0, { seg: 4, ry: 0.785 });
    b.box(0.6, 1, 0.1, 0x2b1a12, 0, 0.5, 1.02);
    b.box(0.5, 0.36, 0.06, 0xe8dcc0, 0.75, 1.3, 1.05);
    b.cyl(0.03, 0.03, 0.9, 0x5c4a3a, 1.2, 2, 0.9, { seg: 4 });
    b.box(0.5, 0.3, 0.05, 0xd9a441, 1.2, 2.3, 1.02, { part: sway, piv: [1.2, 2.45, 1] });
    b.ball(0.08, 0xffd166, -0.7, 1.2, 1.06, { glow: true, seg: 5 });
  },
  istukan(b) {
    b.cyl(1.2, 1.4, 0.5, 0x6a6470, 0, 0.25, 0, { seg: 8 });
    b.box(1.3, 2.6, 1, 0x7a6a52, 0, 1.7, 0);
    b.box(1.1, 0.3, 0.2, 0x5c4a36, 0, 2.45, 0.5);
    for (const s of [-1, 1]) {
      b.box(0.28, 0.28, 0.1, 0x8fd8d0, s * 0.3, 2.2, 0.5, { glow: true });
      b.box(0.3, 1.2, 0.5, 0x6a5a44, s * 0.8, 1.5, 0.1);
      b.cone(0.14, 1.1, 0x6b4a2e, s * 0.4, 3.5, 0, { rz: -s * 0.4, seg: 5 });
      b.ball(0.3, 0x86a83c, s * 0.7, 4, 0, { part: sway, piv: [0, 0, 0] });
    }
    b.box(0.26, 0.6, 0.24, 0x5c4a36, 0, 1.85, 0.56);
    b.box(0.6, 0.12, 0.1, 0x2b1a12, 0, 1.35, 0.5);
  },
  kletka(b) {
    b.box(1.8, 0.16, 1.8, 0xb05a7a, 0, 0.08, 0);
    for (let i = 0; i < 5; i++) for (const z of [-0.85, 0.85]) {
      b.cyl(0.05, 0.05, 1.8, 0xf6dfe6, -0.84 + i * 0.42, 0.95, z, { seg: 4 });
      b.cyl(0.05, 0.05, 1.8, 0xff8fc7, z, 0.95, -0.84 + i * 0.42, { seg: 4 });
    }
    b.cone(1.3, 0.6, 0xff8fc7, 0, 2.1, 0, { seg: 4, ry: 0.785 });
  },
  rychag(b) {
    b.box(0.8, 0.3, 0.8, 0x6a6470, 0, 0.15, 0);
    b.box(0.1, 1.1, 0.1, 0x8f979f, 0.1, 0.8, 0, { rz: -0.4 });
    b.ball(0.18, 0xff5b5b, 0.34, 1.34, 0, { glow: true });
  },
  vorota(b) {
    b.box(2, 2.5, 0.5, 0x4a4258, 0, 1.25, 0);
    for (let i = 0; i < 4; i++) b.box(0.1, 2.5, 0.6, 0x8f979f, -0.75 + i * 0.5, 1.25, 0);
    b.box(2, 0.16, 0.62, 0x8f979f, 0, 1.8, 0);
  },
  zerkalo(b) {
    b.box(1.5, 2.5, 0.2, 0xb98f52, 0, 1.3, 0);
    b.box(1.2, 2.2, 0.24, 0x9fc7cf, 0, 1.3, 0, { glow: true });
    b.ball(0.2, 0xd9b27c, 0, 2.65, 0, {});
    b.box(1.8, 0.2, 0.6, 0x7a5636, 0, 0.1, 0);
  },
  logbob(b) {
    b.dome(1.4, 0x5d5a35, 0, 0, 0, { s: [1, 0.8, 1] });
    b.ball(0.6, 0x1c1a10, 0, 0.4, 1, { s: [1, 0.9, 0.5] });
  },
  kazna(b) {
    b.box(2.2, 1.6, 2, 0x8a5a2c, 0, 0.8, 0);
    b.cyl(1, 1, 2.3, 0x9a6a34, 0, 1.6, 0, { rz: 1.57, seg: 8 });
    b.cyl(0.4, 0.4, 0.14, 0xf0c14a, 0, 0.95, 1.06, { rx: 1.57, seg: 8 });
    for (let i = 0; i < 5; i++) b.ball(0.2, 0xd04a3a, -0.9 + i * 0.42, 0.16, 1.2, { seg: 6 });
  },
  fonar(b) {
    b.cyl(0.1, 0.14, 0.8, 0x4a4452, 0, 0.4, 0);
    b.cyl(0.34, 0.2, 0.3, 0x4a4452, 0, 0.9, 0);
    b.cone(0.24, 0.6, 0xff8a3d, 0, 1.3, 0, { glow: true, part: sway });
  },
  yablonya(b) {
    b.cyl(0.18, 0.32, 1.1, 0x6b4a2e, 0, 0.5, 0, { rough: 0.06 });
    for (const a of [0.6, 2.5, 4.4]) b.cone(0.11, 0.6, 0x5f4128, Math.sin(a) * 0.28, 0.08, Math.cos(a) * 0.28, { rx: Math.cos(a) * 1.15, rz: -Math.sin(a) * 1.15, seg: 4 });
    for (const [x, y, z, r, c] of [[0, 1.55, 0, 0.72, 0x5f9a4a], [-0.55, 1.25, 0.2, 0.48, 0x558d42], [0.58, 1.3, -0.1, 0.52, 0x68a552], [0.1, 1.25, 0.52, 0.45, 0x5f9a4a], [-0.2, 1.3, -0.5, 0.5, 0x4e833d], [0.15, 1.95, 0.1, 0.42, 0x74b05a]]) b.leaf(r, c, x, y, z, { part: sway });
    for (const [x, y, z] of [[-0.6, 1.3, 0.62], [0.2, 1.5, 0.76], [0.8, 1.2, 0.36], [-0.3, 1.95, 0.5], [0.45, 1.95, 0.42], [0, 1, 0.94]]) {
      b.ball(0.16, 0xd8342e, x, y, z, { part: sway, gloss: 0.7 });
      b.ball(0.09, 0xfff0c4, x + 0.09, y + 0.02, z + 0.09, { part: sway });
      b.cyl(0.012, 0.012, 0.12, 0x5a3a20, x, y + 0.18, z, { seg: 3, part: sway });
    }
    for (const [x, z] of [[-0.8, 0.8], [0.8, 0.8], [0.9, -0.6]]) b.ball(0.15, 0xc23b3b, x, 0.12, z, { gloss: 0.7 });
  },
  polyana(b) {
    b.cyl(1.1, 1.2, 0.12, 0x6a8a4a, 0, 0.06, 0, { seg: 10 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = 0.2 + i * 0.1;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      const h = 0.5 + (i % 3) * 0.2;
      b.cyl(0.03, 0.04, h, 0x4a7a3a, x, h / 2, z, { seg: 4, part: sway, piv: [0, 0, 0] });
      b.ball(0.17, [0xffe27a, 0xf2a0d0, 0xd9e06a][i % 3], x, h, z, { s: [1, 0.6, 1], part: sway, piv: [0, 0, 0], seg: 6, glow: i % 3 === 0 });
    }
  },
  firefly(b) {
    b.ball(0.16, 0xffe88a, 0, 0.8, 0, { part: float, glow: true, seg: 6 });
    for (const s of [-1, 1]) b.box(0.22, 0.02, 0.12, 0xcfeaff, s * 0.18, 0.9, 0, { part: wing, piv: [s * 0.04, 0.88, 0] });
  },
  spoon(b) {
    b.ball(0.2, 0xe0e4ea, 0, 0.9, 0, { s: [0.8, 1.2, 0.4], part: spin, piv: [0, 0, 0], glow: true });
    b.box(0.07, 0.6, 0.05, 0xe0e4ea, 0, 0.45, 0, { part: spin, piv: [0, 0, 0], glow: true });
  },
  sign(b) {
    b.box(0.09, 1, 0.09, 0xb9b4a8, 0, 0.5, 0);
    b.box(0.1, 0.08, 0.8, 0xd6d0c0, 0, 1.05, 0.2);
    for (let i = -1; i <= 1; i++) b.box(0.06, 0.06, 0.4, 0xd6d0c0, i * 0.13, 1.05, 0.75);
  },
  koster(b) {
    for (let i = 0; i < 4; i++) b.cyl(0.07, 0.08, 0.7, 0x5c4028, 0, 0.1, 0, { rz: 1.4, ry: i * 0.8, seg: 5 });
    b.cone(0.26, 0.7, 0xff8a3d, 0, 0.45, 0, { glow: true, part: sway, seg: 5 });
    b.cone(0.15, 0.5, 0xffe27a, 0.04, 0.36, 0.1, { glow: true, part: sway, seg: 5 });
  },

  tree1(b) {
    b.cyl(0.13, 0.25, 1.35, 0xcdbfa8, 0, 0.66, 0, { part: sway });
    for (const a of [0.4, 2.3, 4.5]) b.cone(0.1, 0.5, 0xb8a98f, Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2, { rx: Math.cos(a) * 1.15, rz: -Math.sin(a) * 1.15, seg: 4 });
    b.cyl(0.86, 0.26, 0.2, 0xa9c4b2, 0, 1.2, 0, { part: sway });
    b.dome(0.9, 0x3f7f86, 0, 1.24, 0, { s: [1, 0.72, 1], part: sway, rough: 0.05 });
    b.dome(0.55, 0x4c929a, 0.08, 1.52, 0.05, { s: [1, 0.72, 1], part: sway, rough: 0.07, seg: 3 });
    for (const [a, r, k] of [[0.5, 0.52, 0.13], [2.4, 0.6, 0.11], [4.4, 0.45, 0.14], [1.4, 0.76, 0.08], [3.4, 0.74, 0.09], [5.5, 0.78, 0.07]]) b.ball(k, 0xa9dcc6, Math.sin(a) * r, 1.24 + 0.64 * Math.sqrt(1 - (r / 0.92) ** 2), Math.cos(a) * r, { s: [1, 0.55, 1], part: sway, seg: 3 });
    b.cyl(0.035, 0.05, 0.3, 0xcdbfa8, 0.34, 0.15, 0.2);
    b.dome(0.15, 0x5aa0a4, 0.34, 0.28, 0.2, { s: [1, 0.8, 1], seg: 3 });
  },
  tree2(b) {
    b.cyl(0.11, 0.21, 1, 0xb8a58c, 0, 0.5, 0, { part: sway });
    b.cyl(0.62, 0.2, 0.16, 0xcbb6d6, 0, 0.94, 0, { part: sway });
    b.dome(0.66, 0x6a4f8a, 0, 0.97, 0, { s: [1, 0.95, 1], part: sway, rough: 0.05 });
    for (const [a, r, k] of [[0.2, 0.36, 0.1], [2, 0.42, 0.12], [3.9, 0.34, 0.09], [5.2, 0.5, 0.08], [1.1, 0.12, 0.1]]) b.ball(k, 0xb59ad0, Math.sin(a) * r, 0.97 + 0.62 * Math.sqrt(1 - (r / 0.67) ** 2), Math.cos(a) * r, { s: [1, 0.5, 1], part: sway, seg: 3 });
    b.cyl(0.07, 0.11, 0.6, 0xb8a58c, 0.5, 0.3, 0.2);
    b.dome(0.36, 0x84609f, 0.5, 0.56, 0.2, { part: sway, rough: 0.06, seg: 3 });
    b.cyl(0.04, 0.06, 0.32, 0xb8a58c, -0.4, 0.16, 0.25);
    b.dome(0.2, 0x7a589a, -0.4, 0.3, 0.25, { part: sway, seg: 3 });
  },
  tree3(b) {
    b.cyl(0.1, 0.3, 1.5, 0x4a3a34, 0, 0.75, 0, { rz: 0.12, rough: 0.06, part: sway });
    for (const a of [0.8, 2.6, 4.9]) b.cone(0.12, 0.7, 0x43342f, Math.sin(a) * 0.28, 0.1, Math.cos(a) * 0.28, { rx: Math.cos(a) * 1.1, rz: -Math.sin(a) * 1.1, seg: 4 });
    b.cone(0.07, 0.9, 0x4a3a34, 0.35, 1.5, 0, { rz: -0.8, part: sway });
    b.cone(0.07, 0.7, 0x4a3a34, -0.4, 1.3, 0.1, { rz: 0.9, part: sway });
    b.cone(0.05, 0.6, 0x4a3a34, 0.05, 1.7, -0.2, { rx: -0.6, part: sway });
    for (const [x, y, z, r] of [[0.55, 1.65, 0, 0.36], [-0.55, 1.5, 0.1, 0.32], [0.05, 1.9, -0.1, 0.36], [0.2, 1.45, 0.35, 0.24]]) b.leaf(r, [0x5a6a35, 0x4f6030, 0x687a3e][Math.round(r * 50) % 3], x, y, z, { part: sway, s: [1.15, 0.7, 1.15] });
    for (const [x, z] of [[0.6, 0.15], [-0.5, 0.2], [0.15, -0.15]]) b.cyl(0.015, 0.03, 0.55, 0x7a8a4a, x, 1.25, z, { seg: 3, part: sway });
  },
  skala(b) {
    b.crag(0.62, 0xffffff, 0, 0.16, 0, { tint: true, s: [1, 0.95, 0.9] });
    b.crag(0.4, 0xe4dfe2, 0.38, 0.02, 0.26, { tint: true, s: [1, 0.9, 1], ry: 1 });
    b.crag(0.34, 0xf4eeee, -0.36, 0.04, -0.2, { tint: true, s: [1, 1.2, 1], ry: 2 });
    b.crag(0.2, 0xd8d2d6, -0.3, -0.05, 0.42, { tint: true });
  },
  mshina(b) {
    b.leaf(0.3, 0xffffff, 0.05, 0.66, 0.05, { tint: true, s: [1.2, 0.32, 1.1] });
    b.leaf(0.18, 0xdddddd, -0.34, 0.4, 0.1, { tint: true, s: [1.1, 0.4, 1] });
  },
  galka(b) {
    b.crag(0.12, 0xffffff, 0, 0.03, 0, { tint: true, s: [1.2, 0.7, 1] });
    b.crag(0.07, 0xdedede, 0.2, 0.02, 0.1, { tint: true, s: [1, 0.7, 1.2] });
    b.crag(0.05, 0xf4f4f4, -0.1, 0.02, 0.18, { tint: true });
  },
  cvetok(b) {
    for (const [x, z, h] of [[0, 0, 0.32], [0.16, 0.1, 0.24], [-0.13, 0.12, 0.27]]) {
      b.cyl(0.012, 0.018, h, 0x5a8a45, x, h / 2, z, { seg: 3, part: sway });
      for (let i = 0; i < 5; i++) b.ball(0.034, 0xffffff, x + Math.sin(i * 1.257) * 0.05, h, z + Math.cos(i * 1.257) * 0.05, { tint: true, part: sway, s: [1, 0.5, 1] });
      b.ball(0.03, 0xffd23f, x, h + 0.015, z, { part: sway });
    }
  },
  blade(b) {
    b.blades(7, 0.3, 0.022);
  },
  cypress(b) {
    b.cyl(0.1, 0.13, 0.5, 0x6b4a2e, 0, 0.2, 0);
    for (const [y, r, h] of [[0.75, 0.5, 0.8], [1.2, 0.42, 0.8], [1.65, 0.3, 0.8]]) b.raw(new ConeGeometry(r, h, 11, 2), [0x56723a, 0x63803f, 0x708d47][Math.round((y - 0.75) / 0.45)], 0, y, 0, { part: sway, rough: 0.07, gloss: 0.04 });
  },
  candy(b) {
    b.cyl(0.07, 0.08, 1.2, 0xf6ead2, 0, 0.6, 0, { seg: 5 });
    b.ball(0.55, 0xff8fc7, 0, 1.5, 0, { s: [1, 1, 0.4], part: sway, piv: [0, 0, 0], seg: 8 });
    b.ball(0.32, 0xffe9a8, 0, 1.5, 0.1, { s: [1, 1, 0.5], part: sway, piv: [0, 0, 0], seg: 7 });
  },
  shroom(b) {
    b.cyl(0.06, 0.09, 0.5, 0xcdbfd8, 0, 0.25, 0, { seg: 5 });
    b.dome(0.28, 0x9a6bff, 0, 0.45, 0, { glow: true, seg: 6 });
    b.cyl(0.04, 0.06, 0.3, 0xcdbfd8, 0.25, 0.15, 0.1, { seg: 5 });
    b.dome(0.17, 0x5bd0ff, 0.25, 0.28, 0.1, { glow: true, seg: 6 });
  },
  rock(b) {
    b.crag(0.5, 0xffffff, 0, 0.2, 0, { tint: true, s: [1.1, 0.85, 1], ry: 0.5 });
    b.crag(0.32, 0xdfdbe0, 0.42, 0.1, 0.25, { tint: true, s: [1, 0.8, 1], ry: 1.2 });
    b.crag(0.18, 0xeeeaee, -0.36, 0.06, 0.34, { tint: true, ry: 2 });
  },
  dew(b) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1;
      const x = Math.sin(a) * 0.32;
      const z = Math.cos(a) * 0.32;
      const h = 0.42 + (i % 3) * 0.12;
      b.cone(0.08, h, 0x7fd0b8, x, h / 2, z, { seg: 3, part: sway, piv: [0, 0, 0], rz: Math.sin(a) * -0.3 });
      if (i % 2) b.ball(0.05, 0xeaffff, x, h * 0.95, z, { glow: true, seg: 4, part: sway, piv: [0, 0, 0] });
    }
  },
  curtain(b) {
    for (let i = 0; i < 3; i++) b.box(0.3, 0.8, 0.1, 0xa03a4f, -0.32 + i * 0.32, 0.4, (i % 2) * 0.12, { part: sway, piv: [0, 0, 0] });
  },
  tuft(b) {
    b.blades(13, 0.46, 0.028);
  },
  reed(b) {
    for (let i = 0; i < 4; i++) {
      b.cyl(0.02, 0.03, 0.8, 0x7a8a45, Math.sin(i * 1.7) * 0.2, 0.4, Math.cos(i * 1.7) * 0.2, { seg: 3, part: sway, piv: [0, 0, 0] });
      b.cyl(0.05, 0.05, 0.2, 0x6b4a2e, Math.sin(i * 1.7) * 0.2, 0.82, Math.cos(i * 1.7) * 0.2, { seg: 4, part: sway, piv: [0, 0, 0] });
    }
  },
};

class Torus extends TorusGeometry {
  constructor(r: number, t: number) {
    super(r, t, 8, 22);
  }
}

Object.assign(M, draftModels({ man, egg }), beastModels);
const cache = new Map<string, THREE.BufferGeometry>();

export const geometry = (id: string): THREE.BufferGeometry => {
  let g = cache.get(id);
  if (!g) {
    const b = new Builder();
    (M[id] ?? M.bobyl)(b);
    g = b.build();
    g.computeBoundingBox();
    cache.set(id, g);
  }
  return g;
};

export const share = (id: string): THREE.BufferGeometry => {
  const src = geometry(id);
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(src.attributes)) g.setAttribute(k, src.attributes[k]);
  g.setIndex(src.index);
  g.boundingBox = src.boundingBox;
  return g;
};

export const release = (g: THREE.BufferGeometry): void => {
  for (const k of ['position', 'normal', 'color', 'aKind', 'aPivot']) g.deleteAttribute(k);
  g.setIndex(null);
  g.dispose();
};

export const hasModel = (id: string): boolean => id in M;
