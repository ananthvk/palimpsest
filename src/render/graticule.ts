// The net of an atlas: lines of latitude and longitude, with their degrees along the edges of the view.
import { eastWest, latitudeOf, longitudeOf, northSouth } from '../game/place';
import { on } from '../ui/settings';
import type { Scene } from '../ui/layers';

/** Degrees between lines, and the fewest pixels they may stand apart. */
const STEPS = [1, 2, 5, 10, 15, 30];
const APART = 88;
const FONT = '12px "Alegreya Sans", "Gill Sans", sans-serif';

/** Places along one side of the map where a whole step of degrees falls. The way degrees run need not be even. */
function marks(length: number, degrees: (at: number) => number, zoom: number) {
  const span = Math.abs(degrees(length * 0.51) - degrees(length * 0.49)) / (length * 0.02);
  const step = STEPS.find(s => (s / span) * zoom >= APART) ?? 30;
  const out: { at: number; d: number }[] = [];
  const PARTS = length * 4;
  for (let k = 0; k < PARTS; k++) {
    const [a, b] = [(k / PARTS) * length, ((k + 1) / PARTS) * length];
    const [p, q] = [degrees(a) / step, degrees(b) / step];
    // A jump is the far side of the world, where east turns into west.
    if (Math.abs(p - q) > 2) continue;
    const line = Math.floor(Math.max(p, q));
    if (line < Math.min(p, q) || p === line) continue;
    out.push({ at: a + ((line - p) / (q - p)) * (b - a), d: line * step });
  }
  return out;
}
export function graticule(s: Scene) {
  if (!on('grid')) return;
  const { g, m, cam, W, H, X, Y, dark } = s;
  const lines = {
    x: marks(m.w, x => longitudeOf(m, x), cam.z),
    y: marks(m.h, y => latitudeOf(m, y), cam.z),
  };
  const [left, right] = [Math.max(0, X(0)), Math.min(W, X(m.w))];
  const [top, bottom] = [Math.max(0, Y(0)), Math.min(H, Y(m.h))];
  g.save();
  g.lineWidth = 1;
  g.strokeStyle = dark ? 'rgba(190,212,232,.2)' : 'rgba(24,46,58,.26)';
  g.beginPath();
  for (const l of lines.x) {
    g.moveTo(X(l.at), top);
    g.lineTo(X(l.at), bottom);
  }
  for (const l of lines.y) {
    g.moveTo(left, Y(l.at));
    g.lineTo(right, Y(l.at));
  }
  g.stroke();
  g.font = FONT;
  g.textBaseline = 'middle';
  g.lineWidth = 3;
  g.lineJoin = 'round';
  g.strokeStyle = dark ? 'rgba(8,16,30,.8)' : 'rgba(244,247,242,.85)';
  g.fillStyle = dark ? 'rgba(214,226,238,.9)' : 'rgba(24,46,58,.92)';
  const say = (text: string, x: number, y: number) => {
    g.strokeText(text, x, y);
    g.fillText(text, x, y);
  };
  g.textAlign = 'right';
  for (const l of lines.y) if (Y(l.at) > 8 && Y(l.at) < H - 8) say(northSouth(l.d), right - 8, Y(l.at) - 8);
  g.textAlign = 'left';
  for (const l of lines.x) if (X(l.at) > 0 && X(l.at) < W) say(eastWest(l.d), X(l.at) + 5, bottom - 10);
  g.restore();
}
