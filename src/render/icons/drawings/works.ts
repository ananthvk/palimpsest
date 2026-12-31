// Great works beside their city, and what is left of towns.
import { INK, type Drawing, type G } from './brush';

/** Outlines, in a box from -5,-10 to 5,0. */
const ICON: Record<string, (g: G) => void> = {
  temple: g => {
    g.moveTo(-5, 0);
    g.lineTo(-5, -4.5);
    g.lineTo(0, -10);
    g.lineTo(5, -4.5);
    g.lineTo(5, 0);
    g.lineTo(1.2, 0);
    g.lineTo(1.2, -3);
    g.lineTo(-1.2, -3);
    g.lineTo(-1.2, 0);
    g.closePath();
  },
  learning: g => {
    g.moveTo(-2.6, 0);
    g.lineTo(-2, -7.5);
    g.lineTo(-3.4, -7.5);
    g.lineTo(0, -11);
    g.lineTo(3.4, -7.5);
    g.lineTo(2, -7.5);
    g.lineTo(2.6, 0);
    g.closePath();
  },
  garden: g => {
    g.moveTo(-5.5, 0);
    g.lineTo(-5.5, -3);
    g.lineTo(-3.4, -3);
    g.lineTo(-3.4, -6);
    g.lineTo(-1.6, -6);
    g.lineTo(-1.6, -9);
    g.lineTo(1.6, -9);
    g.lineTo(1.6, -6);
    g.lineTo(3.4, -6);
    g.lineTo(3.4, -3);
    g.lineTo(5.5, -3);
    g.lineTo(5.5, 0);
    g.closePath();
  },
  harbour: g => {
    g.moveTo(-3.6, 0);
    g.lineTo(-1.8, -7);
    g.lineTo(-3, -7);
    g.lineTo(-3, -10);
    g.lineTo(3, -10);
    g.lineTo(3, -7);
    g.lineTo(1.8, -7);
    g.lineTo(3.6, 0);
    g.closePath();
  },
  glory: g => {
    g.moveTo(-5, 0);
    g.lineTo(-5, -8);
    g.lineTo(5, -8);
    g.lineTo(5, 0);
    g.lineTo(2.2, 0);
    g.lineTo(2.2, -3);
    g.arc(0, -3, 2.2, 0, Math.PI, true);
    g.lineTo(-2.2, 0);
    g.closePath();
  },
};

function work(g: G, kind: string, tint: string, gone: boolean) {
  g.lineJoin = 'round';
  g.beginPath();
  ICON[kind](g);
  if (gone) {
    // A fallen one leaves a broken outline.
    g.lineWidth = 1.1;
    g.strokeStyle = 'rgba(22,49,59,.55)';
    g.setLineDash([1.6, 1.8]);
  } else {
    g.lineWidth = 2.8;
    g.strokeStyle = 'rgba(246,247,238,.9)';
    g.stroke();
    g.lineWidth = 1.1;
    g.strokeStyle = INK;
    g.fillStyle = tint;
    g.fill('evenodd');
  }
  g.stroke();
}
/** Broken columns, and a fallen one. */
function columns(g: G, x: number, y: number, k: number, h: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineWidth = 1.3;
  g.strokeStyle = '#6b6756';
  g.fillStyle = '#e2dcc6';
  g.lineJoin = 'round';
  for (const [px, ph] of [
    [-7, 6 + h],
    [-1.5, 10 - h * 0.6],
    [4, 4 + ((h * 3) % 5)],
  ]) {
    g.beginPath();
    g.moveTo(px, 0);
    g.lineTo(px, -ph);
    g.lineTo(px + 1.7, -ph - 1.6);
    g.lineTo(px + 3.4, -ph + 0.6);
    g.lineTo(px + 3.4, 0);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.rect(-9, 0, 18, 2.2);
  g.fill();
  g.stroke();
  g.restore();
}
/** Water over the feet of the columns, for a town that went under. */
function ripples(g: G, x: number, y: number, k: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineWidth = 2;
  for (const [row, color] of [
    [-3.5, '#e6f3f3'],
    [-0.5, '#7fb4bd'],
    [2.5, '#e6f3f3'],
  ] as const) {
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(-11, row);
    for (let q = -11; q < 11; q += 5.5) {
      g.quadraticCurveTo(q + 1.4, row - 2.4, q + 2.75, row);
      g.quadraticCurveTo(q + 4.1, row + 2.4, q + 5.5, row);
    }
    g.stroke();
  }
  g.restore();
}
const HEIGHTS = [0, 1, 2, 3, 4];
export const WORKS: Drawing[] = [
  ...Object.keys(ICON).flatMap(kind =>
    [false, true].map(gone => ({
      name: `work ${kind}${gone ? ' gone' : ''}`,
      scale: 4,
      reach: 16,
      draw: (g: G, tint: string) => work(g, kind, tint, gone),
    })),
  ),
  ...HEIGHTS.flatMap(h =>
    [false, true].map(sunk => ({
      name: `ruin ${h}${sunk ? ' sunk' : ''}`,
      scale: 3,
      reach: 20,
      draw: (g: G) => {
        columns(g, 0, 0, 1, h);
        if (sunk) ripples(g, 0, 0, 1);
      },
    })),
  ),
];
