// What stands in open country when the map is near and the look is not the rich one: trees, fields and single houses.
import type { Drawing, G } from './brush';

const poly = (g: G, p: number[], fill: string, line = '#2a3b35', w = 1.6) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.strokeStyle = line;
    g.lineWidth = w;
    g.stroke();
  }
};
const round = (hue: string, dark: string) => (g: G) => {
  g.strokeStyle = '#4a3a28';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -14);
  g.stroke();
  g.fillStyle = dark;
  g.beginPath();
  g.arc(1, -20, 12, 0, 7);
  g.fill();
  g.fillStyle = hue;
  g.beginPath();
  g.arc(-2, -23, 9.5, 0, 7);
  g.fill();
};
const field = (k: number) => (g: G) => {
  const [a, b] = [
    ['#d9c578', '#b89f51'],
    ['#b7c07a', '#8d9b57'],
    ['#cdb387', '#a98d5e'],
  ][k];
  poly(g, [-20, -4, -12, -18, 20, -18, 12, -4], a, b, 1.5);
  g.strokeStyle = b;
  g.lineWidth = 1.2;
  for (let i = 1; i < 5; i++) {
    g.beginPath();
    g.moveTo(-20 + i * 6.4, -4);
    g.lineTo(-12 + i * 6.4, -18);
    g.stroke();
  }
};
const GROWN: Record<string, (g: G) => void> = {
  fir: g => {
    poly(g, [-9, -4, 0, -22, 9, -4], '#2f5a4a', '', 0);
    poly(g, [-7, -14, 0, -34, 7, -14], '#3c6e58', '', 0);
    g.fillStyle = '#4a3a28';
    g.fillRect(-1.5, -4, 3, 4);
  },
  oak: round('#6f9152', '#4d7044'),
  jungle: round('#4f8d55', '#2f6a49'),
  olive: round('#93a066', '#6f7f50'),
  acacia: g => {
    g.strokeStyle = '#5a4630';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -16);
    g.stroke();
    g.fillStyle = '#7f8a45';
    g.beginPath();
    g.ellipse(0, -18, 14, 5, 0, 0, 7);
    g.fill();
  },
  hut: g => {
    poly(g, [-8, 0, -8, -7, 8, -7, 8, 0], '#cbb391');
    poly(g, [-12, -6, 0, -20, 12, -6], '#a98a55');
  },
  house: g => {
    poly(g, [-9, 0, -9, -11, 9, -11, 9, 0], '#efe5cf');
    poly(g, [-12, -10, 0, -22, 12, -10], '#b35a45');
    g.fillStyle = '#4b3a33';
    g.fillRect(-2, -7, 4, 7);
  },
  hall: g => {
    poly(g, [-10, 0, -10, -17, 10, -17, 10, 0], '#eadfc8');
    poly(g, [-13, -16, -8, -26, 8, -26, 13, -16], '#6d7f86');
    g.fillStyle = '#4b5a60';
    for (const x of [-6, 0, 6]) g.fillRect(x - 1.3, -13, 2.6, 5);
  },
  tower: g => {
    poly(g, [-7, 0, -7, -36, 7, -36, 7, 0], '#c9d6da');
    g.fillStyle = '#5b7d8c';
    for (let y = -33; y < -4; y += 6) for (const x of [-4.5, 0, 4.5]) g.fillRect(x - 1.2, y, 2.4, 3.4);
  },
  'field 0': field(0),
  'field 1': field(1),
  'field 2': field(2),
};
export const COUNTRY: Drawing[] = Object.entries(GROWN).map(([name, draw]) => ({
  name,
  scale: 2,
  reach: 44,
  draw: (g: G) => {
    g.lineJoin = 'round';
    draw(g);
  },
}));
