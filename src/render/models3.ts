import { TorusGeometry } from 'three';
import { PART } from './builder';
import type { Builder } from './builder';
import type { Make, Man } from './models';

const { head, armL, armR, spin, float, sway, wing } = PART;

interface Kit {
  man: (b: Builder, o: Man) => number;
  egg: (b: Builder, k: number, shell: number, o?: { moss?: boolean }) => void;
}

const ring = (r: number, t: number): TorusGeometry => new TorusGeometry(r, t, 8, 22);
const holes = (b: Builder, list: [number, number, number, number][], c = 0xc99a1e): void => {
  for (const [x, y, z, r] of list) b.ball(r, c, x, y, z, { s: [1, 1, 0.4], seg: 6 });
};
const pug = (b: Builder, skin: number, y: number, k = 1): void => {
  b.ball(0.3 * k, skin, 0, y, 0, { part: head, s: [1.1, 0.95, 0.9], seg: 8 });
  b.ball(0.16 * k, 0x4a3a4a, 0, y - 0.07 * k, 0.24 * k, { part: head, s: [1.2, 0.8, 0.6] });
  b.ball(0.07 * k, 0xf0a0b0, 0, y - 0.02 * k, 0.34 * k, { part: head, s: [1.4, 1, 0.5], seg: 6 });
  b.eyes(0.13 * k, y + 0.08 * k, 0.22 * k, 0.07 * k, { sad: 0.4, lid: skin });
  for (const s of [-1, 1]) b.cone(0.1 * k, 0.2 * k, 0x4a3a4a, s * 0.24 * k, y + 0.24 * k, 0.02, { part: head, rz: -s * 0.9, seg: 4 });
};

export const draftModels = ({ man, egg }: Kit): Record<string, Make> => ({
  myasochka(b) {
    const c = 0xe6cda2;
    for (const s of [-1, 1]) b.ball(0.18, 0xd9bb8a, s * 0.3, 0.13, 0.14, { part: s < 0 ? PART.legL : PART.legR, piv: [s * 0.3, 0.4, 0], s: [1, 0.75, 1.3], seg: 7 });
    b.ball(0.66, c, 0, 0.62, -0.04, { s: [1.05, 0.86, 1], seg: 11 });
    b.ball(0.44, 0xeed9b4, 0, 0.98, 0.1, { s: [1.12, 0.78, 0.95], seg: 10 });
    b.ball(0.3, 0xf3e2c2, 0, 0.52, 0.44, { s: [1.3, 1, 0.55], seg: 9 });
    for (const s of [-1, 1]) {
      b.ball(0.085, 0xffffff, s * 0.17, 1.02, 0.45, { seg: 7 });
      b.ball(0.045, 0x2a1d1a, s * 0.17, 0.99, 0.515, { seg: 5 });
      b.ball(0.11, 0xdcc092, s * 0.17, 1.075, 0.45, { s: [1.15, 0.72, 1], seg: 7 });
      b.ball(0.07, 0xf0a890, s * 0.3, 0.9, 0.4, { s: [1.2, 0.7, 0.5], seg: 6 });
      b.ball(0.15, 0xdcc092, s * 0.64, 0.6, 0.12, { part: s < 0 ? armL : armR, piv: [s * 0.55, 0.75, 0], s: [0.8, 1.4, 0.9], seg: 7 });
      b.box(0.09, 0.03, 0.04, 0x7a4a34, s * 0.09, 0.855, 0.52, { rz: s * 0.45 });
    }
    b.box(0.14, 0.03, 0.04, 0x7a4a34, 0, 0.835, 0.53);
    for (const s of [-1, 1]) b.cone(0.11, 0.2, 0xd8404a, s * 0.12, 1.36, 0.06, { rz: s * 1.57, seg: 5 });
    b.ball(0.05, 0xffe0a0, 0, 1.36, 0.08, { seg: 5 });
    b.cyl(0.67, 0.68, 0.08, 0xffffff, 0, 0.36, -0.02, { team: true, seg: 11 });
  },
  parmezanna(b) {
    b.cone(0.48, 0.86, 0xf6cf45, 0, 0.44, 0, { seg: 10 });
    b.cyl(0.5, 0.52, 0.09, 0xfff2c4, 0, 0.06, 0, { seg: 10 });
    holes(b, [[0.2, 0.32, 0.33, 0.08], [-0.24, 0.24, 0.35, 0.09], [0.02, 0.56, 0.22, 0.06]]);
    b.cyl(0.15, 0.22, 0.3, 0xffe27a, 0, 0.92, 0, { seg: 8 });
    b.cyl(0.255, 0.27, 0.07, 0xffffff, 0, 0.78, 0, { team: true, seg: 9 });
    b.ball(0.23, 0xffe9a0, 0, 1.24, 0, { part: head, seg: 9 });
    b.dome(0.26, 0xd9912a, 0, 1.25, -0.04, { part: head, seg: 9 });
    for (const s of [-1, 1]) b.ball(0.13, 0xd9912a, s * 0.23, 1.14, -0.05, { part: head, s: [0.8, 1.5, 0.8] });
    b.eyes(0.085, 1.24, 0.18, 0.055, {});
    b.ball(0.035, 0xd8404a, 0, 1.13, 0.21, { part: head, s: [1.6, 0.7, 0.6], seg: 5 });
    b.cyl(0.16, 0.13, 0.08, 0xf0c14a, 0, 1.5, 0, { part: head, glow: true, seg: 8 });
    for (let i = 0; i < 5; i++) b.cone(0.045, 0.14, 0xffe27a, Math.sin(i * 1.257) * 0.13, 1.6, Math.cos(i * 1.257) * 0.13, { part: head, glow: true, seg: 4 });
    b.arms(0xffe9a0, 0.23, 0.96, 0.36, 0.05);
    b.cone(0.13, 0.2, 0xffd23f, 0.31, 0.6, 0.12, { part: armR, piv: [0.23, 0.96, 0], rx: 1.2, seg: 3 });
  },
  syrok(b) {
    b.legs(0xc98f1f, 0.12, 0.18, 0.06);
    b.box(0.5, 0.5, 0.4, 0xffd95a, 0, 0.45, 0);
    b.box(0.54, 0.1, 0.44, 0xffffff, 0, 0.3, 0, { team: true });
    holes(b, [[0.16, 0.6, 0.2, 0.05], [-0.18, 0.4, 0.2, 0.06]]);
    b.eyes(0.1, 0.54, 0.2, 0.06, { part: 0 });
    b.box(0.12, 0.025, 0.04, 0x7a4a00, 0, 0.42, 0.21);
    b.arms(0xe0ad1c, 0.28, 0.5, 0.26, 0.045);
    b.dome(0.24, 0x8a2f4a, 0, 0.7, 0, { s: [1.1, 0.7, 1] });
    b.cone(0.04, 0.3, 0xffffff, 0.16, 0.92, -0.04, { rz: -0.5, seg: 4 });
  },
  terka(b) {
    b.legs(0x6a6f78, 0.12, 0.26, 0.06);
    b.cyl(0.18, 0.3, 0.8, 0xc4ccd4, 0, 0.66, 0, { seg: 4, ry: 0.785 });
    for (let i = 0; i < 6; i++) b.box(0.07, 0.03, 0.04, 0x6a7078, -0.1 + (i % 2) * 0.2, 0.4 + Math.floor(i / 2) * 0.12, 0.23 - Math.floor(i / 2) * 0.02);
    b.cyl(0.31, 0.32, 0.07, 0xffffff, 0, 0.3, 0, { team: true, seg: 4, ry: 0.785 });
    b.eyes(0.08, 0.86, 0.17, 0.06, { part: 0, sad: -0.25, lid: 0x8f979f });
    b.arms(0x8f979f, 0.26, 0.76, 0.34, 0.045);
    b.raw(ring(0.13, 0.03), 0x5a4632, 0, 1.18, 0);
    b.box(0.16, 0.1, 0.1, 0xffd23f, 0.3, 0.4, 0.12, { part: armR, piv: [0.26, 0.76, 0] });
  },
  koleso(b) {
    b.cyl(0.62, 0.62, 0.42, 0xd9912a, 0, 0.64, 0, { rz: 1.57, part: spin, piv: [0, 0.64, 0], seg: 12 });
    b.cyl(0.55, 0.55, 0.46, 0xffdf6b, 0, 0.64, 0, { rz: 1.57, part: spin, piv: [0, 0.64, 0], seg: 12 });
    b.cyl(0.64, 0.64, 0.1, 0xffffff, 0, 0.64, 0, { rz: 1.57, team: true, seg: 12 });
    for (const s of [-1, 1]) b.ball(0.12, 0xc99a1e, s * 0.22, 0.86, 0.14, { s: [0.3, 1, 1], seg: 6 });
    b.eyes(0.13, 0.9, 0.56, 0.09, { part: 0, sad: -0.4, lid: 0xb8860f });
    b.box(0.2, 0.05, 0.05, 0x7a4a00, 0, 0.68, 0.63);
  },
  podmast(b) {
    const y = man(b, { skin: 0xe8c69c, coat: 0xf4efe2, pants: 0x7a6a5a, w: 0.92, h: 0.9 });
    b.cyl(0.2, 0.18, 0.18, 0xffffff, 0, y + 0.23, 0, { part: head, seg: 8 });
    b.box(0.3, 0.34, 0.04, 0xf2c230, 0, 0.52, 0.24);
    b.cyl(0.13, 0.1, 0.2, 0xd9dde2, 0.33, 0.44, 0.1, { part: armR, piv: [0.27, 0.8, 0] });
    b.cyl(0.115, 0.115, 0.03, 0xffffff, 0.33, 0.55, 0.1, { part: armR, piv: [0.27, 0.8, 0] });
  },
  valentin(b) {
    const c = 0xf0c0a4;
    for (const [x, z] of [[-0.15, 0.2], [0.15, 0.2], [-0.15, -0.22], [0.15, -0.22]]) b.cyl(0.055, 0.06, 0.28, c, x, 0.14, z, { part: x * z > 0 ? PART.legL : PART.legR, piv: [x, 0.3, z], seg: 5 });
    b.ball(0.28, c, 0, 0.42, -0.02, { s: [0.9, 0.85, 1.35], seg: 8 });
    for (let i = 0; i < 3; i++) b.raw(ring(0.2, 0.018), 0xd99c80, 0, 0.44, -0.2 + i * 0.14);
    b.ball(0.23, c, 0, 0.74, 0.28, { part: head, seg: 8 });
    for (const s of [-1, 1]) b.cone(0.11, 0.32, c, s * 0.17, 1.0, 0.24, { rz: -s * 0.35, part: head, seg: 4 });
    b.eyes(0.095, 0.78, 0.46, 0.065, { sad: 0.15, lid: 0xd99c80, c: 0xd9f0a0 });
    b.ball(0.03, 0xd8708a, 0, 0.69, 0.51, { part: head, seg: 4 });
    b.cyl(0.19, 0.22, 0.09, 0xffffff, 0, 0.56, 0.2, { team: true });
    b.ball(0.06, 0xffd23f, 0, 0.5, 0.37, { glow: true, seg: 6 });
    b.cyl(0.03, 0.04, 0.5, c, 0, 0.66, -0.46, { rx: -0.5, part: sway, piv: [0, 0, 0], seg: 4 });
  },
  chenya(b) {
    const y = man(b, { skin: 0xd2a37c, coat: 0x6a7048, pants: 0x4a3a2a, w: 1.05, h: 0.95, sad: 0.2 });
    b.cone(0.17, 0.34, 0xe9e4d6, 0, y - 0.24, 0.13, { part: head, rx: 3.3, seg: 6 });
    b.ball(0.07, 0xd87a5a, 0, y - 0.01, 0.21, { part: head, seg: 6 });
    b.dome(0.23, 0x5a4a36, 0, y + 0.06, -0.01, { part: head, s: [1.1, 0.8, 1.1] });
    b.cyl(0.03, 0.03, 0.95, 0x8a6a44, 0.35, 0.62, 0.18, { part: armR, piv: [0.3, 0.85, 0], seg: 5 });
    b.box(0.24, 0.3, 0.04, 0x9aa0a8, 0.35, 0.12, 0.18, { part: armR, piv: [0.3, 0.85, 0] });
  },
  zhulya(b) {
    b.legs(0x6a4a7a, 0.17, 0.2, 0.09);
    b.ball(0.42, 0x8a5a4a, 0, 0.5, 0, { s: [1, 0.95, 0.92], seg: 9 });
    for (const [x, y] of [[-0.2, 0.6], [0.12, 0.4], [0.2, 0.68], [-0.08, 0.32]]) b.box(0.12, 0.12, 0.03, 0xc98a5a, x, y, 0.37);
    b.cyl(0.42, 0.43, 0.07, 0xffffff, 0, 0.3, 0, { team: true, seg: 9 });
    pug(b, 0x9a72b0, 0.98);
    b.dome(0.35, 0xc23b52, 0, 1.02, -0.05, { part: head, s: [1.05, 0.85, 0.95], seg: 9 });
    for (const [x, y, z] of [[0.15, 1.24, 0.12], [-0.18, 1.2, 0.1], [0, 1.3, -0.05]]) b.ball(0.04, 0xfff0c4, x, y, z, { part: head, seg: 5 });
    b.cone(0.08, 0.18, 0xc23b52, 0, 0.72, 0.28, { rx: 2.6, seg: 4 });
    b.arms(0x8a5a4a, 0.4, 0.68, 0.3, 0.075);
    b.cyl(0.02, 0.02, 0.4, 0x8a6a44, 0.44, 0.46, 0.16, { part: armR, piv: [0.4, 0.68, 0], rx: 0.4 });
  },
  pchelisey(b) {
    b.ball(0.26, 0xf6c945, 0, 0.72, 0, { part: float, s: [0.95, 0.95, 1.25], seg: 8 });
    for (const z of [-0.14, 0.06]) b.cyl(0.255, 0.255, 0.08, 0x3a2a1c, 0, 0.72, z, { part: float, rx: 1.57, seg: 8 });
    b.ball(0.2, 0xffdf8a, 0, 0.88, 0.3, { part: float, seg: 8 });
    b.eyes(0.08, 0.92, 0.45, 0.055, { part: float });
    b.dome(0.21, 0x7a4a2c, -0.04, 0.99, 0.28, { part: float, s: [1.25, 0.5, 1.1], rz: 0.18 });
    b.ball(0.03, 0x7a4a2c, -0.05, 1.11, 0.28, { part: float, seg: 4 });
    for (const s of [-1, 1]) b.box(0.42, 0.02, 0.24, 0xe4f4ff, s * 0.32, 0.98, -0.05, { part: wing, piv: [s * 0.1, 0.94, 0] });
    b.box(0.26, 0.2, 0.12, 0x9a6a3c, 0.2, 0.5, 0.02, { part: float });
    b.box(0.16, 0.1, 0.13, 0xfffaf0, 0.2, 0.6, 0.02, { part: float });
    b.cyl(0.27, 0.27, 0.05, 0xffffff, 0, 0.72, -0.05, { part: float, rx: 1.57, team: true });
  },
  kareta(b) {
    b.cyl(0.6, 0.6, 1.1, 0xf2c230, 0, 1.05, 0, { rx: 1.57, seg: 10 });
    b.cyl(0.54, 0.54, 1.14, 0xffe58a, 0, 1.05, 0, { rx: 1.57, seg: 10 });
    holes(b, [[0.28, 1.28, 0.56, 0.1], [-0.3, 0.86, 0.56, 0.12]]);
    b.box(0.5, 0.5, 0.06, 0x5a2f3a, 0, 1.1, 0.56);
    b.box(0.06, 0.5, 0.5, 0x5a2f3a, 0.58, 1.1, 0);
    b.box(0.06, 0.5, 0.5, 0x5a2f3a, -0.58, 1.1, 0);
    for (const [x, z] of [[-0.6, 0.42], [0.6, 0.42], [-0.6, -0.42], [0.6, -0.42]]) b.cyl(0.32, 0.32, 0.12, 0xa8322a, x, 0.32, z, { rz: 1.57, part: spin, piv: [x, 0.32, z], seg: 9 });
    b.cyl(0.62, 0.62, 0.12, 0xffffff, 0, 1.05, -0.3, { rx: 1.57, team: true, seg: 10 });
    b.cone(0.12, 0.26, 0xffe27a, 0, 1.8, 0, { glow: true, seg: 5 });
  },
  polip(b) {
    b.cyl(0.14, 0.22, 0.34, 0xc97a9a, 0, 0.17, 0, { seg: 7 });
    b.ball(0.28, 0xe08fb0, 0, 0.5, 0, { part: float, seg: 8 });
    for (let i = 0; i < 6; i++) b.ball(0.08, 0xf4b8cc, Math.sin(i * 1.05) * 0.22, 0.72, Math.cos(i * 1.05) * 0.22, { part: float, seg: 5 });
    b.eyes(0.1, 0.52, 0.22, 0.07, { part: float });
    b.box(0.14, 0.025, 0.03, 0x7a2f4a, 0, 0.38, 0.27, { part: float });
  },

  grigoriy(b) {
    for (let i = 0; i < 5; i++) {
      b.ball(0.34 - i * 0.03, i % 2 ? 0x7f9a3a : 0x93b047, Math.sin(i * 0.9) * 0.1, 0.34, -0.1 - i * 0.36, { seg: 8 });
      for (const s of [-1, 1]) b.cyl(0.04, 0.05, 0.2, 0x5a4632, s * 0.24, 0.1, -0.1 - i * 0.36, { seg: 4 });
    }
    b.ball(0.36, 0x93b047, 0, 0.66, 0.12, { seg: 8 });
    b.ball(0.32, 0xe0b894, 0, 1.14, 0.2, { part: head, s: [0.95, 1.15, 0.9], seg: 9 });
    b.eyes(0.12, 1.22, 0.44, 0.065, { sad: 0.45, lid: 0x5a3a2a });
    b.ball(0.07, 0xd89a7a, 0, 1.1, 0.5, { part: head, seg: 6 });
    b.box(0.2, 0.03, 0.04, 0x6a2a2a, 0, 0.95, 0.46, { part: head });
    b.dome(0.3, 0x4a3424, 0, 1.3, 0.14, { part: head, s: [1, 0.55, 1] });
    for (const s of [-1, 1]) b.cyl(0.015, 0.015, 0.3, 0x5a4632, s * 0.12, 1.6, 0.2, { part: head, rz: -s * 0.4, seg: 4 });
  },
  evdokia(b) {
    const y = man(b, { skin: 0xd9b090, coat: 0x4a5a8a, pants: 0x3a2f4a, h: 1.1, hair: 0x5a3424, sad: -0.3 });
    b.cone(0.07, 0.6, 0x3fbf5a, 0.12, y + 0.42, -0.08, { part: head, rz: -0.35, s: [1, 1, 0.4], seg: 5, glow: true });
    b.cone(0.3, 0.44, 0x4a5a8a, 0, 0.36, 0, { seg: 8 });
    b.ball(0.2, 0xb89a6a, -0.3, 0.62, -0.2, { s: [1, 1.2, 0.9] });
  },
  zhvach(b) {
    b.box(0.48, 0.52, 0.28, 0xd8e4ea, 0, 0.42, 0, { part: float, rz: 0.06 });
    b.box(0.5, 0.16, 0.3, 0xe05a4a, 0, 0.36, 0, { part: float });
    for (const s of [-1, 1]) b.raw(ring(0.1, 0.025), 0xd8e4ea, s * 0.13, 0.76, 0, { part: float });
    b.box(0.4, 0.14, 0.06, 0x3a1420, 0, 0.36, 0.15, { part: float });
    for (let i = 0; i < 5; i++) b.cone(0.035, 0.09, 0xffffff, -0.15 + i * 0.075, 0.4, 0.18, { part: float, rx: 3.14, seg: 4 });
    b.eyes(0.1, 0.58, 0.14, 0.06, { part: float, sad: -0.5, lid: 0x9aa8b0 });
    b.legs(0x9aa8b0, 0.12, 0.16, 0.045);
  },
  osa(b) {
    b.raw(ring(0.2, 0.1), 0xd99a4a, 0, 0.7, -0.12, { part: float, rx: 0.4 });
    b.ball(0.15, 0x3a2a1c, 0, 0.76, 0.2, { part: float });
    b.eyes(0.07, 0.8, 0.31, 0.05, { part: float, c: 0xff8a6a, sad: -0.5, lid: 0x1c1410 });
    b.cone(0.05, 0.26, 0x2a1d14, 0, 0.62, -0.42, { part: float, rx: -1.8, seg: 4 });
    for (const s of [-1, 1]) b.box(0.32, 0.02, 0.15, 0xe4f4ff, s * 0.24, 0.92, 0.02, { part: wing, piv: [s * 0.06, 0.88, 0] });
    for (let i = 0; i < 3; i++) b.box(0.05, 0.05, 0.24, 0x3a2a1c, 0.2 - i * 0.2, 0.79, -0.12, { part: float });
  },
  sovyan(b) {
    for (const s of [-1, 1]) {
      b.cyl(0.03, 0.035, 1.3, 0xb08a4a, s * 0.12, 0.65, 0, { part: s < 0 ? PART.legL : PART.legR, piv: [s * 0.12, 1.3, 0], seg: 5 });
      b.box(0.16, 0.04, 0.24, 0xb08a4a, s * 0.12, 0.02, 0.05, { part: s < 0 ? PART.legL : PART.legR, piv: [s * 0.12, 1.3, 0] });
    }
    b.ball(0.4, 0x6a5a7a, 0, 1.6, 0, { part: head, s: [1.1, 0.95, 0.9], seg: 9 });
    for (const s of [-1, 1]) {
      b.cyl(0.17, 0.17, 0.05, 0xe9dcc0, s * 0.18, 1.66, 0.33, { part: head, rx: 1.57, seg: 9 });
      b.ball(0.12, 0xffc83a, s * 0.18, 1.66, 0.36, { part: head, glow: true, s: [1, 1, 0.5] });
      b.ball(0.055, 0x15121c, s * 0.18, 1.66, 0.43, { part: head, seg: 5 });
      b.cone(0.1, 0.26, 0x6a5a7a, s * 0.28, 1.98, 0, { part: head, rz: -s * 0.4, seg: 4 });
    }
    b.cone(0.06, 0.16, 0xd9912a, 0, 1.52, 0.42, { part: head, rx: 2.4, seg: 4 });
  },
  kukush(b) {
    b.ball(0.24, 0x7a8aa4, 0, 0.72, 0, { part: float, s: [0.9, 0.85, 1.4], seg: 8 });
    b.ball(0.18, 0x8fa0b8, 0, 0.94, 0.26, { part: float });
    b.eyes(0.08, 0.98, 0.38, 0.05, { part: float });
    b.cone(0.05, 0.24, 0xe0a03a, 0, 0.92, 0.52, { part: float, rx: 1.57, seg: 4 });
    b.cone(0.04, 0.2, 0xe0a03a, 0, 0.84, 0.48, { part: float, rx: 2, seg: 4 });
    for (const s of [-1, 1]) b.box(0.5, 0.03, 0.26, 0x5a6a84, s * 0.38, 0.82, -0.05, { part: wing, piv: [s * 0.14, 0.8, 0] });
    b.box(0.16, 0.03, 0.4, 0x5a6a84, 0, 0.7, -0.46, { part: float });
  },
  zaplut(b) {
    const y = man(b, { skin: 0xb9b3a8, coat: 0x7a8288, pants: 0x565c62, sad: 0.7, hair: 0x6a6a68 });
    for (const [x, z, r] of [[0.2, 0.1, 0.2], [-0.22, -0.05, 0.22], [0, -0.22, 0.2]]) b.ball(r, 0xc4ced2, x, 0.14, z, { s: [1, 0.5, 1], part: float, seg: 6 });
    b.ball(0.14, 0xd0dade, 0.1, y + 0.3, 0, { part: float, s: [1.4, 0.6, 1], seg: 6 });
  },
  yazva(b) {
    for (const [x, y, z, r] of [[0, 0.8, 0, 0.3], [-0.24, 0.7, 0, 0.2], [0.24, 0.72, -0.04, 0.2], [0.04, 0.5, -0.1, 0.17], [0.1, 0.32, -0.16, 0.1]]) b.ball(r, 0xc2cf9a, x, y, z, { part: float, seg: 7 });
    b.box(0.34, 0.1, 0.06, 0x3a4420, 0, 0.7, 0.27, { part: float, rz: -0.12 });
    b.eyes(0.11, 0.9, 0.22, 0.06, { part: float, c: 0xe9f59a, sad: -0.6, lid: 0x7a8a4a });
  },
  tumbig(b) {
    for (const [x, y, z, r] of [[0, 0.6, 0, 0.6], [-0.4, 0.5, 0.1, 0.36], [0.42, 0.52, 0.06, 0.38], [0, 1.2, 0, 0.48], [0.1, 1.7, 0, 0.32], [-0.1, 0.4, -0.4, 0.4]]) b.ball(r, 0xaab4b8, x, y, z, { part: float, seg: 8 });
    b.eyes(0.17, 1.34, 0.4, 0.1, { part: float, c: 0xdff0a0, sad: -0.3, lid: 0x7f8a8e });
    b.box(0.4, 0.07, 0.06, 0x4a5458, 0, 1.06, 0.45, { part: float });
    for (const s of [-1, 1]) b.ball(0.2, 0xaab4b8, s * 0.72, 0.8, 0.16, { part: s < 0 ? armL : armR, piv: [s * 0.4, 1.2, 0], s: [0.8, 1.7, 0.8] });
  },
  mops(b) {
    b.legs(0xb07a6a, 0.17, 0.22, 0.09);
    b.ball(0.38, 0xd99a86, 0, 0.52, 0, { s: [1.05, 0.95, 0.95], seg: 9 });
    b.box(0.5, 0.36, 0.1, 0x3f5a8a, 0, 0.44, 0.31);
    pug(b, 0xe0a592, 0.98);
    b.cyl(0.39, 0.4, 0.07, 0xffffff, 0, 0.32, 0, { team: true, seg: 9 });
    b.raw(ring(0.11, 0.03), 0x9aa0a8, 0.13, 1.2, 0.16, { part: head });
    b.raw(ring(0.11, 0.03), 0x9aa0a8, -0.13, 1.2, 0.16, { part: head });
    b.arms(0xd99a86, 0.38, 0.7, 0.32, 0.07);
    b.box(0.07, 0.5, 0.05, 0xb8c0c8, 0.44, 0.42, 0.18, { part: armR, piv: [0.38, 0.7, 0] });
    b.box(0.2, 0.1, 0.06, 0xb8c0c8, 0.44, 0.18, 0.18, { part: armR, piv: [0.38, 0.7, 0] });
  },
  iskra(b) {
    b.cone(0.2, 0.52, 0xff7a2a, 0, 0.42, 0, { part: float, glow: true, seg: 6 });
    b.cone(0.12, 0.36, 0xffe27a, 0, 0.36, 0.06, { part: float, glow: true, seg: 6 });
    b.ball(0.18, 0xff5a1f, 0, 0.24, 0, { part: float, glow: true });
    b.eyes(0.07, 0.32, 0.15, 0.045, { part: float });
  },
  pechkoed(b) {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4;
      const r = i < 6 ? 0.5 : 0.3;
      const y = i < 6 ? 0.46 : 1.2;
      b.ball(0.36, i % 2 ? 0xe08fb0 : 0xc97a9a, Math.sin(a) * r, y + (i % 3) * 0.1, Math.cos(a) * r, { part: i % 2 ? float : 0, seg: 7 });
    }
    b.ball(0.5, 0xd4809f, 0, 1.75, 0.1, { part: head, seg: 9 });
    for (let i = 0; i < 3; i++) b.eyes(0.14 + i * 0.1, 1.95 - i * 0.18, 0.54 - i * 0.07, 0.08, {});
    b.box(0.5, 0.18, 0.08, 0x5a1a34, 0, 1.46, 0.52, { part: head });
    for (let i = 0; i < 5; i++) b.box(0.07, 0.07, 0.05, 0xffffff, -0.2 + i * 0.1, 1.52, 0.57, { part: head });
    for (const s of [-1, 1]) b.ball(0.24, 0xe08fb0, s * 0.85, 1, 0.1, { part: s < 0 ? armL : armR, piv: [s * 0.5, 1.4, 0], s: [0.8, 1.6, 0.8] });
  },
  evlamp(b) {
    b.legs(0x3a342c, 0.17, 0.62, 0.1);
    b.cyl(0.32, 0.46, 1, 0x5a5240, 0, 1, 0, { seg: 9 });
    b.box(0.1, 0.96, 0.06, 0x3a342c, 0, 1, 0.42, { rx: -0.13 });
    for (let i = 0; i < 3; i++) b.ball(0.045, 0xb6e04a, 0.12, 0.72 + i * 0.26, 0.44 - i * 0.05, { seg: 5, glow: true });
    b.cyl(0.24, 0.36, 0.16, 0x4a4334, 0, 1.52, 0, { seg: 8 });
    b.ball(0.32, 0xcdbb9a, 0, 1.86, 0.02, { part: head, s: [0.92, 1.15, 0.95], seg: 10 });
    for (const s of [-1, 1]) {
      b.ball(0.11, 0x4a3a34, s * 0.13, 1.9, 0.25, { part: head, s: [1, 0.85, 0.6] });
      b.ball(0.045, 0xd6ff5a, s * 0.13, 1.89, 0.325, { part: head, glow: true, seg: 5 });
      b.box(0.17, 0.035, 0.05, 0x6a5a48, s * 0.13, 2.02, 0.28, { part: head, rz: s * 0.25 });
      b.box(0.1, 0.03, 0.05, 0x4a1a24, s * 0.12, 1.68, 0.29, { part: head, rz: s * 0.5 });
    }
    b.box(0.26, 0.05, 0.05, 0x4a1a24, 0, 1.655, 0.31, { part: head });
    b.ball(0.06, 0xc0a07a, 0, 1.8, 0.35, { part: head, s: [0.8, 1.4, 0.8], seg: 5 });
    b.arms(0x5a5240, 0.4, 1.44, 0.78, 0.09);
    for (const [x, z, r] of [[0.4, 0.2, 0.26], [-0.42, 0.05, 0.3], [0.05, -0.42, 0.3]]) b.ball(r, 0xb4c08a, x, 0.12, z, { s: [1, 0.45, 1], part: float, seg: 7 });
  },
  arhiv(b) {
    b.cyl(0.28, 0.34, 0.72, 0xe0cfae, 0, 0.4, 0, { seg: 9 });
    b.dome(0.72, 0x6e4a2c, 0, 1.18, -0.08, { s: [1, 0.55, 1], seg: 10 });
    b.cyl(0.7, 0.34, 0.1, 0xc9b088, 0, 1.15, -0.08, { seg: 10 });
    b.ball(0.25, 0xe9d8b6, 0, 0.84, 0.08, { seg: 8 });
    b.eyes(0.1, 0.9, 0.28, 0.06, { part: 0, sad: 0.6, lid: 0xcab58c });
    b.ball(0.1, 0xd8402e, 0, 0.8, 0.35, { seg: 7 });
    b.cone(0.22, 0.6, 0xf4f1e6, 0, 0.5, 0.24, { rx: 3.3, seg: 7 });
    b.box(0.3, 0.36, 0.1, 0x7a2f3a, -0.36, 0.42, 0.14, { rz: 0.2 });
    b.box(0.26, 0.32, 0.11, 0xfff6dc, -0.35, 0.42, 0.15, { rz: 0.2 });
  },
  rimma(b) {
    const c = 0xf4f0e6;
    for (const [x, z] of [[-0.14, 0.22], [0.14, 0.22], [-0.14, -0.26], [0.14, -0.26]]) b.cyl(0.04, 0.05, 0.36, c, x, 0.18, z, { part: x * z > 0 ? PART.legL : PART.legR, piv: [x, 0.36, z], seg: 5 });
    b.cyl(0.05, 0.05, 0.7, c, 0, 0.52, -0.02, { rx: 1.57, seg: 5 });
    for (let i = 0; i < 4; i++) b.raw(ring(0.17, 0.028), 0xd9d2c0, 0, 0.46, -0.22 + i * 0.14);
    b.ball(0.22, c, 0, 0.86, 0.32, { part: head, s: [1, 0.95, 1], seg: 8 });
    for (const s of [-1, 1]) {
      b.cone(0.09, 0.3, c, s * 0.15, 1.12, 0.28, { rz: -s * 0.25, part: head, seg: 4 });
      b.ball(0.07, 0x1f1a28, s * 0.09, 0.9, 0.49, { part: head, seg: 6 });
      b.ball(0.028, 0x8fe0ff, s * 0.09, 0.9, 0.55, { part: head, glow: true, seg: 4 });
    }
    b.box(0.12, 0.03, 0.03, 0x1f1a28, 0, 0.76, 0.52, { part: head });
    b.cyl(0.02, 0.035, 0.6, c, 0, 0.78, -0.48, { rx: -0.5, part: sway, piv: [0, 0, 0], seg: 4 });
  },
  efros(b) {
    b.cone(0.55, 0.9, 0xd8402e, 0, 0.45, 0, { seg: 9, part: sway, piv: [0, 0, 0] });
    for (let i = 0; i < 7; i++) b.cone(0.12, 0.3, 0xffb03a, Math.sin(i * 0.9) * 0.46, 0.14, Math.cos(i * 0.9) * 0.46, { seg: 4, glow: true });
    b.cyl(0.15, 0.2, 0.4, 0xa02f3a, 0, 1.02, 0);
    b.ball(0.2, 0xe9c3a0, 0, 1.42, 0, { part: head, seg: 8 });
    b.ball(0.18, 0x3a2a34, 0, 1.62, -0.06, { part: head });
    b.eyes(0.08, 1.45, 0.16, 0.05, { sad: 0.2, lid: 0x7a4a6a });
    b.box(0.1, 0.03, 0.04, 0xd8202a, 0, 1.33, 0.18, { part: head });
    for (const s of [-1, 1]) b.cyl(0.045, 0.045, 0.56, 0xe9c3a0, s * 0.36, 1.36, 0, { rz: -s * 0.9, part: s < 0 ? armL : armR, piv: [s * 0.16, 1.18, 0], seg: 5 });
  },
  mishen(b) {
    b.cone(0.44, 1.3, 0x6b4a34, 0, 0.65, 0, { seg: 9 });
    b.cyl(0.12, 0.3, 0.3, 0x5a3c2a, 0, 1.3, 0);
    b.ball(0.3, 0x7fb06a, 0, 1.62, 0.02, { part: head, s: [0.95, 1.2, 0.95], seg: 10 });
    b.dome(0.34, 0x5a3c2a, 0, 1.66, -0.08, { part: head, s: [1, 1.05, 0.9] });
    for (const [r, c, z] of [[0.13, 0xffffff, 0.27], [0.09, 0xd8402e, 0.285], [0.045, 0xffffff, 0.3]] as const) b.cyl(r, r, 0.03, c, 0, 1.8, z, { part: head, rx: 1.35, seg: 10 });
    b.eyes(0.11, 1.62, 0.27, 0.055, { sad: 0.5, lid: 0x5f8a4e });
    b.cone(0.12, 0.44, 0xdfe8d0, 0, 1.28, 0.24, { part: head, rx: 3.25, seg: 6 });
    b.arms(0x6b4a34, 0.32, 1.22, 0.5, 0.08);
    b.cyl(0.03, 0.035, 1.9, 0x8a6a44, 0.46, 0.95, 0.16, { part: armR, piv: [0.32, 1.22, 0], seg: 5 });
    b.ball(0.09, 0xffe27a, 0.46, 1.94, 0.16, { part: armR, piv: [0.32, 1.22, 0], glow: true, seg: 6 });
  },
  ona(b) {
    b.ball(0.9, 0xf4f3ee, 0, 1.1, 0, { part: float, seg: 14 });
    for (const [x, y, r] of [[0.5, 1.5, 0.14], [-0.55, 0.8, 0.17], [0.4, 0.62, 0.1]]) b.ball(r, 0xd9dbe2, x, y, 0.62, { part: float, s: [1, 1, 0.4] });
    b.eyes(0.28, 1.28, 0.78, 0.15, { part: float, pupil: 0x3f7fd0, sad: 0.35, lid: 0xd9dbe2 });
    b.cone(0.11, 0.7, 0xf4f3ee, 0, 1.06, 1.12, { part: float, rx: 1.57, seg: 7 });
    b.ball(0.17, 0x8a4fb0, 0, 0.72, 0.76, { part: float, s: [1.5, 0.5, 0.5] });
  },
  petka(b) {
    const y = man(b, { skin: 0xf0cda4, coat: 0xc9853a, pants: 0x4a5a6a, w: 0.85, h: 0.85, hair: 0xd9a441 });
    b.cyl(0.22, 0.24, 0.08, 0x3f6a8a, 0, y + 0.16, 0, { part: head });
    b.cyl(0.05, 0.05, 0.7, 0xd9a050, 0.3, 0.5, 0.1, { rz: 0.4, seg: 6 });
  },

  dvor(b) {
    b.box(3, 1.5, 2.4, 0xf3e6c4, 0, 0.75, -0.2);
    for (const x of [-1.4, 0, 1.4]) b.box(0.16, 1.6, 2.5, 0x7a4f2e, x, 0.8, -0.2);
    b.cyl(1.3, 1.3, 3.3, 0xf2c230, 0, 1.6, -0.2, { rz: 1.57, seg: 12, s: [0.8, 1, 1] });
    for (const [x, z, r] of [[-0.9, 0.6, 0.18], [0.3, 0.7, 0.24], [1.1, 0.5, 0.15]]) b.ball(r, 0xc99a1e, x, 2.24, z, { s: [1, 0.7, 1] });
    b.box(0.9, 1.1, 0.12, 0x5a3424, 0, 0.55, 1.04);
    b.cyl(0.45, 0.45, 0.5, 0xd9dde2, 1.25, 0.3, 1.3, { seg: 9 });
    b.cyl(0.4, 0.4, 0.06, 0xffffff, 1.25, 0.56, 1.3, { seg: 9 });
    b.box(3.06, 0.16, 2.46, 0xffffff, 0, 1.34, -0.2, { team: true });
    b.cyl(0.05, 0.05, 1, 0x7a4f2e, 0, 3.1, -0.2, { seg: 4 });
    b.box(0.6, 0.36, 0.04, 0xffffff, 0.32, 3.4, -0.2, { team: true, part: sway, piv: [0, 3.4, 0] });
  },
  pogreb(b) {
    b.dome(0.9, 0x7a8a4a, 0, 0, 0, { s: [1, 0.9, 1], seg: 9 });
    b.box(0.7, 0.8, 0.3, 0x6b4a2e, 0, 0.4, 0.76);
    b.box(0.5, 0.64, 0.1, 0x3a2418, 0, 0.34, 0.92);
    for (const x of [-0.5, 0.52]) b.cyl(0.2, 0.2, 0.18, 0xffd95a, x, 0.12, 0.88, { seg: 8 });
    b.box(0.74, 0.1, 0.34, 0xffffff, 0, 0.84, 0.76, { team: true });
  },
  podium(b) {
    b.cyl(0.95, 1, 0.3, 0x9a6a3c, 0, 0.15, 0, { seg: 10 });
    b.cyl(0.7, 0.8, 0.2, 0xd8404a, 0, 0.4, 0, { seg: 10 });
    for (const s of [-1, 1]) b.cyl(0.05, 0.06, 1.3, 0xf0c14a, s * 0.66, 0.95, -0.3, { seg: 6 });
    b.box(1.5, 0.36, 0.06, 0xffffff, 0, 1.5, -0.3, { team: true });
    b.cyl(0.18, 0.14, 0.12, 0xf0c14a, 0, 0.62, 0, { glow: true, seg: 8 });
  },
  syrnya(b) {
    b.box(2.2, 1.2, 1.8, 0xf3e6c4, 0, 0.6, -0.1);
    b.cone(1.8, 1.1, 0xd9912a, 0, 1.75, -0.1, { seg: 4, ry: 0.785 });
    b.cyl(0.5, 0.42, 0.7, 0xc4ccd4, 0.62, 0.4, 0.98, { seg: 10 });
    b.cyl(0.44, 0.44, 0.06, 0xffffff, 0.62, 0.76, 0.98, { seg: 10 });
    b.box(0.6, 0.9, 0.1, 0x5a3424, -0.5, 0.45, 0.84);
    b.box(2.26, 0.13, 1.86, 0xffffff, 0, 1.12, -0.1, { team: true });
    b.cyl(0.16, 0.18, 0.7, 0x8a5a4a, -0.7, 2, -0.4, { seg: 6 });
    b.ball(0.2, 0xf4f1e6, -0.7, 2.5, -0.4, { part: float, seg: 6 });
  },
  katalnya(b) {
    b.box(2.4, 0.7, 2, 0x8a6a44, 0, 0.35, -0.1);
    b.box(1.1, 0.16, 2.2, 0xc9a35c, 0, 0.7, 0.2, { rx: 0.32 });
    b.cyl(0.55, 0.55, 0.36, 0xffd95a, 0, 1.5, -0.5, { rz: 1.57, seg: 12 });
    b.cyl(0.42, 0.42, 0.36, 0xffd95a, 0.95, 1.1, 0.3, { rz: 1.57, seg: 12 });
    for (const s of [-1, 1]) b.cyl(0.08, 0.1, 1.9, 0x6b4a2e, s * 1.08, 0.95, -0.9, { seg: 5 });
    b.box(2.4, 0.2, 0.2, 0x6b4a2e, 0, 1.9, -0.9);
    b.box(2.46, 0.13, 2.06, 0xffffff, 0, 0.62, -0.1, { team: true });
  },
  raklet(b) {
    b.cyl(0.6, 0.8, 1, 0x8a5a4a, 0, 0.5, 0, { seg: 8 });
    b.cyl(0.62, 0.62, 0.14, 0xffffff, 0, 1, 0, { team: true, seg: 8 });
    b.cyl(0.5, 0.4, 0.5, 0x4a4452, 0, 1.3, 0, { seg: 9 });
    b.cyl(0.44, 0.44, 0.06, 0xffd23f, 0, 1.56, 0, { glow: true, seg: 9 });
    b.cyl(0.08, 0.1, 0.5, 0x4a4452, 0, 1.36, 0.56, { rx: 1.2, seg: 6 });
    b.ball(0.1, 0xffd23f, 0, 1.2, 0.78, { glow: true, s: [1, 1.5, 1], seg: 6 });
  },
  lampa(b) {
    b.cyl(0.06, 0.1, 1.5, 0x5a4632, 0, 0.75, 0, { seg: 5 });
    b.box(0.36, 0.42, 0.36, 0x3a3540, 0, 1.66, 0);
    b.box(0.28, 0.32, 0.4, 0xffd98a, 0, 1.66, 0, { glow: true });
    b.box(0.4, 0.32, 0.28, 0xffd98a, 0, 1.66, 0, { glow: true });
    b.cone(0.32, 0.24, 0x3a3540, 0, 1.98, 0, { seg: 4, ry: 0.785 });
    b.cyl(0.14, 0.16, 0.1, 0xffffff, 0, 0.5, 0, { team: true });
  },
  gryadka(b) {
    b.box(1.8, 0.26, 1.6, 0x6b4a34, 0, 0.12, 0);
    for (let i = 0; i < 3; i++) b.box(1.7, 0.12, 0.3, 0x7d5a40, 0, 0.28, -0.5 + i * 0.5);
    for (let i = 0; i < 9; i++) {
      const x = -0.6 + (i % 3) * 0.6;
      const z = -0.5 + Math.floor(i / 3) * 0.5;
      b.ball(0.13, 0xff9a4a, x, 0.38, z, { s: [0.9, 0.7, 1.4], seg: 6 });
      for (let k = 0; k < 3; k++) b.cone(0.03, 0.26, 0x4a9a3a, x - 0.05 + k * 0.05, 0.56, z - 0.08, { seg: 3, part: sway, piv: [0, 0, 0] });
    }
  },
  izba(b) {
    b.box(2.8, 1.4, 2.4, 0x8a5f3a, 0, 0.7, 0);
    for (let i = 0; i < 4; i++) b.box(2.9, 0.07, 2.5, 0x6b4a2e, 0, 0.3 + i * 0.32, 0);
    b.cone(2.15, 1.4, 0xb98f52, 0, 2.1, 0, { seg: 4, ry: 0.785 });
    for (const s of [-1, 1]) b.box(0.24, 0.5, 0.07, 0x9a4a3a, 0.6 + s * 0.46, 0.85, 1.25);
    b.box(0.6, 1, 0.1, 0x4a2f1c, -0.6, 0.5, 1.24);
    b.box(0.6, 0.5, 0.08, 0xffe0a0, 0.6, 0.85, 1.24, { glow: true });
    b.box(0.66, 0.06, 0.1, 0xffffff, 0.6, 0.85, 1.26);
    b.box(0.4, 1.1, 0.4, 0xb05a44, 0.8, 2.6, -0.4);
    b.ball(0.22, 0xf4f1e6, 0.8, 3.4, -0.4, { part: float, seg: 6 });
    b.ball(0.16, 0xf4f1e6, 0.95, 3.75, -0.4, { part: float, seg: 6 });
    b.box(2.94, 0.12, 2.54, 0xffffff, 0, 1.38, 0, { team: true });
  },
  yama(b) {
    b.cyl(1.35, 1.5, 0.4, 0x7d5a40, 0, 0.1, 0, { seg: 12 });
    b.cyl(1.05, 1.05, 0.42, 0x1c120c, 0, 0.12, 0, { seg: 12 });
    for (const [x, z, r] of [[1.2, 0.6, 0.42], [-1.2, 0.3, 0.5], [0.2, -1.3, 0.46]]) b.ball(r, 0x8a6446, x, 0.2, z, { s: [1.1, 0.8, 1], seg: 7 });
    for (const s of [-1, 1]) b.cyl(0.04, 0.04, 1.4, 0x9a7a4a, s * 0.2, 0.6, 0.9, { rx: -0.35, seg: 4 });
    for (let i = 0; i < 4; i++) b.box(0.44, 0.05, 0.05, 0x9a7a4a, 0, 0.2 + i * 0.3, 1.02 - i * 0.1);
    b.cyl(1.38, 1.4, 0.08, 0xffffff, 0, 0.26, 0, { team: true, seg: 12 });
    b.cyl(1.05, 1.05, 0.1, 0x1c120c, 0, 0.29, 0, { seg: 12 });
  },
  dymar(b) {
    b.cyl(0.8, 1.2, 1.3, 0x4f4a50, 0, 0.65, 0, { seg: 8 });
    b.cyl(0.42, 0.6, 1.4, 0x3f3a42, 0, 1.9, 0, { seg: 8 });
    b.box(0.7, 0.4, 0.2, 0xb6e04a, 0, 0.5, 1.05, { glow: true });
    for (let i = -1; i <= 1; i++) b.box(0.06, 0.46, 0.24, 0x2a2630, i * 0.2, 0.5, 1.08);
    for (const [x, y, z, r] of [[0, 2.9, 0, 0.42], [0.3, 3.3, 0.1, 0.34], [-0.26, 3.5, 0, 0.3]]) b.ball(r, 0xc9d2d4, x, y, z, { part: float, seg: 7 });
    b.cyl(1.22, 1.24, 0.1, 0xffffff, 0, 0.12, 0, { team: true, seg: 8 });
  },
  kuboid(b) {
    b.box(3.2, 4.2, 3.2, 0x55606a, 0, 2.1, 0);
    for (const y of [0.9, 2.1, 3.3]) b.box(3.26, 0.05, 3.26, 0x3f4850, 0, y, 0);
    b.box(1.2, 1.2, 0.06, 0x6e7a84, 0, 2.1, 1.62);
    for (const [r, c, z] of [[0.46, 0xffffff, 1.66], [0.32, 0xd8402e, 1.68], [0.16, 0xffffff, 1.7]] as const) b.cyl(r, r, 0.04, c, 0, 2.1, z, { rx: 1.57, seg: 12 });
    b.box(3.4, 0.2, 3.4, 0x444c54, 0, 0.1, 0);
  },
  kub(b) {
    b.box(2.6, 2.6, 2.6, 0x2b2440, 0, 1.9, 0, { part: float });
    for (const s of [-1, 1]) {
      b.box(2.7, 0.08, 0.08, 0x8fe0ff, 0, 3.2, s * 1.3, { part: float, glow: true });
      b.box(0.08, 0.08, 2.7, 0x8fe0ff, s * 1.3, 3.2, 0, { part: float, glow: true });
      b.box(2.7, 0.08, 0.08, 0x8fe0ff, 0, 0.62, s * 1.3, { part: float, glow: true });
      b.box(0.08, 2.6, 0.08, 0x8fe0ff, s * 1.3, 1.9, 1.3, { part: float, glow: true });
    }
    b.cyl(1.5, 1.8, 0.24, 0xb98f50, 0, 0.12, 0, { seg: 9 });
    b.box(0.8, 1.2, 0.06, 0x8fe0ff, 0, 1.5, 1.32, { part: float, glow: true });
  },
  rakovina(b) {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.72;
      const r = 1.5 - i * 0.14;
      b.ball(0.72 - i * 0.055, i % 2 ? 0xf0d9c4 : 0xe0b8a4, Math.sin(a) * r * 0.75, 0.4 + i * 0.27, Math.cos(a) * r * 0.75, { seg: 8 });
    }
    b.cyl(0.9, 0.6, 0.5, 0x8fd8d0, 0, 0.4, 0.8, { glow: true, seg: 10 });
    b.cone(0.3, 0.8, 0xf6e6d8, 0, 3.1, 0, { seg: 7 });
  },
  posoh(b) {
    b.cyl(0.05, 0.07, 2.2, 0x8a6a44, 0, 1.1, 0, { seg: 5, rz: 0.08 });
    b.ball(0.16, 0xffe27a, -0.09, 2.24, 0, { glow: true, seg: 7 });
    b.raw(ring(0.24, 0.035), 0x7fb06a, -0.09, 2.24, 0);
    b.cyl(0.42, 0.5, 0.16, 0x77707c, 0, 0.08, 0, { seg: 8 });
  },
  chan(b) {
    b.cyl(1.2, 1, 1.5, 0x9a6a3c, 0, 0.85, 0, { seg: 12 });
    for (const y of [0.4, 1.3]) b.cyl(1.2, 1.18, 0.12, 0x6a6f78, 0, y, 0, { seg: 12 });
    b.cyl(1.08, 1.08, 0.08, 0xfffdf4, 0, 1.62, 0, { seg: 12 });
    b.ball(0.24, 0xffe58a, 0.3, 1.68, 0.2, { part: float, s: [1, 0.6, 1] });
    b.ball(0.16, 0xffe58a, -0.4, 1.66, -0.1, { part: float, s: [1, 0.6, 1] });
  },
  polka(b) {
    b.box(0.92, 1.9, 0.4, 0x6b4a2e, 0, 0.95, 0);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) b.box(0.11, 0.3 + ((i * 7 + k) % 3) * 0.03, 0.1, [0x9a3a3a, 0x3a5a7a, 0xc9a35c, 0x5a7a3f, 0x6a4f8a][(i + k * 2) % 5], -0.33 + i * 0.132, 0.3 + k * 0.43, 0.2);
  },
  celoe(b) {
    b.ball(1.2, 0xffd23f, 0, 2, 0, { part: float, seg: 14 });
    b.ball(1.21, 0xf4f3ee, 0.04, 2, 0, { part: float, s: [0.6, 0.98, 0.99], seg: 14 });
    b.eyes(0.34, 2.2, 1.04, 0.17, { part: float, pupil: 0x3f7fd0 });
    b.box(0.6, 0.07, 0.08, 0x7a4a7a, 0, 1.6, 1.12, { part: float });
    b.cyl(1.2, 1.5, 0.4, 0xd9a441, 0, 0.2, 0, { seg: 10 });
  },
  oguzok(b) {
    b.ball(0.3, 0xe0963a, 0, 0.5, 0, { part: float, s: [1, 1.15, 0.9], seg: 8 });
    b.ball(0.2, 0xffd98a, 0.05, 0.62, 0.14, { part: float, glow: true, s: [1, 0.8, 0.6] });
    b.cone(0.12, 0.26, 0xc9772a, 0, 0.88, 0, { part: float, seg: 5 });
    b.ball(0.07, 0xffb83a, -0.14, 0.24, 0.12, { part: float, glow: true, s: [0.8, 1.6, 0.8], seg: 5 });
  },
  krosh(b) {
    b.ball(0.2, 0xe0963a, 0, 0.42, 0, { part: float, s: [1, 1.15, 0.9], seg: 7 });
    b.ball(0.13, 0xffd98a, 0.03, 0.5, 0.1, { part: float, glow: true, s: [1, 0.8, 0.6] });
  },
  kniga(b) {
    b.box(0.5, 0.12, 0.64, 0x9a3a3a, 0, 0.3, 0, { part: float });
    b.box(0.44, 0.1, 0.6, 0xfff6dc, 0.05, 0.3, 0, { part: float });
    b.box(0.2, 0.02, 0.3, 0xffe27a, 0, 0.38, 0, { part: float, glow: true });
  },
  stranica(b) {
    b.box(0.5, 0.02, 0.66, 0xfff6dc, 0, 0.34, 0, { part: float, rx: 0.3 });
    for (let i = 0; i < 4; i++) b.box(0.36, 0.03, 0.04, 0x3a3048, 0, 0.4 - i * 0.035, -0.2 + i * 0.12, { part: float, rx: 0.3 });
  },
  svet(b) {
    b.cyl(1.7, 1.7, 0.03, 0xffe9a8, 0, 0.05, 0, { seg: 18, glow: true });
    b.cyl(1.4, 1.4, 0.035, 0xc9a284, 0, 0.055, 0, { seg: 18 });
    b.ball(0.12, 0xffe9a8, 0, 0.9, 0, { part: float, glow: true });
  },
  botva(b) {
    b.ball(0.34, 0xff9a4a, 0, 0.34, 0, { s: [2, 0.8, 0.8], seg: 8 });
    for (let i = 0; i < 8; i++) b.cone(0.07, 0.8, i % 2 ? 0x4a9a3a : 0x6ab04a, Math.cos(i * 0.8) * 0.3 + 0.5, 0.6, Math.sin(i * 0.8) * 0.24, { rz: -0.9 + i * 0.22, part: sway, piv: [0, 0, 0], seg: 4 });
    b.cyl(0.05, 0.05, 3.2, 0x8a6a44, 0, 0.3, 0, { rz: 1.57, seg: 5 });
  },

  kaktus(b) {
    b.cyl(0.2, 0.24, 1.4, 0x5f8a4a, 0, 0.7, 0, { seg: 7 });
    b.ball(0.2, 0x5f8a4a, 0, 1.4, 0);
    for (const s of [-1, 1]) {
      b.cyl(0.1, 0.1, 0.4, 0x5f8a4a, s * 0.3, 0.7 + s * 0.14, 0, { rz: 1.57, seg: 6 });
      b.cyl(0.1, 0.1, 0.5, 0x5f8a4a, s * 0.48, 0.92 + s * 0.14, 0, { seg: 6 });
    }
    b.ball(0.09, 0xff7a9a, 0, 1.62, 0, { seg: 5 });
  },
  kosti(b) {
    for (let i = 0; i < 4; i++) b.raw(ring(0.36 - i * 0.05, 0.045), 0xefe6cc, 0, 0.16, -0.45 + i * 0.3);
    b.ball(0.2, 0xefe6cc, 0, 0.2, 0.66, { s: [0.9, 0.8, 1.2] });
  },
  baget(b) {
    b.cyl(0.2, 0.24, 1.9, 0xd9943f, 0, 0.95, 0, { seg: 8, part: sway, piv: [0, 0, 0] });
    b.ball(0.2, 0xd9943f, 0, 1.9, 0, { part: sway, piv: [0, 0, 0] });
    for (let i = 0; i < 4; i++) b.box(0.3, 0.07, 0.06, 0xf6dfa8, 0, 0.5 + i * 0.4, 0.2, { rz: 0.5, part: sway, piv: [0, 0, 0] });
    for (const s of [-1, 1]) b.cone(0.12, 0.4, 0x7aa04a, s * 0.2, 0.18, 0, { rz: -s * 0.8, seg: 4 });
  },
  bulka(b) {
    b.dome(0.5, 0xc9843a, 0, 0.1, 0, { s: [1, 0.9, 1], seg: 9 });
    b.cyl(0.46, 0.4, 0.14, 0xf0d9a4, 0, 0.08, 0, { seg: 9 });
    for (let i = 0; i < 5; i++) b.ball(0.04, 0xfff3cf, Math.sin(i * 1.3) * 0.28, 0.46, Math.cos(i * 1.3) * 0.28, { seg: 4 });
  },
  soty(b) {
    for (const [x, y, z, h] of [[0, 0, 0, 1.4], [0.42, 0, 0.24, 0.9], [-0.42, 0, 0.24, 1.1], [0, 0, -0.48, 0.7]] as const) {
      b.cyl(0.28, 0.28, h, 0xe0962a, x, h / 2 + y, z, { seg: 6 });
      b.cyl(0.18, 0.18, 0.04, 0xffd98a, x, h + 0.01, z, { seg: 6, glow: true });
    }
  },
  glyba(b) {
    b.box(0.8, 1.1, 0.7, 0x77747a, 0, 0.5, 0, { ry: 0.4 });
    b.box(0.6, 0.5, 0.56, 0x8a868a, 0.1, 1.2, 0, { ry: 0.9 });
    b.box(0.4, 0.4, 0.4, 0x68656c, 0.5, 0.2, 0.3, { ry: 0.2 });
  },
});
