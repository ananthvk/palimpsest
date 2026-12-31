// Towns, great works, ruins and lairs: who gets a sign, how large, and where its name fits.
import { stamp, stampSized } from './icons/sheet';
import { LAIRS } from './icons/sizes';
import { ageOf, tierOf, town, WIDTH } from './folk';
import { wide, type Cam } from './overlay';
import { Board, gather, type Box, type Mark } from './marks';
import type { StaticMap } from '../sim/terrain';
import type { CityV } from '../protocol';
import type { Lair } from '../sim/beasts';
import type { Wonder } from '../sim/wonders';

type G = CanvasRenderingContext2D;
/** All the numbers that decide how crowded the map may get. */
export const CROWD = {
  /** People, in thousands, a town needs to show when zoomed out, and how fast that falls. */ least: 34,
  fall: 2.6,
  /** Worth of a capital and of a standing wonder, counted in people. */ capital: 90,
  perCell: 0.35,
  wonder: 25,
  /** Where a lair stands among towns. */ lair: 70,
  /** Room around a ruin when far, and how fast it shrinks. */ ruin: 66,
  ruinFall: 1.5,
  ruinLeast: 17,
  /** How much more room a sign asks for from far away, and from how close it no longer does. */ air: 0.75,
  airUntil: 20,
  /** How much a sign grows with what it has gathered. */ swell: 0.13,
};
const INK = '#16313b';
export interface TownMark extends Mark {
  c: CityV;
  size: number;
}
export interface RuinMark extends Mark {
  c: CityV;
}
export interface LairMark extends Mark {
  q: Lair;
  r: number;
}
export interface Placed {
  board: Board;
  towns: TownMark[];
  ruins: RuinMark[];
  lairs: LairMark[];
  /** Great works as they were drawn. */ works: { q: Wonder; c: CityV; x: number; y: number; r: number }[];
}
export interface Look {
  g: G;
  m: StaticMap;
  cam: Cam;
  W: number;
  H: number;
  font: string;
  year: number;
  night: boolean;
  /** Towns are only dots, without pictures. */ plain: boolean;
  /** Towns have their name beside them, and a dot where there is no picture. */ named: boolean;
  /** Whether a great work of this kind is shown. */ shown: (kind: Wonder['kind']) => boolean;
}
const smooth = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
/** The great works of a town that stand in a year. */
const up = (c: CityV, year: number): Wonder[] =>
  c.wonders.filter(q => q.y <= year && !(q.gone && q.gone <= year));
/** Those of them that this map shows. */
const standing = (s: Look, c: CityV) => up(c, s.year).filter(q => s.shown(q.kind));
/** On a map without pictures of towns, the town of a great work is as easy to see as this many people. */
const NOTED = 40;
const blank = { p: 1, mass: 0, count: 0 };
const EDGE = 50;

function townMarks(s: Look, cs: CityV[], realmSize: (c: CityV) => number): TownMark[] {
  const { m, cam, W, H } = s;
  const least = Math.max(0, CROWD.least - cam.z * CROWD.fall) * 0.9;
  const air = 1 + CROWD.air * Math.max(0, 1 - cam.z / CROWD.airUntil);
  const out: TownMark[] = [];
  for (const c of cs) {
    const x = (m.sx[c.cell] - cam.x) * cam.z + W / 2;
    const y = (m.sy[c.cell] - cam.y) * cam.z + H / 2;
    if (x < -EDGE || y < -EDGE || x > W + EDGE || y > H + EDGE) continue;
    const noted = s.plain && standing(s, c).length ? NOTED : 0;
    const known = noted + (c.cap ? c.pop * 2.5 + 4 : c.pop);
    const p = least > 0 ? smooth((known / least - 0.8) / 0.4) : 1;
    if (p < 0.02) continue;
    const tier = tierOf(c.pop);
    const size = Math.min(44, 13 + cam.z * 1.15 + tier * 3.2 + (c.cap ? 2 : 0));
    const rank =
      c.pop +
      up(c, s.year).length * CROWD.wonder +
      (c.cap ? CROWD.capital + realmSize(c) * CROWD.perCell : 0);
    out.push({
      ...blank,
      p,
      x,
      y,
      w: size * 0.42 * air,
      h: size * 0.44 * air,
      rank,
      kind: 'town',
      weight: 1,
      c,
      size,
    });
  }
  return out;
}
function lairMarks(s: Look, a: Lair[]): LairMark[] {
  const { m, cam, W, H } = s;
  const r = Math.min(26, 11 + cam.z * 0.75);
  return a.flatMap(q => {
    const x = (m.sx[q.cell] - cam.x) * cam.z + W / 2;
    const y = (m.sy[q.cell] - cam.y) * cam.z + H / 2;
    if (q.gone || x < -EDGE || y < -EDGE || x > W + EDGE || y > H + EDGE) return [];
    return [{ ...blank, x, y, w: r, h: r, r, rank: CROWD.lair, kind: 'lair', weight: 0, q }];
  });
}
/** Of the dead towns, those that stood longest or built most are worth a sign when there is little room. */
function ruinMarks(s: Look, all: Iterable<CityV>): RuinMark[] {
  const { m, cam, W, H } = s;
  const room = Math.max(CROWD.ruinLeast, CROWD.ruin - cam.z * CROWD.ruinFall);
  const best = new Map<number, RuinMark>();
  for (const c of all) {
    if (!c.dead || c.dead > s.year) continue;
    const x = (m.sx[c.cell] - cam.x) * cam.z + W / 2;
    const y = (m.sy[c.cell] - cam.y) * cam.z + H / 2;
    if (x < -EDGE || y < -EDGE || x > W + EDGE || y > H + EDGE) continue;
    const rank = (c.dead - c.founded + c.wonders.length * 400) / 1e5;
    if ((best.get(c.cell)?.rank ?? -1) >= rank) continue;
    best.set(c.cell, { ...blank, x, y, w: room, h: room * 0.7, rank, kind: 'ruin', weight: 0, c });
  }
  return [...best.values()];
}
/** Works out one frame. Everything that wants room on the page is asked at once, greatest first. */
export function arrange(
  s: Look,
  taken: Box[],
  cs: CityV[],
  dead: Iterable<CityV>,
  lairs: Lair[],
  realmSize: (c: CityV) => number,
): Placed {
  const board = new Board();
  for (const b of taken) board.add(b);
  const signs = gather<TownMark | LairMark>([...townMarks(s, cs, realmSize), ...lairMarks(s, lairs)]);
  const towns = signs.filter((q): q is TownMark => q.kind === 'town' && q.p > 0.02);
  const dens = signs.filter((q): q is LairMark => q.kind === 'lair' && q.p > 0.02);
  // Ruins keep away from living towns as well as from each other, but never the other way round.
  const alive = signs.map(q => ({ ...q, w: q.w * 0.75, h: q.h * 0.75 }) as Mark);
  const ruins = gather<Mark>([...alive.filter(q => q.p > 0.3), ...ruinMarks(s, dead)]).filter(
    (q): q is RuinMark => q.kind === 'ruin' && q.p > 0.02,
  );
  return { board, towns, ruins, lairs: dens, works: [] };
}

const grown = (t: TownMark) => t.size * (1 + Math.min(0.6, CROWD.swell * Math.log2(1 + t.mass)));
/** Fades in and rises a little as it leaves the sign it was part of. */
function appear(g: G, p: number, x: number, y: number, f: () => void) {
  if (p > 0.98) {
    f();
    return;
  }
  g.save();
  g.globalAlpha *= Math.min(1, p * 1.3);
  g.translate(x, y);
  g.scale(0.4 + 0.6 * p, 0.4 + 0.6 * p);
  g.translate(-x, -y);
  f();
  g.restore();
}
function words(s: Look, t: string, x: number, y: number, ink: string, halo: string) {
  const { g } = s;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 3.4;
  g.strokeStyle = halo;
  g.strokeText(t, x, y);
  g.fillStyle = ink;
  g.fillText(t, x, y);
}
/** Tries the sides of a sign in turn, and says where the words fit, if anywhere. */
function fit(board: Board, own: Box, w: number, h: number, below = false): [number, number] | null {
  const [l, t, r, b] = own;
  const midX = (l + r) / 2 - w / 2;
  const right: [number, number] = [r + 3, b - h * 0.7];
  const under: [number, number] = [midX, b + h * 0.55];
  const spots: [number, number][] = [
    ...(below ? [under, right] : [right, under]),
    [l - 3 - w, b - h * 0.7],
    [midX, t - h * 0.55],
  ];
  for (const [x, y] of spots) {
    const box: Box = [x - 1, y - h * 0.5, x + w + 1, y + h * 0.5];
    if (!board.free(box, own)) continue;
    board.add(box);
    return [x, y];
  }
  return null;
}
const boxOf = (x: number, y: number, w: number, tall: number): Box => [x - w, y - tall, x + w, y + 3];

export interface TownStyle {
  name: (c: CityV) => string;
  tech: Uint8Array;
  flag: (c: CityV) => string;
  faith: (id: number) => string;
}
/** Draws the towns, then the names that fit. Returns how large each sign came out, for pressing. */
export function drawTowns(s: Look, at: Placed, st: TownStyle): void {
  const { g, cam, night } = s;
  const pictures = !night && !s.plain;
  const boxes = new Map<TownMark, Box>();
  for (const t of at.towns) {
    const size = pictures ? grown(t) : 8;
    const b = boxOf(t.x, t.y, size * WIDTH[tierOf(t.c.pop)], size * 0.62);
    boxes.set(t, b);
    if (t.p > 0.5) at.board.add(b);
  }
  if (pictures) {
    for (const t of [...at.towns].sort((a, b) => a.y - b.y)) {
      appear(g, t.p, t.x, t.y, () =>
        town(g, t.x, t.y, grown(t), ageOf(st.tech[t.c.cell]), tierOf(t.c.pop), t.c.cap ? st.flag(t.c) : null),
      );
    }
  } else if (!night && s.named) {
    for (const t of at.towns) dot(g, t);
  }
  if (!night && cam.z > (pictures ? 6.5 : 2.5)) {
    for (const t of at.towns) if (t.p > 0.6) works(s, at, t, boxes.get(t)!, st.faith);
  }
  if (!s.named) return;
  for (const t of at.towns) {
    if (t.p < 0.7 || (cam.z <= 9 && (cam.z <= 6 || t.c.pop < 60))) continue;
    const px = Math.min(15.5, 11 + Math.sqrt(t.c.pop) * 0.13);
    const name = st.name(t.c);
    g.font = `${t.c.cap ? 700 : 500} ${px.toFixed(1)}px ${s.font}`;
    const spot = fit(at.board, boxes.get(t)!, wide(g, name), px * 1.15);
    if (!spot) continue;
    words(
      s,
      name,
      spot[0],
      spot[1],
      night ? '#ffe9c4' : INK,
      night ? 'rgba(8,16,30,.7)' : 'rgba(246,247,238,.86)',
    );
  }
}
/** Where a town lies, on the maps that show no pictures. */
function dot(g: G, t: TownMark) {
  g.save();
  g.globalAlpha = Math.min(1, t.p * 1.3);
  g.fillStyle = INK;
  g.strokeStyle = 'rgba(246,247,238,.9)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(t.x, t.y, t.c.cap ? 3 : 2.2, 0, 7);
  g.stroke();
  g.fill();
  g.restore();
}
/** Great works stand to the left of their city, the newest nearest. From far off, only one. */
function works(s: Look, at: Placed, t: TownMark, own: Box, tint: (rel: number) => string) {
  const { g, cam, year } = s;
  const near = cam.z >= (s.plain ? 18 : 11);
  const all = near ? t.c.wonders.filter(q => q.y <= year && s.shown(q.kind)) : standing(s, t.c).slice(-1);
  if (!all.length) return;
  // Beside a picture it is a detail. On a plain map it is what the map is about.
  const k = s.plain ? Math.min(2.1, 1.4 + cam.z * 0.03) : Math.min(1.9, 0.5 + cam.z * 0.05);
  // With neither a picture nor a dot, the work itself marks the town.
  let x = s.plain && !s.named ? t.x : own[0] - 5.5 * k;
  for (const q of all) {
    const box: Box = [x - 5 * k, t.y - 11 * k, x + 5 * k, t.y];
    if (!near && !at.board.free(box, own)) return;
    at.board.add(box);
    at.works.push({ q, c: t.c, x, y: t.y - 5 * k, r: 6 * k });
    drawWork(g, q, x, t.y, k, !!q.gone && q.gone <= year, tint);
    x -= 12 * k;
  }
}
function drawWork(
  g: G,
  q: Wonder,
  x: number,
  y: number,
  k: number,
  gone: boolean,
  tint: (rel: number) => string,
) {
  stamp(g, `work ${q.kind}${gone ? ' gone' : ''}`, x, y, k, q.rel ? tint(q.rel) : '#f4dc93');
}
export function drawRuins(s: Look, at: Placed) {
  const { g, cam } = s;
  const k = Math.min(1.4, 0.3 + cam.z * 0.04);
  for (const r of at.ruins) {
    const box = boxOf(r.x, r.y, 9 * k, 11 * k);
    if (!at.board.free(box)) continue;
    at.board.add(box);
    g.save();
    g.globalAlpha = 0.85;
    appear(g, r.p, r.x, r.y, () => {
      stamp(g, `ruin ${r.c.cell % 5}${r.c.sunk ? ' sunk' : ''}`, r.x, r.y, k);
    });
    g.restore();
    if (cam.z < 11 || r.p < 0.7) continue;
    g.font = `italic 500 12.5px ${s.font}`;
    const spot = fit(at.board, box, wide(g, r.c.name), 14, true);
    if (spot) words(s, r.c.name, spot[0], spot[1], '#55605a', 'rgba(247,248,240,.8)');
  }
}
/** A round sign with the beast in it, and its name when there is room. */
export function drawLairs(s: Look, at: Placed, picture: (q: Lair) => HTMLCanvasElement | null) {
  const { g, cam } = s;
  for (const l of at.lairs) {
    const { x, y, r } = l;
    const box: Box = [x - r, y - r, x + r, y + r];
    if (l.p > 0.5) at.board.add(box);
    appear(g, l.p, x, y, () => {
      stampSized(g, 'lair', LAIRS, x, y, r);
      const s = picture(l.q);
      if (s) g.drawImage(s, x - r * 0.92, y - r * 0.72, r * 1.84, (r * 1.84 * s.height) / s.width);
    });
    if (cam.z < 7.5 || l.p < 0.7) continue;
    g.font = `600 13px ${s.font}`;
    const spot = fit(at.board, box, wide(g, l.q.name), 15, true);
    if (spot) words(s, l.q.name, spot[0], spot[1], '#7a1f33', 'rgba(247,248,240,.86)');
  }
}
