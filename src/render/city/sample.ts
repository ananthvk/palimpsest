// A small picture of a style: a few houses, a temple and a tower on a patch of ground, for the pages that talk about it.
import type { Look } from '../../game/looks';
import type { Pt } from '../../game/plan';
import { STUFF } from '../../sim/building/stuff';
import { block, drum, grow, square, type Pen } from './blocks';
import { shrine } from './monuments';
import { trace } from './roofs';
import { cover, crownOf, dressed, plainRoof, towerOf } from './roofing';
import { up } from './tilt';
import { tower } from './towers';
import { grain, hex, rgb } from './tint';

export function sample(g: CanvasRenderingContext2D, l: Look, W: number, H: number, dry = false) {
  const z = W / 23.5;
  g.fillStyle = '#e9ead8';
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H * 0.61);
  g.scale(z, z);
  g.lineJoin = g.lineCap = 'round';
  const q: Pen = { g, z: Math.max(9.5, z) };
  trace(
    g,
    square([0, 0], 7.2).map(p => up(p)),
  );
  g.fillStyle = dry ? '#e3d2a4' : '#c9d3a4';
  g.fill();
  const roof = cover(l, hex('#c26a49'));
  const all: [Pt, () => void][] = [];
  all.push([
    [-2.4, -2.4],
    () => shrine(q, { m: [-2.4, -2.4], u: [0.7071, -0.7071], v: [0.7071, 0.7071], l, roof }, rgb(l.hue)),
  ]);
  const spots: [Pt, number, number][] = [
    [[-5, 3], 1.3, 0.1],
    [[-1.6, 3.6], 1.1, 0.2],
    [[1.4, 5], 1.2, -0.1],
    [[4.6, 2.2], 1.3, 0.15],
    [[5.2, -1.6], 1.1, 0],
    [[2.6, 1.6], 1, -0.2],
  ];
  spots.forEach(([m, r, a], k) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const p = (
      [
        [-1.25, -0.85],
        [1.25, -0.85],
        [1.25, 0.85],
        [-1.25, 0.85],
      ] as Pt[]
    ).map(([x, y]): Pt => [m[0] + (x * c - y * s) * r, m[1] + (x * s + y * c) * r]);
    const legs = l.genes.plan === 'legs' ? 0.5 : 0;
    const h = STUFF[l.stuff].frame ? 1.6 + 1.4 * grain(k, 2) : 1.2;
    all.push([
      m,
      () => {
        if (legs) for (const x of grow(p, 0.85)) drum(q, x, 0.08, 0, legs, hex('#6b5138'));
        block(q, p, legs, h + legs, rgb(l.wall), null);
        if (!legs) dressed(q, p, h, l, 1);
        crownOf(q, p, h + legs, k === 5 ? l.genes.roof : plainRoof(l, dry, k / 7), roof, rgb(l.wall));
      },
    ]);
  });
  const high = STUFF[l.stuff].frame;
  all.push([
    high ? [5.4, -5.2] : [5.8, 5.4],
    () =>
      high ? tower(q, square([5.4, -5.2], 1.2), 7, l, roof, 0.1) : towerOf(q, [5.8, 5.4], 0.8, 3.4, l, roof),
  ]);
  all.sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]);
  for (const [, f] of all) f();
  g.restore();
}
