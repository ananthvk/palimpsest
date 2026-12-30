// Spies. A realm that can write and pay sends quiet people to its rivals. They carry home what is known there, stir up
// whoever is unhappy, and are sometimes caught, sometimes turned, and sometimes blamed on the wrong neighbour.
// The player sees what happened. The realms act on what they think happened.
import { chance, pick, rnd, wpick } from './rng';
import { clamp } from './dmath';
import { P, V, ev, fresh, learn } from './core';
import { NT, TECHS, TK, canLearn, has } from './tech';
import { INTRIGUE, loud, note, person, wrong } from './nobles';
import { blocsOf } from './blocs';
import { partyName } from './court';
import { foes, life, relOf } from './realm';
import { war } from './war';
import type { Polity, World } from './types';

export interface Ring {
  id: number;
  by: number;
  /** The realm it works in, and the town it lives in. */ on: number;
  at: number;
  from: number;
  skill: number;
  /** Who runs it, and what the neighbours think they do. */ name: string;
  cover: string;
  /** It works for the other side since this year, and its masters do not know. */ turned?: number;
  jobs: number;
  last: string;
}
/** Someone waiting in a cell to be swapped. */
export interface Captive {
  name: string;
  by: number;
  held: number;
  y: number;
}
export interface Spies {
  next: number;
  rings: Ring[];
  cells: Captive[];
  /** What was done, by whom, and what was believed. For the player, who sees the truth. */
  log: { y: number; by: number; on: number; s: string }[];
}
const COVERS = [
  'a dealer in buttons',
  'a teacher of music',
  'a dentist',
  'a wine merchant',
  'a painter of horses',
  'the second cook',
  'a translator',
  'a mender of clocks',
  'a widow with many cousins',
  'a seller of maps',
];
/** How secrets travel, from the newest thing a realm knows. Each step makes its people harder to catch. */
const MEANS: [string, number, string][] = [
  ['space', 0.3, 'eyes in orbit'],
  ['computers', 0.26, 'broken codes'],
  ['radio', 0.2, 'listeners on the radio'],
  ['telegraph', 0.15, 'an embassy with a wire'],
  ['printing', 0.1, 'an embassy with curtains'],
  ['math', 0.06, 'letters in cipher'],
  ['writing', 0, 'letters in false names'],
];
export const means = (p: Polity) => MEANS.find(([k]) => has(p.k0, p.k1, TK[k]));

const book = (w: World): Spies => (w.spies ??= { next: 1, rings: [], cells: [], log: [] });
function record(w: World, by: number, on: number, s: string, i = 0) {
  note(book(w).log, { y: w.year, by, on, s }, 160);
  ev(w, 'state', i, s, w.pol[on].cap);
}
const who = (r: Ring) => `${r.name}, ${r.cover},`;

function send(w: World, p: Polity) {
  const way = means(p);
  if (!way || p.cells < INTRIGUE.least || p.gold < p.income * 0.6) return;
  const S = book(w);
  const mine = S.rings.filter(r => r.by === p.id);
  const most = 1 + (p.cells > 120 ? 1 : 0) + (has(p.k0, p.k1, TK.radio) ? 1 : 0);
  if (mine.length >= most || !chance(w, INTRIGUE.spy * (0.6 + p.ruler.dipl) * 3)) return;
  const foe = new Set(blocsOf(w, p.id).map(b => b.foe));
  const t = wpick(w, [...p.relto], ([q, r]) => {
    const o = w.pol[q];
    if (o.died || !w.courts?.[q] || r.border < 0.5 || mine.some(m => m.on === q)) return 0;
    const ahead = (o.k0 & ~p.k0 ? 0.4 : 0) + (o.k1 & ~p.k1 ? 0.4 : 0);
    return Math.max(0, 0.15 - r.op) + ahead * 0.5 + (foe.has(q) ? 0.6 : 0) + (r.gr > 0.3 ? 0.3 : 0);
  });
  if (!t) return;
  const o = w.pol[t[0]];
  p.gold -= p.income * 0.5;
  const h = person(w, p.cul);
  S.rings.push({
    id: S.next++,
    by: p.id,
    on: o.id,
    at: o.cap,
    from: w.year,
    skill: clamp(0.15 + 0.35 * h.wile + 0.25 * p.ruler.dipl + way[1]),
    name: h.name,
    cover: pick(w, COVERS),
    jobs: 0,
    last: '',
  });
}

// Jobs --------------------------------------------------------------------------------------------------------------

interface Job {
  odds: (w: World, r: Ring, a: Polity, o: Polity) => number;
  /** How likely it is to end badly, against 1 for ordinary work. */ risk: number;
  /** What was attempted, for the one who is caught at it. */ at: string;
  act: (w: World, r: Ring, a: Polity, o: Polity) => string;
}
const lessons = (w: World, a: Polity, o: Polity) => {
  const out: number[] = [];
  for (let t = 0; t < NT; t++) {
    if (has(o.k0 & ~a.k0, o.k1 & ~a.k1, t) && canLearn(a.k0, a.k1, t)) out.push(t);
  }
  return out;
};
const JOBS: Job[] = [
  {
    odds: (w, _r, a, o) => (lessons(w, a, o).length ? 1 : 0),
    risk: 0.9,
    at: 'copying plans that were not theirs',
    act: (w, r, a, o) => {
      const t = pick(w, lessons(w, a, o));
      if (!chance(w, 1.4 / (1 + TECHS[t].era * 0.45))) {
        return `${who(r)} copies half a drawing and has to run`;
      }
      learn(w, a.cap, t);
      const k = TECHS[t].name.toLowerCase();
      return fresh(w, [
        `${who(r)} carries the secret of ${k} out of ${P(o)} in a hollow loaf. ${P(a)} is grateful, and has it by spring`,
        `${P(a)} works out ${k} surprisingly quickly. ${who(r)} had spent years in ${P(o)}, looking over shoulders`,
        `Somebody in ${P(o)} talks about ${k} at dinner, and ${who(r)} listens. ${P(a)} knows it now`,
      ]);
    },
  },
  {
    odds: (w, _r, a, o) =>
      relOf(a, o.id).op < 0.05 && w.courts![o.id]?.parties.some(f => f.mood < 0) ? 1 : 0,
    risk: 1,
    at: 'paying the enemies of the crown',
    act: (w, r, a, o) => {
      const f = w.courts![o.id].parties.filter(q => q.mood < 0).sort((x, y) => x.mood - y.mood)[0];
      f.mood = clamp(f.mood - 0.2, -1, 1);
      f.raw += 0.03;
      w.unrest[f.at] = clamp(w.unrest[f.at] + 0.08);
      const s = fresh(w, [
        `${who(r)} brings silver from ${P(a)} to ${partyName(f)} in ${P(o)}. Nobody asks what it is for`,
        `${P(a)} pays the debts of ${f.head.name} of ${partyName(f)}. In ${P(o)}, only ${who(r)} knows`.replace(
          /,$/,
          '',
        ),
      ]);
      note(w.courts![o.id].log, [w.year, s]);
      return s;
    },
  },
  {
    odds: (w, _r, a, o) => (foes(w, a.id, o.id) ? 3 : 0),
    risk: 1.2,
    at: 'drawing the walls from too close',
    act: (w, r, a, o) => {
      const W = w.active
        .map(i => w.wars[i])
        .find(q => q.a.concat(q.d).includes(a.id) && q.a.concat(q.d).includes(o.id));
      if (W) {
        if (W.a.includes(o.id)) W.exA += 0.06;
        else W.exD += 0.06;
      }
      return fresh(w, [
        `${who(r)} sells ${P(a)} the marching orders of ${P(o)}. An army arrives where it is already expected`,
        `The generals of ${P(a)} read the letters of ${P(o)} at breakfast, thanks to ${who(r)} who never seems to sleep`,
      ]);
    },
  },
  {
    odds: (w, _r, a, o) => (relOf(a, o.id).op < -0.05 ? 0.7 : 0),
    risk: 0.6,
    at: 'spreading stories about the ruler',
    act: (w, r, a, o) => {
      o.legit = clamp(o.legit - 0.03, 0.02);
      const friend = [...o.relto].find(([q, x]) => q !== a.id && x.op > 0.15 && !w.pol[q].died);
      if (friend && chance(w, 0.5)) {
        const q = w.pol[friend[0]];
        relOf(q, o.id).op = clamp(relOf(q, o.id).op - 0.2, -1, 1);
        return `${who(r)} shows ${P(q)} a letter in which ${P(o)} calls it a swamp with a flag. ${P(a)} had it written`;
      }
      return fresh(w, [
        `A song about ${o.ruler.name} is heard all over ${P(o)}. ${who(r)} wrote it, and ${P(a)} paid by the verse`,
        `People in ${P(o)} hear that ${o.ruler.name} is ill, broke, or both. It started with ${who(r)} on orders from ${P(a)}`,
      ]);
    },
  },
  {
    odds: (w, r, a, o) =>
      !o.ruler.mind && relOf(a, o.id).op < -0.35 && r.skill > 0.45 && o.ruler.amb > 0.45 ? 0.16 : 0,
    risk: 2.4,
    at: 'carrying a knife to a dinner',
    act: (w, r, a, o) => {
      const was = o.ruler.name;
      const court = w.pol.length;
      life(w, o, pick(w, ['a fever nobody else had', 'fell down the only stairs', 'poisoned, but by whom']));
      void court;
      // They look for a culprit, and take the one they like least.
      const guess = suspect(w, o, a);
      const right = guess === a || !guess;
      if (guess) {
        wrong(w, o, guess, `It had ${was} killed, or so they believe`, 0.3, right ? undefined : a.id);
      }
      return `${was} of ${P(o)} dies suddenly. It was ${who(r)} sent by ${P(a)}${right ? (guess ? ', and everybody guesses' : '') : `. ${P(o)} is certain that it was ${P(guess!)}`}`;
    },
  },
];
/** Whom a realm blames when it does not know: often the truth, otherwise its favourite enemy. */
function suspect(w: World, o: Polity, truth: Polity): Polity | null {
  if (chance(w, 0.55)) return truth;
  let worst: Polity | null = null;
  let op = 0;
  for (const [q, r] of o.relto) {
    if (q !== truth.id && !w.pol[q].died && r.op < op) {
      op = r.op;
      worst = w.pol[q];
    }
  }
  return worst;
}
function caught(w: World, r: Ring, a: Polity, o: Polity, at: string) {
  const S = book(w);
  const off = () => (S.rings = S.rings.filter(q => q !== r));
  const x = rnd(w);
  if (x < 0.22) {
    r.turned = w.year;
    record(
      w,
      a.id,
      o.id,
      `${P(o)} catches ${who(r)} ${at}, and offers a choice. The letters to ${P(a)} go on as before, but ${P(o)} writes them now`,
      loud(o, 1),
    );
    return;
  }
  off();
  const guess = suspect(w, o, a);
  if (guess && guess !== a) {
    record(
      w,
      a.id,
      o.id,
      `${who(r)} is caught ${at} in ${P(o)}, and swears to be from ${P(guess)}. ${P(o)} believes it. It was ${P(a)}`,
      loud(o, 1),
    );
    wrong(w, o, guess, `It sent ${r.name} to spy on them, or so they believe`, 0.12, a.id);
    return;
  }
  const back = S.cells.find(c => c.held === a.id && c.by === o.id);
  if (back) {
    S.cells = S.cells.filter(c => c !== back);
    relOf(a, o.id).op = clamp(relOf(a, o.id).op + 0.06, -1, 1);
    relOf(o, a.id).op = clamp(relOf(o, a.id).op + 0.06, -1, 1);
    record(
      w,
      a.id,
      o.id,
      fresh(w, [
        `On a bridge between ${P(a)} and ${P(o)}, ${r.name} walks one way and ${back.name} walks the other. They nod`,
        `${P(o)} gives back ${r.name} and gets back ${back.name}, who sat in a cell in ${P(a)} for ${Math.max(1, w.year - back.y)} years`,
      ]),
      loud(o, 1),
    );
    return;
  }
  wrong(w, o, a, `It sent ${r.name} to spy on them`, 0.12);
  const rl = relOf(o, a.id);
  if (
    rl.op < -0.45 &&
    rl.border > 0.5 &&
    rl.truce < w.year &&
    !o.wars &&
    !o.over &&
    o.mil > a.mil * 0.8 &&
    chance(w, 0.12)
  ) {
    record(
      w,
      a.id,
      o.id,
      `${who(r)} is caught ${at} in ${P(o)}. The papers name ${P(a)}, and that is the last drop`,
      loud(o, 1),
    );
    war(w, o, a, 'revenge');
    return;
  }
  if (x < 0.65) {
    note(S.cells, { name: r.name, by: a.id, held: o.id, y: w.year }, 40);
    record(
      w,
      a.id,
      o.id,
      `${P(o)} catches ${who(r)} ${at}, and keeps the prisoner. ${P(a)} has never heard of any such person`,
    );
  } else {
    record(
      w,
      a.id,
      o.id,
      fresh(w, [
        `${P(o)} hangs ${r.name}, who was ${r.cover} until last week and worked for ${P(a)}`,
        `${who(r)} is caught ${at} in ${P(o)} and shot, or beheaded, or fell. Accounts differ. ${P(a)} sends no flowers`,
      ]),
    );
  }
}
function work(w: World, r: Ring) {
  const a = w.pol[r.by];
  const o = w.pol[r.on];
  r.skill = clamp(r.skill + 0.01, 0, 0.95);
  a.gold -= Math.max(0, a.income) * 0.03;
  if (!chance(w, INTRIGUE.job)) return;
  if (r.turned) {
    // A turned spy sends home what the other side wants read.
    const W = w.active
      .map(i => w.wars[i])
      .find(q => (q.a.includes(a.id) && q.d.includes(o.id)) || (q.d.includes(a.id) && q.a.includes(o.id)));
    if (W) {
      if (W.a.includes(a.id)) W.exA += 0.06;
      else W.exD += 0.06;
      record(
        w,
        a.id,
        o.id,
        `The army of ${P(a)} marches to a ford that is not there. ${r.name}, their best source in ${P(o)}, has been bought for years`,
        loud(a, 1),
      );
    } else if (chance(w, 0.12)) {
      book(w).rings = book(w).rings.filter(q => q !== r);
      record(
        w,
        a.id,
        o.id,
        `${P(a)} finally reads the letters of ${r.name} side by side and sees whose they are. For ${w.year - r.turned} years it had paid ${P(o)} to lie to it`,
        loud(a, 1),
      );
    }
    return;
  }
  const j = wpick(w, JOBS, q => q.odds(w, r, a, o));
  if (!j) return;
  const guard = 0.45 + 0.6 * o.ruler.dipl + (means(o)?.[1] ?? 0);
  if (chance(w, INTRIGUE.caught * j.risk * guard * (1.35 - r.skill))) return caught(w, r, a, o, j.at);
  r.jobs++;
  r.last = j.act(w, r, a, o);
  record(w, a.id, o.id, r.last, j.risk > 2 ? loud(o) : 0);
}
export function spies(w: World) {
  const S = book(w);
  S.rings = S.rings.filter(r => {
    const a = w.pol[r.by];
    const o = w.pol[r.on];
    return !a.died && !o.died && !!w.courts?.[r.on] && w.year - r.from < 60 && a.gold > -a.income;
  });
  S.cells = S.cells.filter(c => !w.pol[c.by].died && !w.pol[c.held].died && w.year - c.y < 40);
  for (const id of w.alive) if ((w.year + id) % 4 === 2) send(w, w.pol[id]);
  for (const r of [...S.rings]) if ((w.year + r.id) % 4 === 0) work(w, r);
}
void V;
