const PI = 3.141592653589793;
const HALF = 1.5707963267948966;
const TAU = 6.283185307179586;
const SQRT3 = 1.7320508075688772;
const SIXTH = 0.5235987755982988;

const sinCore = (x: number): number => {
  const z = x * x;
  return x * (1 + z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z * (1 / 6227020800 + z * (-1 / 1307674368000))))))));
};

const cosCore = (x: number): number => {
  const z = x * x;
  return 1 + z * (-1 / 2 + z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 + z * (-1 / 3628800 + z * (1 / 479001600 + z * (-1 / 87178291200 + z * (1 / 20922789888000))))))));
};

const reduce = (x: number): [number, number] => {
  const r = x - Math.round(x / TAU) * TAU;
  const q = Math.round(r / HALF);
  return [r - q * HALF, ((q % 4) + 4) % 4];
};

export const sin = (x: number): number => {
  const [y, q] = reduce(x);
  return q === 0 ? sinCore(y) : q === 1 ? cosCore(y) : q === 2 ? -sinCore(y) : -cosCore(y);
};

export const cos = (x: number): number => {
  const [y, q] = reduce(x);
  return q === 0 ? cosCore(y) : q === 1 ? -sinCore(y) : q === 2 ? -cosCore(y) : sinCore(y);
};

const atanSmall = (u: number): number => {
  const z = u * u;
  let s = 0;
  for (let k = 27; k >= 1; k -= 2) s = 1 / k - z * s;
  return u * s;
};

const atan01 = (t: number): number => (t > 0.2679491924311227 ? SIXTH + atanSmall((t * SQRT3 - 1) / (SQRT3 + t)) : atanSmall(t));

export const atan2 = (y: number, x: number): number => {
  if (x === 0 && y === 0) return 0;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  let a = ay <= ax ? atan01(ay / ax) : HALF - atan01(ax / ay);
  if (x < 0) a = PI - a;
  return y < 0 ? -a : a;
};

export const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);
