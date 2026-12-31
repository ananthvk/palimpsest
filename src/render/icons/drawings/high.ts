// Cities that are not on the ground.
import { INK, type Drawing, type G } from './brush';
import type { HighKind } from '../../../sim/heights';

const path = (g: G, fill: string, pts: number[]) => {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.stroke();
};
const towers = (g: G, colour: string) => {
  path(g, '#efe5cf', [-9, 0, -9, -7, -5, -11, -1, -7, -1, 0]);
  path(g, '#d8c49c', [0, 0, 0, -13, 3.5, -19, 7, -13, 7, 0]);
  path(g, colour, [-9.8, -7, -5, -12.5, -0.2, -7]);
  path(g, colour, [-0.8, -13, 3.5, -20, 7.8, -13]);
};
/** Small signs, about 30 wide, standing on (0, 0). */
const SIGN: Record<HighKind, (g: G, colour: string) => void> = {
  air(g, colour) {
    path(g, '#7a6d86', [-17, -1, 17, -1, 9, 8, 3, 16, -2, 11, -9, 9]);
    path(g, '#8fae62', [-18, -2, 18, -2, 14, 2.5, -14, 2.5]);
    towers(g, colour);
  },
  under(g, colour) {
    path(g, '#a39a86', [-17, 5, -9, -9, 0, -15, 10, -8, 17, 5]);
    g.beginPath();
    g.moveTo(-6, 5);
    g.lineTo(-6, -2);
    g.arc(0, -2, 6, Math.PI, 0);
    g.lineTo(6, 5);
    g.closePath();
    g.fillStyle = '#ffcf6b';
    g.fill();
    g.stroke();
    path(g, colour, [0, -15, 0, -22, 8, -19.5, 0, -17]);
  },
  back(g, colour) {
    g.save();
    g.translate(0, -8);
    towers(g, colour);
    g.restore();
    path(
      g,
      '#a98d6d',
      [-15, -7, 11, -8, 18, -12, 21, -6, 17, -3, 13, 0, 12, 8, 8, 8, 7, 1, -8, 1, -9, 8, -13, 8, -14, 0],
    );
  },
  tree(g, colour) {
    path(g, '#7b5a38', [-3, 8, -2, -6, 2, -6, 3, 8]);
    g.beginPath();
    g.arc(-8, -9, 8, 0, 7);
    g.arc(8, -9, 8, 0, 7);
    g.arc(0, -15, 9, 0, 7);
    g.fillStyle = '#6f9a58';
    g.fill();
    g.save();
    g.translate(0, -4);
    g.scale(0.8, 0.8);
    towers(g, colour);
    g.restore();
  },
  ice(g, colour) {
    path(g, '#cfe8f4', [-16, 6, -11, -8, -5, -3, 0, -18, 6, -5, 11, -10, 16, 6]);
    path(g, '#ffd98a', [-3, 6, -3, 0, 0, -3, 3, 0, 3, 6]);
    path(g, colour, [0, -18, 0, -25, 8, -22, 0, -20]);
  },
  sea(g, colour) {
    g.save();
    g.scale(0.8, 0.8);
    towers(g, colour);
    g.restore();
    g.beginPath();
    g.arc(0, 1, 16, Math.PI, 0);
    g.closePath();
    g.fillStyle = 'rgba(150,216,230,.45)';
    g.fill();
    g.stroke();
  },
};

export const HIGH: Drawing[] = Object.entries(SIGN).flatMap(([kind, draw]) =>
  [false, true].map(dark => ({
    name: `high ${kind}${dark ? ' dark' : ''}`,
    scale: 3,
    reach: 34,
    draw: (g: G, tint: string) => {
      g.lineJoin = 'round';
      g.lineWidth = 1.1;
      g.strokeStyle = dark ? '#dfe8ee' : INK;
      draw(g, tint);
    },
  })),
);
