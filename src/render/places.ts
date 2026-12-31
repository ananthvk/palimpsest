// Towns, great works, ruins and lairs: who gets a sign, how large, and where its name fits.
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
}
const smooth = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
const up = (c: CityV, year: number): Wonder[] =>
  c.wonders.filter(q => q.y <= year && !(q.gone && q.gone <= year));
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
    const known = c.cap ? c.pop * 2.5 + 4 : c.pop;
    const p = least > 0 ? smooth((known / least - 0.8) / 0.4) : 1;
    if (p < 0.02) continue;
    const tier = tierOf(c.pop);
    const size = Math.min(44, 13 + cam.z * 1.15 + tier * 3.2 + (c.cap ? 2 : 0));
    const rank =
      c.pop +
      up(c, s.year).length * CROWD.wonder +
      (c.cap ? CROWD.capital + realmSize(c) * CROWD.perCell : 0);
    out.push({ ...blank, p, x, y, w: size * 0.42 * air, h: size * 0.44 * air, rank, kind: 'town', weight: 1, c, size });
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
  const boxes = new Map<TownMark, Box>();
  for (const t of at.towns) {
    const size = night ? 8 : grown(t);
    const b = boxOf(t.x, t.y, size * WIDTH[tierOf(t.c.pop)], size * 0.62);
    boxes.set(t, b);
    if (t.p > 0.5) at.board.add(b);
  }
  if (!night) {
    for (const t of [...at.towns].sort((a, b) => a.y - b.y)) {
      appear(g, t.p, t.x, t.y, () =>
        town(g, t.x, t.y, grown(t), ageOf(st.tech[t.c.cell]), tierOf(t.c.pop), t.c.cap ? st.flag(t.c) : null),
      );
    }
    for (const t of at.towns) if (t.p > 0.6 && cam.z > 6.5) works(s, at, t, boxes.get(t)!, st.faith);
  }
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
/** Great works stand to the left of their city, the newest nearest. From far off, only one. */
function works(s: Look, at: Placed, t: TownMark, own: Box, tint: (rel: number) => string) {
  const { g, cam, year } = s;
  const near = cam.z >= 11;
  const all = near ? t.c.wonders.filter(q => q.y <= year) : up(t.c, year).slice(-1);
  const k = Math.min(1.9, 0.5 + cam.z * 0.05);
  let x = own[0] - 5.5 * k;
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
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineJoin = 'round';
  g.beginPath();
  ICON[q.kind](g);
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
    g.fillStyle = q.rel ? tint(q.rel) : '#f4dc93';
    g.fill('evenodd');
  }
  g.stroke();
  g.restore();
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
  for (const [row, color] of [[-3.5, '#e6f3f3'], [-0.5, '#7fb4bd'], [2.5, '#e6f3f3']] as const) {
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
      columns(g, r.x, r.y, k, r.c.cell % 5);
      if (r.c.sunk) ripples(g, r.x, r.y, k);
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
      g.fillStyle = '#eef3ef';
      g.strokeStyle = '#a8324a';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(x, y, r, 0, 6.3);
      g.fill();
      g.stroke();
      const s = picture(l.q);
      if (s) g.drawImage(s, x - r * 0.92, y - r * 0.72, r * 1.84, (r * 1.84 * s.height) / s.width);
    });
    if (cam.z < 7.5 || l.p < 0.7) continue;
    g.font = `600 13px ${s.font}`;
    const spot = fit(at.board, box, wide(g, l.q.name), 15, true);
    if (spot) words(s, l.q.name, spot[0], spot[1], '#7a1f33', 'rgba(247,248,240,.86)');
  }
}

const ICON: Record<string, (g: G) => void> = {
  // drawn in a box from -5,-10 to 5,0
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
