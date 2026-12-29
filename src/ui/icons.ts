type Draw = (g: CanvasRenderingContext2D) => void;

const path = (g: CanvasRenderingContext2D, pts: number[], fill = true): void => {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  if (fill) g.fill();
  else g.stroke();
};
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  g.beginPath();
  g.arc(x, y, r, 0, 6.3);
  g.fill();
};

const SHAPES: Record<string, Draw> = {
  cloud: (g) => [[8, 14, 5], [14, 10, 6], [18, 15, 4], [12, 16, 5]].forEach(([x, y, r]) => disc(g, x, y, r)),
  foot: (g) => {
    g.beginPath();
    g.ellipse(11, 14, 4, 7, 0.2, 0, 6.3);
    g.fill();
    [[7, 5], [11, 4], [14, 5], [17, 8]].forEach(([x, y]) => disc(g, x, y, 1.7));
  },
  eye: (g) => {
    path(g, [2, 12, 8, 6, 16, 6, 22, 12, 16, 18, 8, 18]);
    g.fillStyle = '#1b1830';
    disc(g, 12, 12, 4);
    g.fillStyle = '#fff';
    disc(g, 13, 11, 1.4);
  },
  star: (g) => path(g, [12, 2, 15, 9, 22, 9, 16, 14, 19, 22, 12, 17, 5, 22, 8, 14, 2, 9, 9, 9]),
  arrow: (g) => path(g, [12, 21, 4, 12, 9, 12, 9, 3, 15, 3, 15, 12, 20, 12]),
  stop: (g) => path(g, [8, 3, 16, 3, 21, 8, 21, 16, 16, 21, 8, 21, 3, 16, 3, 8]),
  bolt: (g) => path(g, [14, 2, 5, 14, 11, 14, 9, 22, 19, 9, 13, 9]),
  drop: (g) => {
    path(g, [12, 2, 18, 13, 6, 13]);
    disc(g, 12, 15, 6);
  },
  mask: (g) => {
    g.beginPath();
    g.ellipse(12, 12, 8, 9, 0, 0, 6.3);
    g.fill();
    g.fillStyle = '#1b1830';
    disc(g, 9, 10, 2);
    disc(g, 15, 10, 2);
    g.fillRect(8, 16, 8, 2);
  },
  coin: (g) => {
    disc(g, 11, 13, 8);
    g.fillStyle = '#1b1830';
    disc(g, 19, 8, 4.5);
    g.fillRect(11, 2, 2, 5);
  },
  gem: (g) => path(g, [12, 2, 19, 9, 12, 22, 5, 9]),
  medal: (g) => {
    path(g, [6, 2, 11, 2, 13, 10, 9, 10]);
    path(g, [18, 2, 13, 2, 11, 10, 15, 10]);
    disc(g, 12, 16, 6);
  },
  ring: (g) => {
    g.lineWidth = 4;
    g.beginPath();
    g.arc(12, 12, 8, 0, 6.3);
    g.stroke();
  },
  cow: (g) => {
    g.fillRect(6, 7, 12, 13);
    path(g, [6, 8, 1, 4, 3, 10]);
    path(g, [18, 8, 23, 4, 21, 10]);
    g.fillStyle = '#e8a0a0';
    g.fillRect(8, 15, 8, 5);
    g.fillStyle = '#1b1830';
    disc(g, 9, 11, 1.5);
    disc(g, 15, 11, 1.5);
  },
  shield: (g) => path(g, [4, 4, 12, 2, 20, 4, 19, 14, 12, 22, 5, 14]),
  moon: (g) => {
    disc(g, 12, 12, 9);
    g.globalCompositeOperation = 'destination-out';
    disc(g, 16, 9, 8);
    g.globalCompositeOperation = 'source-over';
  },
  fork: (g) => {
    g.fillRect(11, 8, 3, 15);
    [6, 11, 16].forEach((x) => g.fillRect(x, 1, 3, 8));
    g.fillRect(6, 8, 13, 3);
  },
  comb: (g) => {
    g.fillRect(3, 5, 18, 5);
    for (let i = 0; i < 6; i++) g.fillRect(3 + i * 3.2, 9, 1.8, 10);
  },
  note: (g) => {
    disc(g, 7, 18, 3.5);
    disc(g, 17, 16, 3.5);
    g.fillRect(9, 4, 2, 14);
    g.fillRect(19, 3, 2, 13);
    path(g, [9, 4, 21, 2, 21, 6, 9, 8]);
  },
  sword: (g) => {
    path(g, [19, 2, 22, 5, 10, 17, 7, 14]);
    path(g, [4, 12, 12, 20, 10, 22, 2, 14]);
    path(g, [3, 18, 6, 21, 4, 23, 1, 20]);
  },
  hold: (g) => {
    path(g, [4, 4, 12, 2, 20, 4, 19, 14, 12, 22, 5, 14], false);
    g.fillRect(8, 8, 3, 8);
    g.fillRect(13, 8, 3, 8);
  },
  hand: (g) => {
    g.fillRect(6, 11, 12, 10);
    [6, 9.2, 12.4, 15.6].forEach((x, i) => g.fillRect(x, 4 + (i === 0 || i === 3 ? 2 : 0), 2.4, 9));
    g.fillRect(3, 12, 4, 3);
  },
  wheel: (g) => {
    g.lineWidth = 3;
    g.beginPath();
    g.arc(12, 12, 8, 0, 6.3);
    g.stroke();
    g.fillRect(11, 3, 2, 18);
    g.fillRect(3, 11, 18, 2);
  },
  cross: (g) => {
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(5, 5);
    g.lineTo(19, 19);
    g.moveTo(19, 5);
    g.lineTo(5, 19);
    g.stroke();
  },
  bowl: (g) => {
    g.beginPath();
    g.arc(12, 11, 9, 0, 3.2);
    g.fill();
    g.fillRect(2, 9, 20, 3);
  },
  log: (g) => {
    g.save();
    g.translate(12, 12);
    g.rotate(-0.5);
    g.fillRect(-9, -5, 17, 10);
    g.fillStyle = '#8a5a30';
    g.fillRect(-6, -2, 9, 1.6);
    g.fillRect(-3, 2, 8, 1.6);
    g.fillStyle = '#f0d3a0';
    disc(g, 8, 0, 5);
    g.fillStyle = '#b98a55';
    disc(g, 8, 0, 2);
    g.restore();
  },
  ham: (g) => {
    g.save();
    g.fillStyle = '#f4ecdc';
    path(g, [3, 18, 6, 21, 13, 14, 10, 11]);
    disc(g, 4, 18, 2.4);
    disc(g, 6.4, 20.4, 2.4);
    g.restore();
    g.beginPath();
    g.ellipse(14.5, 9.5, 8, 6.4, -0.7, 0, 6.3);
    g.fill();
    g.fillStyle = '#ffffff66';
    disc(g, 16, 6.5, 2);
  },
  spoon: (g) => {
    g.save();
    g.translate(12, 12);
    g.rotate(0.6);
    g.beginPath();
    g.ellipse(0, -6, 4.4, 6, 0, 0, 6.3);
    g.fill();
    g.fillRect(-1.3, -1, 2.6, 13);
    g.restore();
  },
  acorn: (g) => {
    path(g, [6, 11, 18, 11, 17, 17, 12, 23, 7, 17]);
    g.fillStyle = '#7a5230';
    g.beginPath();
    g.ellipse(12, 9, 8, 4.4, 0, 0, 6.3);
    g.fill();
    g.fillRect(11, 1, 2.4, 5);
  },
  broom: (g) => {
    g.fillRect(11, 1, 2.4, 12);
    path(g, [8, 12, 16, 12, 20, 22, 4, 22]);
    g.fillStyle = '#1b183088';
    [8, 11.5, 15].forEach((x) => g.fillRect(x, 15, 1.4, 7));
  },
  plugs: (g) => {
    [6, 17].forEach((x) => {
      disc(g, x, 8, 4.2);
      g.fillRect(x - 2.4, 9, 4.8, 9);
    });
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(6, 18);
    g.quadraticCurveTo(12, 25, 17, 18);
    g.stroke();
  },
  salt: (g) => {
    path(g, [7, 8, 17, 8, 19, 22, 5, 22]);
    g.fillStyle = '#c9d2de';
    g.fillRect(6, 3, 12, 5);
    g.fillStyle = '#1b1830';
    [9, 12, 15].forEach((x) => disc(g, x, 5.4, 0.9));
  },
  hat: (g) => {
    g.fillRect(2, 15, 20, 4);
    g.fillRect(6, 5, 12, 11);
  },
  loaf: (g) => {
    g.beginPath();
    g.ellipse(12, 13, 10, 7, 0, 0, 6.3);
    g.fill();
    g.fillStyle = '#8a5a2c';
    [6, 11, 16].forEach((x) => path(g, [x, 8, x + 2, 8, x + 1, 13, x - 1, 13]));
  },
  clip: (g) => {
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(15, 7);
    g.lineTo(15, 16);
    g.arc(12, 16, 3, 0, Math.PI);
    g.lineTo(9, 6);
    g.arc(13, 6, 4, Math.PI, 0);
    g.lineTo(17, 17);
    g.arc(12, 17, 5, 0, Math.PI);
    g.lineTo(7, 9);
    g.stroke();
  },
  sheet: (g) => {
    path(g, [5, 2, 15, 2, 19, 6, 19, 22, 5, 22]);
    g.fillStyle = '#1b1830';
    [8, 12, 16].forEach((y) => g.fillRect(8, y, 8, 1.6));
  },
  boot: (g) => path(g, [6, 2, 13, 2, 13, 13, 21, 16, 21, 21, 6, 21]),
};

const cache = new Map<string, string>();

export const icon = (spec: string): string => {
  const old = cache.get(spec);
  if (old) return old;
  const [shape, color] = spec.split(':');
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.strokeStyle = color;
  (SHAPES[shape] ?? SHAPES.star)(g);
  const url = c.toDataURL();
  cache.set(spec, url);
  return url;
};

export const ITEM_ICONS: Record<string, string> = { kashka: 'bowl:#f2e6b8', rascheska: 'comb:#e8d9b0', shapec: 'hat:#8fb0d9', sapogi: 'boot:#b98f52', meshok: 'cloud:#d9e06a', svistok: 'note:#ffd166', listok: 'sheet:#f2ead6', shlyapa: 'hat:#c9b6ff', kolokol: 'bolt:#ffd166', korka: 'ring:#ffd23f', glaz: 'eye:#ff8b78', perchatka: 'hand:#f0c14a', berushi: 'plugs:#ffb86b', venik: 'broom:#e0c070', muka: 'cloud:#f7f2e6', sol: 'salt:#ffffff' };
