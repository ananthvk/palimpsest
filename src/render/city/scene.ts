import type { Tale } from '../../game/citylore';
import { paintBuilt, paintGround, type Show, type View } from '../plan';
import type { G2 } from './roofs';
export function still(g: G2, s: Show, v: View, _tales: Tale[], _hour: number) {
  const c = document.createElement('canvas');
  c.width = v.W * v.k;
  c.height = v.H * v.k;
  paintGround(g, s, v);
  paintBuilt(c.getContext('2d')!, s, v);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(c, 0, 0);
}
