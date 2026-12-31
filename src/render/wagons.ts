// The roads that armies are fed by, while there is a war: a dotted line from the last town of their own to where they fight.
// Pale when bread arrives, red when it does not, broken where riders burned the wagons.
import { shorter } from '../sim/around';
import { E } from '../ui/engine';
import { shows } from '../ui/map/signs';
import type { Scene } from '../ui/layers';

export function wagons(s: Scene) {
  const all = E.f?.lines;
  if (!s.now2 || !all?.length || E.screen === 'title' || s.cam.z < 9) return;
  if (!shows('armies')) return;
  const { g, m, cam, X, Y } = s;
  g.save();
  g.lineCap = 'round';
  for (let k = 0; k < all.length; k += 4) {
    const [from, at, fed, cut] = [all[k], all[k + 1], all[k + 2], all[k + 3]];
    if (from === at) continue;
    const ax = cam.x + shorter(m, m.sx[from] - cam.x);
    const bx = ax + shorter(m, m.sx[at] - m.sx[from]);
    const [x, y, u, v] = [X(ax), Y(m.sy[from]), X(bx), Y(m.sy[at])];
    // A road bends a little, and always the same way for the same road.
    const bend = ((from + at) % 2 ? 1 : -1) * 0.12;
    const [cx, cy] = [(x + u) / 2 - (v - y) * bend, (y + v) / 2 + (u - x) * bend];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(cx, cy, u, v);
    g.setLineDash([2, 7]);
    g.lineDashOffset = s.calm ? 0 : -(s.now / 90) % 9;
    g.lineWidth = 3.5;
    g.strokeStyle = fed < 45 ? 'rgba(150,34,40,.9)' : 'rgba(255,248,226,.85)';
    g.stroke();
    if (!cut) continue;
    g.setLineDash([]);
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(cx - 5, cy - 5);
    g.lineTo(cx + 5, cy + 5);
    g.moveTo(cx + 5, cy - 5);
    g.lineTo(cx - 5, cy + 5);
    g.stroke();
  }
  g.restore();
}
