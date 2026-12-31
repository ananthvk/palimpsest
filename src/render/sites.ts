// Draws camps, forts, long walls and cities that have grown together.
import { shorter } from '../sim/around';
import type { Site } from '../game/sites';
import { E } from '../ui/engine';
import { things, type Scene } from '../ui/layers';
import { spotOf } from '../ui/map/courses';
import { shows, type Sign } from '../ui/map/signs';
import { stampSized } from './icons/sheet';
import { SIZES } from './icons/sizes';

type G = CanvasRenderingContext2D;
const INK = '#16313b';
const css = (c: number) => `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
const icon = (g: G, name: string, x: number, y: number, s: number, tint: string | null = null) =>
  stampSized(g, name, SIZES, x, y, s, tint);
/** Which picture a half god gets, by what it was: somebody, something with horns, a tree, a machine. The rest look alike. */
const HALF: Record<number, number> = { [-1]: 1, 0: 1, 1: 1, 2: 2, 3: 3, 4: 3, 5: 5 };
/** Which are worth showing at this distance. Camps are few, so they show at once. */
const least = {
  haunt: 8,
  spirit: 5,
  half: 0,
  den: 7,
  spoiled: 0,
  camp: 0,
  fort: 9,
  mega: 3,
  door: 5,
  trial: 0,
  ring: 6,
  tents: 6,
  company: 5,
  traveller: 3,
  strike: 4,
  bridge: 9,
  canal: 7,
};
/** Under which switch of the map each of them stands. */
const SIGN: Record<Site['kind'], Sign> = {
  haunt: 'spirits',
  spirit: 'spirits',
  half: 'spirits',
  den: 'unrest',
  strike: 'unrest',
  camp: 'folk',
  tents: 'folk',
  traveller: 'folk',
  company: 'armies',
  fort: 'forts',
  mega: 'towns',
  spoiled: 'ruins',
  door: 'ruins',
  trial: 'ruins',
  ring: 'ruins',
  bridge: 'roads',
  canal: 'roads',
};
const AFLOAT: Site['kind'][] = ['bridge', 'canal'];
export function sites(s: Scene) {
  if (!s.now2 || E.screen === 'title' || !E.f!.sites?.length) return;
  const { g, m, cam, W, H, X, Y } = s;
  g.save();
  g.lineJoin = 'round';
  const towns = new Set(E.f!.cities.filter(c => !c.dead).map(c => c.cell));
  for (const q of E.f!.sites) {
    if (!shows(SIGN[q.kind])) continue;
    if (cam.z < least[q.kind] + (q.kind === 'fort' && !q.to ? 4 : 0)) continue;
    // What stands in the water is drawn where the water is, and not in the middle of the province.
    const [mx, my] = AFLOAT.includes(q.kind)
      ? spotOf(m, q.cell, towns.has(q.cell))
      : [m.sx[q.cell], m.sy[q.cell]];
    const x = X(cam.x + shorter(m, mx - cam.x));
    const y = Y(my);
    if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
    const r = Math.min(13, 4.5 + cam.z * 0.33);
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    const ends = (q.to ?? []).map(c => [X(cam.x + shorter(m, m.sx[c] - cam.x)), Y(m.sy[c])]);
    if (q.kind === 'fort') wall(g, x, y, ends, cam.z);
    const tint = css(q.color);
    if (q.kind === 'camp') icon(g, `camp ${Math.min(3, q.look)}`, x, y, r, tint);
    else if (q.kind === 'fort') icon(g, `fort ${q.look}`, x, y, r * 0.8, tint);
    else if (q.kind === 'half') icon(g, `half ${HALF[q.look] ?? 6}`, x, y - r, r * 1.1);
    else if (q.kind === 'spirit') icon(g, 'spirit', x - r * 1.4, y, r * 0.8, tint);
    else if (q.kind === 'haunt') icon(g, `haunt ${q.look ? 1 : 0}`, x + r * 1.3, y + r * 0.6, r * 0.75);
    else if (q.kind === 'den') icon(g, `den ${q.look}`, x + r * 1.5, y, r * 0.8);
    else if (q.kind === 'spoiled') icon(g, `spoiled ${q.look < 0 ? 4 : q.look}`, x, y, r);
    else if (q.kind === 'door') icon(g, `door ${q.look}`, x, y, r * 0.8);
    else if (q.kind === 'strike') icon(g, 'crowd', x - r * 1.7, y + r * 0.9, r * 0.75, tint);
    else if (q.kind === 'traveller') icon(g, `traveller ${q.look}`, x + r, y + r * 0.4, r * 0.8, tint);
    else if (q.kind === 'tents') icon(g, `camp ${q.look}`, x - r * 1.9, y + r, r * 0.6, tint);
    else if (q.kind === 'company') icon(g, 'hired', x + r * 1.6, y + r * 1.1, r * 0.62, tint);
    else if (q.kind === 'bridge') icon(g, `bridge ${q.look}`, x, y + r * 0.25, r * 0.62, tint);
    else if (q.kind === 'canal') icon(g, 'lock', x, y + r * 0.3, r * 0.7);
    else if (q.kind === 'trial') trial(g, x, y, r, (q.wide ?? 4) * cam.z);
    else if (q.kind === 'ring') icon(g, `ring ${q.look}`, x, y - r * 2.6, r * (q.look ? 0.62 : 0.45));
    else spread(g, x, y, ends, q, cam.z);
    things.push({
      id: q.id,
      x,
      y: y - r * 0.7,
      r: r + 3,
      at: [mx, my],
      name: q.name,
      lines: q.lines,
    });
  }
  g.restore();
}
/** A long wall runs from each fort to the nearest other one. */
function wall(g: G, x: number, y: number, ends: number[][], z: number) {
  const near = [...ends].sort(
    (a, b) => (a[0] - x) ** 2 + (a[1] - y) ** 2 - (b[0] - x) ** 2 - (b[1] - y) ** 2,
  )[0];
  if (!near || Math.hypot(near[0] - x, near[1] - y) > z * 9) return;
  for (const [w, c, dash] of [
    [Math.max(3, z * 0.22), INK, []],
    [Math.max(1.6, z * 0.13), '#e4e2d6', [z * 0.3, z * 0.08]],
  ] as [number, string, number[]][]) {
    g.setLineDash(dash);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(near[0], near[1]);
    g.stroke();
  }
  g.setLineDash([]);
  g.strokeStyle = INK;
  g.lineWidth = 1.3;
}
/** Joins places with as little road as will do: each new one is tied to the nearest that already has a road. */
function joined(at: number[][]): [number[], number[]][] {
  const out: [number[], number[]][] = [];
  const done = [at[0]];
  const left = at.slice(1);
  while (left.length) {
    let best = [Infinity, 0, 0];
    left.forEach((p, i) =>
      done.forEach((q, j) => {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < best[0]) best = [d, i, j];
      }),
    );
    const [p] = left.splice(best[1], 1);
    out.push([done[best[2]], p]);
    done.push(p);
  }
  return out;
}
/** Streets between the towns, and one name over all of them. */
function spread(g: G, x: number, y: number, ends: number[][], q: Site, z: number) {
  g.lineCap = 'round';
  const wide = Math.min(5, z * 0.14);
  for (const [a, b] of joined([[x, y], ...ends.filter(([a, b]) => Math.hypot(a - x, b - y) < z * 14)])) {
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.strokeStyle = 'rgba(82,76,72,.8)';
    g.lineWidth = wide;
    g.stroke();
    if (z < 12) continue;
    g.setLineDash([z * 0.2, z * 0.16]);
    g.strokeStyle = 'rgba(244,220,147,.9)';
    g.lineWidth = Math.max(0.8, wide * 0.18);
    g.stroke();
    g.setLineDash([]);
  }
  if (z < 5) return;
  g.font = `italic 700 ${Math.min(20, 11 + z * 0.5)}px "Alegreya Sans", sans-serif`;
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(248,249,241,.85)';
  g.fillStyle = '#5a3d1c';
  g.strokeText(q.name, x, y - z * 1.5 - 16);
  g.fillText(q.name, x, y - z * 1.5 - 16);
}
/** A scenario: the ground it covers, and the notice that hangs over it. */
function trial(g: G, x: number, y: number, s: number, reach: number) {
  g.save();
  g.fillStyle = 'rgba(127, 216, 255, .16)';
  g.strokeStyle = 'rgba(22, 74, 104, .8)';
  g.setLineDash([7, 5]);
  g.beginPath();
  g.arc(x, y, reach, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
  icon(g, 'notice', x, y, s);
}
