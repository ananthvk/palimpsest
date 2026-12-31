// The line that a route follows on the map. Roads run from town to town and are rounded at every place. Boats keep to the
// middle of the river as it is drawn, and a road that has to cross one goes over at the place where the bridge stands.
import { shorter, unrolled } from '../../sim/around';
import { along, RIVER } from '../../sim/rivers/water';
import { reachesOf, type Reach } from '../../render/rivers';
import type { StaticMap } from '../../sim/terrain';
import type { Site } from '../../game/sites';
import { E } from '../engine';
import type { Scene } from '../layers';

type Point = [x: number, y: number];
export interface Course {
  /** The line of each step, from one place to the next. */ line: Point[][];
  /** Whether the step is made in a boat on a river or a canal. */ afloat: boolean[];
  /** When each place is reached, out from home and on the way back, in steps on a plain road. */ out: number[];
  back: number[];
}
/** Points on the line of a road from the middle of one step to a place. */
const BENDS = 3;
/** Time a boat takes for one province with the river and against it, where a cart takes 1. */
const DOWN = 0.65;
const UP = 1.35;

let dug: { sites: Site[] | undefined; steps: Set<string> } = { sites: undefined, steps: new Set() };
/** Pairs of neighbours that a canal joins. */
function canalSteps(): Set<string> {
  const now = E.f?.sites;
  if (dug.sites === now) return dug.steps;
  const steps = new Set<string>();
  for (const q of now ?? []) {
    if (q.kind !== 'canal') continue;
    q.to!.slice(1).forEach((c, k) => steps.add(`${q.to![k]}.${c}`).add(`${c}.${q.to![k]}`));
  }
  dug = { sites: now, steps };
  return steps;
}
/** Points of the river between a town and the bridge beside it, so that one does not stand on the other. */
const ASIDE = 5;
/** Where a road or a boat passes a province: on its river if there is one, or else in its middle. */
export function spotOf(m: StaticMap, cell: number, town = false): Point {
  const reach = m.flux[cell] >= RIVER.ford ? reachesOf(m).get(cell) : undefined;
  return reach?.length ? reach[town ? Math.min(ASIDE, reach.length - 1) : 0] : [m.sx[cell], m.sy[cell]];
}
const made = new WeakMap<number[], [StaticMap, Course]>();
/** The course of a route. It is worked out once for each list of places. */
export function courseOf(m: StaticMap, path: number[]): Course {
  const had = made.get(path);
  if (had?.[0] === m) return had[1];
  const course = lay(m, path);
  made.set(path, [m, course]);
  return course;
}
function lay(m: StaticMap, path: number[]): Course {
  const steps = path.length - 1;
  const canals = canalSteps();
  const reaches = reachesOf(m);
  const east = unrolled(m, path);
  /** The same point, on the copy of the world that the route is on by then. */
  const beside = (k: number, [x, y]: Point): Point => [east[k] + shorter(m, x - m.sx[path[k]]), y];
  const river = (k: number) =>
    along(m, path[k], path[k + 1]) &&
    m.land[path[k]] > 0 &&
    m.flux[m.down[path[k]] === path[k + 1] ? path[k] : path[k + 1]] >= RIVER.boat;
  const canal = (k: number) => canals.has(`${path[k]}.${path[k + 1]}`);
  const afloat = Array.from({ length: steps }, (_, k) => river(k) || canal(k));
  const spot = path.map((c, k) => beside(k, spotOf(m, c)));
  // A road is not rounded where it meets the water, or it would miss the bridge and the quay.
  const firm = path.map(
    (c, k) => k === 0 || k === steps || m.flux[c] >= RIVER.ford || afloat[k] || afloat[k - 1],
  );
  const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const line = Array.from({ length: steps }, (_, k): Point[] => {
    const [a, b] = [path[k], path[k + 1]];
    if (river(k)) {
      const down = m.down[a] === b;
      const reach: Reach | undefined = reaches.get(down ? a : b);
      if (reach && reach.length > 1) {
        const points = reach.map(p => beside(k, p));
        if (!down) points.reverse();
        // A mouth ends at the beach. The boat goes on to the open sea.
        if (!m.land[b]) points.push(spot[k + 1]);
        return points;
      }
    }
    if (canal(k)) return [spot[k], spot[k + 1]];
    const half = middle(spot[k], spot[k + 1]);
    const first = firm[k] ? [spot[k]] : rounded(middle(spot[k - 1], spot[k]), spot[k], half, 0.5, 1);
    const second = firm[k + 1]
      ? [spot[k + 1]]
      : rounded(half, spot[k + 1], middle(spot[k + 1], spot[k + 2]), 0, 0.5);
    return [...first, half, ...second];
  });
  const pace = (k: number, there: boolean) => {
    if (!river(k)) return 1;
    return (m.down[path[k]] === path[k + 1]) === there ? DOWN : UP;
  };
  const out = [0];
  const back = [0];
  for (let k = 0; k < steps; k++) {
    out.push(out[k] + pace(k, true));
    back.push(back[k] + pace(steps - 1 - k, false));
  }
  return { line, afloat, out, back };
}
/** Points on the curve that is pulled towards `b` on its way from a to c, between two moments of it. */
function rounded(a: Point, b: Point, c: Point, from: number, to: number): Point[] {
  const at = (t: number, n: 0 | 1) => (1 - t) * (1 - t) * a[n] + 2 * t * (1 - t) * b[n] + t * t * c[n];
  return Array.from({ length: BENDS }, (_, k) => {
    const t = from + ((to - from) * (from ? k : k + 1)) / BENDS;
    return [at(t, 0), at(t, 1)];
  });
}
/** Traces those steps of a course that are asked for. Says whether there were any. */
export function trace(s: Scene, course: Course, wanted: (step: number) => boolean = () => true): boolean {
  const { g, X, Y } = s;
  let drawing = false;
  let any = false;
  g.beginPath();
  course.line.forEach((points, k) => {
    if (!wanted(k)) {
      drawing = false;
      return;
    }
    points.forEach(([x, y], n) => (n || drawing ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    drawing = any = true;
  });
  return any;
}
/** Where somebody is who set out from home and comes back again, `t` running from 0 to 1. Boats are faster going down. */
export function under(course: Course, t: number): { f: number; back: boolean } {
  const steps = course.line.length;
  const there = course.out[steps];
  const all = there + course.back[steps];
  const back = t * all > there;
  const gone = back ? t * all - there : t * all;
  const times = back ? course.back : course.out;
  let k = 0;
  while (k < steps - 1 && times[k + 1] < gone) k++;
  const f = Math.min(steps, k + (gone - times[k]) / (times[k + 1] - times[k]));
  return { f: back ? steps - f : f, back };
}
/** A place on a course, `f` steps from its beginning, and which way it leads there. */
export function placeOn(course: Course, f: number): [x: number, y: number, dx: number, dy: number] {
  const k = Math.min(course.line.length - 1, Math.floor(f));
  const points = course.line[k];
  const u = (f - k) * (points.length - 1);
  const n = Math.min(points.length - 2, Math.floor(u));
  const [[ax, ay], [bx, by]] = [points[n], points[n + 1]];
  return [ax + (bx - ax) * (u - n), ay + (by - ay) * (u - n), bx - ax, by - ay];
}
