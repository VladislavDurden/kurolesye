import * as THREE from 'three';

const rand = (seed: number): (() => number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};

const lattice = (n: number, seed: number): Float32Array => {
  const r = rand(seed);
  return Float32Array.from({ length: n * n }, r);
};

const smooth = (t: number): number => t * t * (3 - 2 * t);

const value = (l: Float32Array, n: number, u: number, v: number): number => {
  const x = u * n;
  const y = v * n;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const at = (a: number, b: number): number => l[(((b % n) + n) % n) * n + (((a % n) + n) % n)];
  return (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
};

const cells = (n: number, seed: number): ((u: number, v: number) => [number, number, number]) => {
  const px = lattice(n, seed);
  const py = lattice(n, seed + 91);
  const id = lattice(n, seed + 313);
  return (u, v) => {
    const x = u * n;
    const y = v * n;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    let a = 9;
    let b = 9;
    let who = 0;
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const k = (((iy + oy) % n + n) % n) * n + (((ix + ox) % n + n) % n);
        const d = Math.hypot(ix + ox + 0.15 + px[k] * 0.7 - x, iy + oy + 0.15 + py[k] * 0.7 - y);
        if (d < a) {
          b = a;
          a = d;
          who = id[k];
        } else if (d < b) b = d;
      }
    return [a, b, who];
  };
};

export const detailTexture = (): THREE.DataTexture => {
  const n = 512;
  const data = new Uint8Array(n * n * 4);
  const l8 = lattice(8, 11);
  const l16 = lattice(16, 23);
  const l32 = lattice(32, 37);
  const l64 = lattice(64, 41);
  const l128 = lattice(128, 59);
  const peb = cells(22, 71);
  const slab = cells(9, 83);
  const grass = new Float32Array(n * n).fill(0.32);
  const r = rand(97);
  for (let i = 0; i < 5200; i++) {
    const x = r() * n;
    const y = r() * n;
    const a = -1.57 + (r() - 0.5) * 1.5;
    const len = 7 + r() * 15;
    const top = 0.45 + r() * 0.55;
    for (let k = 0; k < len; k++) {
      const px = Math.floor(x + Math.cos(a) * k + n) % n;
      const py = Math.floor(y + Math.sin(a) * k + n) % n;
      const v = 0.25 + (top - 0.25) * (k / len);
      const j = py * n + px;
      if (v > grass[j]) grass[j] = v;
      const side = py * n + ((px + 1) % n);
      if (v * 0.86 > grass[side]) grass[side] = v * 0.86;
    }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n;
      const v = y / n;
      const j = y * n + x;
      const low = value(l8, 8, u, v) * 0.5 + value(l16, 16, u, v) * 0.3 + value(l32, 32, u, v) * 0.2;
      const fine = value(l64, 64, u, v) * 0.6 + value(l128, 128, u, v) * 0.4;
      const [pa, pb, pw] = peb(u, v);
      const stone = pw > 0.52 ? smooth(Math.min(1, Math.max(0, (pb - pa) * 2.6))) * (0.5 + pw * 0.5) : 0;
      const [sa, sb, sw] = slab(u, v);
      const crack = smooth(Math.min(1, (sb - sa) * 7));
      data[j * 4] = 255 * Math.min(1, grass[j] * 0.8 + low * 0.22);
      data[j * 4 + 1] = 255 * Math.min(1, Math.max(0.3 + fine * 0.22 + low * 0.12, stone * 0.92));
      data[j * 4 + 2] = 255 * Math.min(1, crack * (0.55 + sw * 0.2 + fine * 0.2) + (1 - crack) * 0.12);
      data[j * 4 + 3] = 255 * low;
    }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
