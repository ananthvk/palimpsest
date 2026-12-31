// Cities that are not on the ground, drawn on the map beside their town picture and open to a press.
import { E } from '../ui/engine';
import { shows } from '../ui/map/signs';
import { things, type Scene } from '../ui/layers';
import { stamp } from './icons/sheet';
import { on } from '../ui/settings';
import type { HighKind } from '../sim/heights';

const NAME: Record<HighKind, string> = {
  air: 'floats above the land',
  under: 'lies under the ground',
  back: 'walks with its herd',
  tree: 'hangs in the trees',
  ice: 'is cut into the ice',
  sea: 'stands on the sea floor',
};
/** Whether a city in view swayed when the map was last drawn. The two sides of a seam are drawn at the same moment. */
let moving = false;
let drawnAt = -1;
/** Some city in view is swaying, so the sheet it is on has to be drawn again and again. */
export const swaying = () => moving;

export function highCities(s: Scene) {
  if (s.now !== drawnAt) moving = false;
  drawnAt = s.now;
  if (!shows('towns') || !s.now2 || !E.f || s.cam.z < 3.4) return;
  const { g, m } = s;
  for (const c of E.f.cities) {
    if (!c.high || (c.dead && !c.high.shut)) continue;
    const x = s.X(m.sx[c.cell]);
    const y = s.Y(m.sy[c.cell]);
    if (x < -40 || y < -40 || x > s.W + 40 || y > s.H + 40) continue;
    const k = Math.max(0.55, Math.min(1.5, s.cam.z / 11));
    const moves = on('float') && !s.calm && !s.dark && (c.high.kind === 'air' || c.high.kind === 'back');
    if (moves) moving = true;
    const sway = moves ? Math.sin(s.now / 900 + c.id) : 0;
    const lift = c.high.kind === 'air' ? 24 * k + sway * 2.4 : 14 * k + Math.max(0, sway) * 1.4;
    if (c.high.kind === 'air') {
      g.fillStyle = 'rgba(20,36,46,.24)';
      g.beginPath();
      g.ellipse(x + 5 * k, y + 3 * k, 15 * k, 4.5 * k, 0, 0, 7);
      g.fill();
    }
    const owner = E.layers()?.own[c.cell] ?? 0;
    const colour = `#${(E.pols.get(owner)?.color ?? 0xa8553f).toString(16).padStart(6, '0')}`;
    g.globalAlpha = c.high.shut ? 0.5 : 1;
    stamp(g, `high ${c.high.kind}${s.dark ? ' dark' : ''}`, x, y - lift, k, colour);
    g.globalAlpha = 1;
    things.push({
      x,
      y: y - lift - 4 * k,
      r: 18 * k,
      name: c.name,
      lines: [`${c.name} ${NAME[c.high.kind]}.`],
      go: () => E.select({ kind: 'city', id: c.id }),
    });
  }
}
