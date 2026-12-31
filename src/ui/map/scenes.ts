// What is drawn over the land, in three sheets laid on top of each other. The lowest and the highest change only when the
// world or the view does. The one between them holds all that moves by itself, so a quiet map costs very little.
//   low:  rivers, woods, roads
//   mid:  water, animals, travellers, armies, battles, the lights of the night
//   top:  towns, ruins, lairs, names, and marks the player must see
import { PAGE } from '../../words/pages';
import { when } from '../text';
import { E } from '../engine';
import { shows, signOfWork } from './signs';
import { OVER, UNDER, things, type Scene, type Thing } from '../layers';
import { on } from '../settings';
import { PW } from '../../sim/powers';
import { css } from '../../render/paint';
import { drawDetail } from '../../render/detail';
import { drawNight } from '../../render/night';
import { drawNames, layNames, wide, type Label } from '../../render/overlay';
import {
  arrange,
  drawLairs,
  drawRuins,
  drawTowns,
  type LairMark,
  type Look,
  type Placed,
} from '../../render/places';
import { stamp } from '../../render/icons/sheet';
import { gather, type Box, type Mark } from '../../render/marks';
import { contours, heights, surf } from '../../render/topo';
import { current, shadows, waves } from '../../render/water';
import { cracks, sprite, wildlife } from '../../render/wild';
import { nature } from '../../game/nature';
import { METRES, top as topOf } from '../../game/summits';
import type { Peak } from '../../game/movers';
import type { Stream } from '../../render/rivers';
import { aircraft, armies, errands, oldRoads, routeLines, satellites, settlers, traders } from './traffic';
import { courseOf, trace } from './courses';
import { waterLabels } from './waters';
import { isFlat } from '../../render/paint';
import { STANCE } from '../../game/bestiary';
import { character } from '../../sim/beastmind';
import type { CityV } from '../../protocol';

const SERIF = '"Alegreya Variable", Georgia, serif';
const SANS = '"Alegreya Sans", "Gill Sans", sans-serif';
const playing = () => E.screen === 'play';
/** Modes that show the bare land. Towns and names keep out of the way there. */
const bare = () => ['land', 'heights', 'climate', 'goods', 'winds'].includes(E.mode);

/** What the map has worked out about the world in view. */
export interface Known {
  rivers: Stream[];
  labels: Label[];
  peaks: Peak[];
  /** Fights near each other, gathered when the view last changed. */ fights: Fight[];
  /** Room taken by names on the copies of the world drawn before this one. */ taken: Box[];
  hover: number;
  /** Changes with everything that is painted. */ stamp: string;
}
interface Fight extends Mark {
  cells: number[];
}

// ---- low
/** `once` is true for the first copy of a round world in view. The woods and the clouds see to the others by themselves. */
export function drawLow(s: Scene, k: Known, d: number, once: boolean) {
  if (E.mode === 'heights') contours(s);
  rivers(s, k);
  if (s.now2) canals(s);
  if (s.cam.z >= 12 && playing() && !s.dark && shows('woods') && once) woods(s, d);
  if (!playing()) return;
  const soil = s.now2 ? E.f!.live.soil : undefined;
  if (soil && !s.dark && shows('woods')) cracks(s, soil);
  if (!s.now2 || !shows('roads')) return;
  // From far away the lines would cover the map of everything. Whoever asks for them on another map wants to see them.
  if (E.mode === 'live' && s.cam.z <= 6) return;
  if (E.f!.roads) oldRoads(s);
  routeLines(s);
}
/** How far the green beside a river reaches, against its width, and how strong it is. */
const BANKS = [
  [3.2, 0.09],
  [1.5, 0.13],
];
function rivers(s: Scene, k: Known) {
  const { g, cam, W, H } = s;
  g.save();
  g.translate(W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  g.scale(cam.z, cam.z);
  const ink = s.dark ? '#14243a' : E.mode === 'heights' ? '#4c86a8' : isFlat(E.mode) ? '#8fb2bd' : '#5c98a8';
  const banks = !s.dark && E.mode !== 'heights' && !isFlat(E.mode);
  const [x0, x1] = [cam.x - W / 2 / cam.z, cam.x + W / 2 / cam.z];
  const [y0, y1] = [cam.y - H / 2 / cam.z, cam.y + H / 2 / cam.z];
  g.fillStyle = ink;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const r of k.rivers) {
    // The largest come first, so the rest are too fine to see from here.
    if (r.w * cam.z < 0.4) break;
    if (r.box[2] < x0 || r.box[3] < y0 || r.box[0] > x1 || r.box[1] > y1) continue;
    if (banks && r.w * cam.z > 1) {
      // The green ground a river feeds, then the wet edge of its banks.
      for (const [far, thin] of BANKS) {
        g.strokeStyle = `rgba(74,112,58,${thin})`;
        g.lineWidth = Math.min(r.w * far, 0.6) + 1.5 / cam.z;
        g.stroke(r.water);
      }
      g.strokeStyle = 'rgba(52,74,58,.3)';
      g.lineWidth = 1.3 / cam.z;
      g.stroke(r.water);
    }
    g.fill(r.water);
    g.strokeStyle = ink;
    g.lineWidth = 0.7 / cam.z;
    g.stroke(r.p);
  }
  g.restore();
}
/** Canals are as straight as somebody with a measuring rope could make them. */
function canals(s: Scene) {
  const { g, m, cam } = s;
  const wide = Math.max(1.2, cam.z * 0.075);
  g.save();
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  for (const q of E.f!.sites ?? []) {
    if (q.kind !== 'canal') continue;
    const course = courseOf(m, q.to!);
    trace(s, course);
    if (!s.dark && cam.z > 5) {
      g.strokeStyle = 'rgba(58,66,52,.6)';
      g.lineWidth = wide + 2;
      g.stroke();
    }
    g.strokeStyle = s.dark ? '#14243a' : '#74b1c2';
    g.lineWidth = wide;
    g.stroke();
  }
  g.restore();
}
function woods(s: Scene, d: number) {
  const yr = Math.round(E.year);
  drawDetail(
    s.g,
    s.m,
    E.layers()!,
    [...E.cities.values()].filter(c => c.founded <= yr && (!c.dead || c.dead > yr)),
    s.cam,
    s.W,
    s.H,
    d,
    `${E.mapVer}|${Math.floor(yr / (E.speed > 10 ? 40 : 5))}|${s.now2}|${grown}`,
    on('woods'),
  );
}
let grown = 0;
/** The plant pictures have arrived, so the woods must be drawn again. */
export const regrow = () => {
  grown++;
};

// ---- mid
/** The kinds of icon that move by themselves. */
const MOVING = ['carts', 'folk', 'air', 'armies'] as const;
/** Something on the middle sheet would move if it were drawn again. In the simple look nothing ever does. */
export function lively(z: number, calm: boolean): boolean {
  if (calm || !playing() || !E.f) return false;
  if (E.mode === 'night') return true;
  if (E.mode === 'winds') return true;
  if (!isFlat(E.mode) && (on('water') || on('clouds'))) return true;
  if (on('wild') && shows('wild') && z > 6.5) return true;
  return on('figures') && E.view === null && MOVING.some(shows);
}
/** The maps that look like the land itself. */
const CLOUDED = ['live', 'land'];
export function drawMid(s: Scene, k: Known, once: boolean) {
  if (!playing()) return;
  const { dark, now2, cam, calm } = s;
  const plain = !dark && E.mode !== 'heights' && !isFlat(E.mode);
  if (plain && on('water') && !calm) {
    waves(s);
    surf(s);
    current(s, k.rivers);
  }
  for (const f of UNDER) f(s);
  if (on('wild') && shows('wild')) wildlife(s, E.layers()!.pop);
  if (now2 && on('figures')) {
    if (cam.z > 6 && shows('carts')) traders(s);
    if (cam.z > 7 && shows('folk')) settlers(s);
    if (cam.z > 11 && shows('folk')) errands(s);
  }
  if (now2 && shows('armies')) {
    battles(s, k);
    if (!dark && on('figures')) armies(s);
  }
  if (now2 && on('figures') && cam.z > 4.5 && shows('air')) {
    aircraft(s);
    satellites(s);
  }
  if (CLOUDED.includes(E.mode) && on('clouds') && !calm && once) shadows(s);
  if (dark) drawNight(s.g, s.m, E.layers()!, townsNow(now2), cam, s.W, s.H, s.now, calm, k.stamp);
  pings(s);
}
const sideOf = (c: number) => {
  const q = E.f!.clash;
  for (let i = 0; i < q.length; i += 3) if (q[i + 2] === c) return [q[i], q[i + 1]];
  return null;
};
/** Fights near each other share one pair of crossed swords, larger the more there are. */
function findFights(s: Scene): Fight[] {
  const r = Math.max(5, s.cam.z * 0.42);
  const at = new Map<number, Fight>();
  const all = E.f!.battles.flatMap(c => {
    const x = s.X(s.m.sx[c]);
    const y = s.Y(s.m.sy[c]);
    if (at.has(c) || x < 0 || y < 0 || x > s.W || y > s.H) return [];
    const f = {
      x,
      y,
      w: r,
      h: r,
      rank: E.layers()!.pop[c],
      kind: 'fight',
      weight: 1,
      p: 1,
      mass: 0,
      count: 0,
      cells: [c],
    };
    at.set(c, f);
    return [f];
  });
  return gather(all).filter(f => f.p > 0.05);
}
function battles(s: Scene, k: Known) {
  const { g, m, calm, now } = s;
  const still = calm || !on('figures');
  for (const f of k.fights) {
    const c = f.cells[0];
    const x = s.X(m.sx[c]);
    const y = s.Y(m.sy[c]);
    const q =
      Math.max(3, Math.min(9, s.cam.z * 0.24)) * (1 + 0.3 * Math.log2(1 + f.mass)) * (0.5 + 0.5 * f.p);
    const beat = still ? 0.8 : 0.5 + 0.5 * Math.sin(now / 160 + c);
    g.globalAlpha = 0.75 * f.p;
    stamp(g, 'swords edge', x, y, q / 10);
    g.globalAlpha = (0.45 + 0.5 * beat) * f.p;
    stamp(g, 'swords', x, y, q / 10);
    g.globalAlpha = 1;
    const sides = sideOf(c);
    things.push({
      id: `x${c}`,
      x,
      y,
      r: q + 2,
      at: [m.sx[c], m.sy[c]],
      name: f.count > 0.6 ? `${Math.round(f.count) + 1} battles` : 'A battle',
      lines: () => [
        ...(sides ? [`${tagP(sides[0])} attacks ${tagP(sides[1])}`] : []),
        `Fought in year ${E.f!.year}`,
      ],
    });
  }
}
const tagP = (id: number) => `[[p${id}|${E.polName(id)}]]`;
const PING = 1900;
function pings(s: Scene) {
  const { g, m, now, X, Y } = s;
  E.pings = E.pings.filter(p => now - p.t < PING);
  for (const p of E.pings) {
    const f = (now - p.t) / PING;
    if (f < 0) continue;
    g.strokeStyle = `rgba(168,50,74,${(1 - f) * 0.9})`;
    g.lineWidth = p.big ? 3 : 1.6;
    g.beginPath();
    g.arc(X(m.sx[p.c]), Y(m.sy[p.c]), 4 + f * (p.big ? 46 : 22), 0, 6.3);
    g.stroke();
  }
}

// ---- top
/** The towns of the year in view. The past keeps only their size. */
function townsNow(now2: boolean): CityV[] {
  if (now2) return E.f!.cities.filter(c => !c.dead);
  const a = E.ar.cities[E.ar.index(E.view!)];
  const out: CityV[] = [];
  for (let i = 1; i < a.length; i++) {
    const c = a[i] ? E.cities.get(i) : undefined;
    if (c) out.push({ ...c, pop: 2 ** ((a[i] - 1) / 18) - 1, cap: false });
  }
  return out;
}
/** The cities that matter most, more of them the nearer the view. A capital counts for more than its size. */
function great(all: CityV[], z: number): CityV[] {
  const weight = (c: CityV) => c.pop * (c.cap ? 3 : 1);
  const many = Math.round(16 * Math.max(1, z / 8) ** 1.6);
  const first = all.sort((a, b) => weight(b) - weight(a)).slice(0, many);
  const noted = (c: CityV) => c.wonders.some(q => q.y <= E.year && shows(signOfWork(q.kind)));
  // Where great works are shown, so are the towns that have one.
  return [
    ...first,
    ...all
      .slice(many)
      .filter(noted)
      .slice(0, many * 2),
  ];
}
/** The towns that this map puts on the sheet. */
function townsShown(s: Scene): CityV[] {
  const { z } = s.cam;
  if (s.dark) return z > 9 && shows('names') ? townsNow(s.now2) : [];
  if (shows('towns')) return townsNow(s.now2);
  const works = WORKS.some(shows);
  if (!works && !shows('names')) return [];
  return works || !bare() || z > 12 ? great(townsNow(s.now2), z) : [];
}
const WORKS = ['temples', 'learning', 'works'] as const;
const italic = () => E.mode === 'cultures' || E.mode === 'tongues' || E.mode === 'faiths';
export function drawTop(s: Scene, k: Known) {
  const { g, m, cam, W, H, dark, now2 } = s;
  const spaced = !italic();
  const names = layNames(g, k.labels, cam, W, H, SERIF, spaced);
  const seas = on('seanames') ? layNames(g, waterLabels(), cam, W, H, `italic ${SERIF}`, true, names) : [];
  const look: Look = {
    g,
    m,
    cam,
    W,
    H,
    font: SANS,
    year: E.year,
    night: dark,
    plain: !shows('towns'),
    named: shows('names'),
    shown: kind => shows(signOfWork(kind)),
  };
  const signs = playing();
  k.taken.push(...[...names, ...seas].flatMap(n => n.boxes), ...pinBoxes(s));
  const taken = [...k.taken];
  const at = arrange(
    look,
    taken,
    townsShown(s),
    signs && shows('ruins') && cam.z >= 7 ? E.cities.values() : [],
    signs && now2 && shows('lairs') && cam.z > 4 ? (E.f!.lairs ?? []) : [],
    c => E.pols.get(E.layers()!.own[c.cell])?.cells ?? 0,
  );
  if (now2 && shows('armies')) k.fights.push(...findFights(s));
  if (signs && shows('peaks')) survey(s, k, at);
  if (E.mode === 'heights') heights(s, at.board, SANS);
  drawTowns(look, at, {
    name: c => E.cityName(c),
    tech: E.layers()!.tech,
    flag: c => css(E.pols.get(E.layers()!.own[c.cell])?.color ?? 0xa8324a),
    faith: id => css(E.rels.get(id)?.color ?? 0xf4dc93),
  });
  if (signs) {
    markWorks(look, at);
    markTowns(look, at);
  }
  drawLairs(look, at, q => sprite(m, nature(m).beasts[q.beast]));
  for (const l of at.lairs) if (l.p > 0.5) things.push(lairThing(s, l));
  if (signs) {
    drawRuins(look, at);
    markRuins(look, at);
  }
  drawNames(g, seas, `italic ${SERIF}`, dark ? 'rgba(150,190,220,.8)' : '#1c4c66', a =>
    dark ? `rgba(8,16,30,${a * 0.7})` : `rgba(196,224,232,${a * 0.45})`,
  );
  drawNames(g, names, SERIF, dark ? 'rgba(222,231,241,.78)' : spaced ? '#14272f' : '#2b2438', a =>
    dark ? `rgba(8,16,30,${a})` : `rgba(248,249,241,${a})`,
  );
  if (signs && now2 && shows('still')) standingStill(s);
  if (signs) for (const f of OVER) f(s);
  pins(s);
  aims(s, k);
}
/** From how near a town on a map of one thing can be pressed. Further out a press means the land under it. */
const TOWN_NEAR = 8;
/**
 * On the maps of one thing, a press on the land tells of that thing. So a town there is only where its sign is. On the map
 * of everything the whole province belongs to its town, see `townAt` in press.ts.
 */
function markTowns(look: Look, at: Placed) {
  if (E.mode === 'live' || look.cam.z < TOWN_NEAR || (look.plain && !look.named)) return;
  for (const { c, x, y, p, size } of at.towns) {
    if (p < 0.5) continue;
    things.push({
      id: `c${c.id}`,
      x,
      y,
      r: look.plain ? 7 : size * 0.4,
      at: [look.m.sx[c.cell], look.m.sy[c.cell]],
      name: E.cityName(c),
      lines: [],
      page: { say: PAGE.theCity, sel: { kind: 'city', id: c.id } },
      straight: true,
    });
  }
}
/** Fallen columns open the page of the town that was. */
function markRuins(look: Look, at: Placed) {
  for (const { c, x, y, p } of at.ruins) {
    if (p < 0.7) continue;
    things.push({
      id: `u${c.id}`,
      x,
      y,
      r: 9,
      at: [look.m.sx[c.cell], look.m.sy[c.cell]],
      name: `Ruins of ${c.name}`,
      lines: () => [
        `Founded ${when(c.founded)}, abandoned ${when(c.dead)} after ${c.dead - c.founded} years`,
      ],
      page: { say: PAGE.itsStory, sel: { kind: 'city', id: c.id } },
      straight: true,
    });
  }
}
/** Great works can be pressed one by one when there is room to tell them apart. */
function markWorks(look: Look, at: Placed) {
  for (const w of at.works) {
    const { q, c } = w;
    const faith = q.rel ? E.rels.get(q.rel) : undefined;
    const gone = !!q.gone && q.gone <= E.year;
    things.push({
      id: `g${c.id}.${q.y}.${q.name}`,
      x: w.x,
      y: w.y,
      r: w.r,
      at: [look.m.sx[c.cell], look.m.sy[c.cell]],
      name: q.name,
      lines: () => [
        `Raised in year ${q.y} in [[t${c.id}|${E.cityName(c)}]]`,
        ...(faith ? [`Built for [[r${faith.id}|${faith.name}]]`] : []),
        gone
          ? `${q.fate ? q.fate[0].toUpperCase() + q.fate.slice(1) : 'Lost'} in year ${q.gone}, after ${q.gone - q.y} years`
          : `Has stood for ${Math.max(0, Math.round(E.year) - q.y)} years`,
      ],
      page: { say: PAGE.theCity, sel: { kind: 'city', id: c.id } },
    });
  }
}
const thousands = (n: number) => (n >= 1 ? `${Math.round(n).toLocaleString('en')},000` : PAGE.aFewHundred);
function lairThing(s: Scene, l: LairMark): Thing {
  const { q } = l;
  const b = nature(s.m).beasts[q.beast];
  return {
    id: `l${q.id}`,
    x: l.x,
    y: l.y,
    r: l.r,
    at: [s.m.sx[q.cell], s.m.sy[q.cell]],
    name: q.name,
    lines: () => [
      `A ${b.name.toLowerCase()}, here since year ${q.since}`,
      `Just now it ${STANCE[q.stance]}. It is ${character(q)}`,
      q.raids
        ? `It has come down on people ${q.raids === 1 ? 'once' : `${q.raids} times`}${q.dead > 0.05 ? ` and killed ${thousands(q.dead)}` : ''}`
        : 'It has not troubled anyone yet',
      ...(q.sunk ? [`It has taken ${q.sunk} ships`] : []),
      ...(q.tried ? [`${q.tried === 1 ? 'One hunt' : `${q.tried} hunts`} went up and failed`] : []),
      ...(q.hoard > 1 ? ['It sits on stolen gold'] : []),
    ],
    page: { say: PAGE.itsStory, sel: { kind: 'beast', id: q.id } },
  };
}
/** Peaks, and heights along the lines. */
function survey(s: Scene, k: Known, at: Placed) {
  const { g, m, W, H, cam } = s;
  const many = Math.round((W * H) / 26000) + 3;
  let n = 0;
  for (const p of k.peaks) {
    if (n >= many) break;
    const [mx, my, h] = topOf(m, p.cell);
    const x = s.X(mx);
    const y = s.Y(my);
    if (x < 10 || y < 10 || x > W - 10 || y > H - 10) continue;
    const metres = Math.round((h * METRES) / 10) * 10;
    const word = metres.toLocaleString('en');
    g.font = `700 ${cam.z > 9 ? 14 : 13}px ${SERIF}`;
    const w = Math.max(wide(g, p.name), wide(g, word));
    const box: Box = [x - w / 2 - 3, y - 8, x + w / 2 + 3, y + 34];
    if (!at.board.free(box)) continue;
    at.board.add(box);
    n++;
    g.beginPath();
    g.moveTo(x - 5.5, y + 4);
    g.lineTo(x, y - 6);
    g.lineTo(x + 5.5, y + 4);
    g.closePath();
    g.fillStyle = '#4b2f1c';
    g.strokeStyle = 'rgba(250,246,230,.95)';
    g.lineWidth = 2.6;
    g.lineJoin = 'round';
    g.stroke();
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3.6;
    const write = (t: string, dy: number, ink: string) => {
      g.strokeText(t, x, y + dy);
      g.fillStyle = ink;
      g.fillText(t, x, y + dy);
    };
    write(p.name, 13, '#2f2015');
    g.font = `600 12px ${SANS}`;
    write(word, 26, '#6a4020');
    things.push({
      id: `k${p.cell}`,
      x,
      y: y + 10,
      r: 18,
      at: [mx, my],
      name: p.name,
      lines: [`${word} metres high`, `In the oldest tongue of ${p.people} the name means ${p.means}`],
      page: { say: 'The land here', sel: { kind: 'cell', id: p.cell } },
    });
  }
}
/** A small sign on peoples that stopped changing. */
function standingStill(s: Scene) {
  const { g, m, cam, W, H, X, Y } = s;
  const put: number[] = [];
  for (const c of [...E.f!.culs].sort((a, b) => b.pop - a.pop)) {
    if (!c.still || c.died || (cam.z <= 5 && c.cells <= 60)) continue;
    const t = `still since ${c.still}`;
    const x = X(m.sx[c.home]);
    const y = Y(m.sy[c.home]) + 13;
    g.font = `500 13px ${SANS}`;
    const w = wide(g, t) + 27;
    if (x < -w || y < -20 || x > W + w || y > H + 20) continue;
    let near = false;
    for (let k = 0; k < put.length; k += 2) {
      if (Math.abs(put[k] - x) < w && Math.abs(put[k + 1] - y) < 19) near = true;
    }
    if (near) continue;
    put.push(x, y);
    g.fillStyle = 'rgba(22,49,59,.86)';
    g.beginPath();
    g.roundRect(x - w / 2, y - 9, w, 18, 9);
    g.fill();
    g.fillStyle = '#f0c766';
    g.beginPath();
    g.arc(x - w / 2 + 11, y, 5, 0.9, 5.4);
    g.arc(x - w / 2 + 14, y, 4.4, 4.7, 1.6, true);
    g.closePath();
    g.fill();
    g.fillStyle = '#f2f6f2';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(t, x - w / 2 + 20, y + 0.5);
  }
}
interface Pin {
  c: number;
  fill: string;
  ink: string;
  ch: string;
}
/** Prayers that wait for an answer, and places a prophecy speaks of. */
function pinned(s: Scene): Pin[] {
  if (!s.now2) return [];
  const out: Pin[] = [];
  if (E.f!.pan?.phase === 'live') {
    for (const q of E.f!.pan.prayers ?? []) {
      out.push({ c: q.c, fill: q.by ? '#a8324a' : '#d9a322', ink: q.by ? '#ffffff' : '#16313b', ch: '!' });
    }
  }
  if (E.f!.game?.phase === 'live') {
    E.f!.game.said.forEach((q, i) => {
      if (q.state === 'open' && q.c >= 0) {
        out.push({ c: q.c, fill: '#f3efdc', ink: '#a8324a', ch: `${i + 1}` });
      }
    });
  }
  return out;
}
const pinBoxes = (s: Scene): Box[] =>
  pinned(s).map(p => {
    const x = s.X(s.m.sx[p.c]);
    const y = s.Y(s.m.sy[p.c]);
    return [x - 11, y - 29, x + 11, y];
  });
function pins(s: Scene) {
  const { g, m } = s;
  for (const p of pinned(s)) {
    const x = s.X(m.sx[p.c]);
    const y = s.Y(m.sy[p.c]) - 15;
    g.fillStyle = p.fill;
    g.strokeStyle = p.ink;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y + 13);
    g.lineTo(x - 7, y + 3);
    g.arc(x, y - 3, 9, 2.45, 0.69);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = p.ink;
    g.font = `800 14px ${SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(p.ch, x, y - 2);
    g.textAlign = 'left';
  }
}
/** Circles and lines while a power is in hand. */
function aims(s: Scene, k: Known) {
  const { g, m, cam, X, Y, now, calm } = s;
  if (!E.busy) return;
  const p: { r?: number } = E.spade ? { r: E.spade.wide } : PW[E.power!];
  if (E.aim >= 0) {
    const r = (calm ? 1 : 1 + 0.12 * Math.sin(now / 240)) * Math.max(16, (p.r ?? 1.5) * cam.z * 0.6);
    for (const [w, c] of [
      [5, 'rgba(22,49,59,.75)'],
      [2.5, '#f4c944'],
    ] as const) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.beginPath();
      g.arc(X(m.sx[E.aim]), Y(m.sy[E.aim]), r, 0, 6.3);
      g.stroke();
    }
  }
  if (k.hover < 0) return;
  const [hx, hy] = [X(m.sx[k.hover]), Y(m.sy[k.hover])];
  if (p.r) {
    g.strokeStyle = 'rgba(255,253,242,.95)';
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    g.beginPath();
    g.arc(hx, hy, p.r * cam.z, 0, 6.3);
    g.stroke();
    g.setLineDash([]);
  }
  const first = E.first ? E.pols.get(E.first) : undefined;
  if (first) {
    g.strokeStyle = '#a8324a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(X(m.sx[first.cap]), Y(m.sy[first.cap]));
    g.lineTo(hx, hy);
    g.stroke();
  }
}
/** The year and the age, written into pictures and films. */
export function caption(q: CanvasRenderingContext2D, width: number) {
  const dark = E.mode === 'night';
  const u = width / 1280;
  q.lineWidth = 8 * u;
  q.lineJoin = 'round';
  q.strokeStyle = dark ? 'rgba(10,20,36,.85)' : 'rgba(238,243,239,.85)';
  q.fillStyle = dark ? '#dfe8ee' : '#16313b';
  const era = [...E.eras].reverse().find(z => z.y <= E.year)?.n ?? '';
  for (const [t, y, size] of [
    [`Year ${Math.round(E.year)}`, 58, 44],
    [era, 90, 24],
  ] as [string, number, number][]) {
    q.font = `${size > 30 ? 800 : 500} ${size * u}px ${SERIF}`;
    q.strokeText(t, 26 * u, y * u);
    q.fillText(t, 26 * u, y * u);
  }
}
