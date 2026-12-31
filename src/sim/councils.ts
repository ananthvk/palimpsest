// What a council of a faith meets about. Never picked for its own sake: the question is one the faith has at that moment, such as
// a sickness, a daughter faith, neighbours who pray elsewhere or a war among its own. The question and the temper of the head
// decide together whether the faith comes home narrower or kinder.
import { F, P, V, fresh } from './core';
import { TK, has } from './tech';
import { chance, wpick } from './rng';
import { clamp } from './dmath';
import type { See } from './clergy';
import type { City, Religion, World } from './types';

interface Question {
  /** How much it presses, against the others. */ weight: number;
  /** Above zero it pushes towards strictness, below zero towards kindness. */ lean: number;
  /** What brought them together. */ about: string;
  strict: string[];
  kind: string[];
}
const townsOf = (w: World, r: Religion) =>
  w.cities.filter(c => c && !c.dead && w.rel[c.cell] === r.id && w.own[c.cell]);

/** Sickness in the towns of the faith. Somebody has to say whose fault it is. */
function sickness(w: World, towns: City[]): Question | null {
  const ill = towns.filter(c => w.plag[c.cell] > 0).sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  if (!ill) return null;
  return {
    weight: 2,
    lean: 0,
    about: `the sickness in ${V(ill)}`,
    strict: ['It is a punishment, they find, and those who doubted earned it for everybody', 'They order fasting, and look for the guilty'],
    kind: ['They find that nobody earned it, and open the temples to the sick', 'Whoever nurses a stranger is to be thanked in the prayers'],
  };
}
/** A faith that broke away and still lives. */
function daughter(w: World, r: Religion): Question | null {
  const left = w.religions
    .filter(x => x && !x.died && !x.folk && x.parents.includes(r.id) && x.cells > 8)
    .sort((a, b) => b.cells - a.cells || a.id - b.id)[0];
  if (!left) return null;
  return {
    weight: w.year - left.born < 150 ? 2 : 0.7,
    lean: w.year - left.born < 60 ? 0.3 : -0.2,
    about: `${F(left)}, which broke away in ${left.born}`,
    strict: ['Those who left are to be called strangers, also at a funeral', 'The list of their mistakes is read aloud, and takes until evening'],
    kind: ['Those who left are to be called cousins', 'The quarrel is found to be smaller than it was remembered'],
  };
}
/** Towns where another faith is kept next door. */
function neighbours(w: World, towns: City[], r: Religion): Question | null {
  const beside = new Map<number, City[]>();
  for (const c of towns) {
    const other = w.rel2[c.cell];
    if (!other || other === r.id || w.rmix[c.cell] < 0.12 || !w.religions[other]) continue;
    beside.set(other, [...(beside.get(other) ?? []), c]);
  }
  const most = [...beside].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])[0];
  if (!most) return null;
  const [other, where] = most;
  const large = where.sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  return {
    weight: 0.6 + (2 * where.length) / towns.length,
    lean: -0.1,
    about: `those in ${V(large)} who keep to ${F(w.religions[other])}`,
    strict: ['Nobody may marry them, and nobody may ask why', 'They may be traded with, but not eaten with'],
    kind: ['They too have souls, it is decided by a few votes', 'It is allowed to wish them a good feast day'],
  };
}
/** Two realms of one faith at war, each praying to win. */
function kinWar(w: World, r: Religion): Question | null {
  for (const id of w.active) {
    const { a, d } = w.wars[id];
    const x = a.find(q => w.pol[q].rel === r.id);
    const y = d.find(q => w.pol[q].rel === r.id);
    if (!x || !y) continue;
    return {
      weight: 1.8,
      lean: -0.3,
      about: `the war between ${P(w.pol[x])} and ${P(w.pol[y])}, who both pray to win it`,
      strict: ['One of them must be praying wrongly, and both are told to look into it', 'They agree that such a war is a sign of slack prayers, and tighten them'],
      kind: ['Prayers for victory are to be replaced by prayers for an end', 'Priests of both sides share a table, and leave with fewer enemies'],
    };
  }
  return null;
}
/** Knowledge that sits badly with a teaching. The newest is the most upsetting. */
const UPSETTING: [keyof typeof TK, string][] = [
  ['genes', 'what the scholars say about how living things are made'],
  ['enlighten', 'people who say that they need no priest to think'],
  ['science', 'scholars who ask for proof'],
  ['printing', 'holy books that anybody can print'],
  ['philosophy', 'thinkers who answer a question with another'],
];
function learning(w: World, s: See): Question | null {
  const hit = UPSETTING.find(([k]) => has(w.k0[s.at], w.k1[s.at], TK[k]));
  if (!hit) return null;
  return {
    weight: 0.8,
    lean: 0.1,
    about: hit[1],
    strict: ['What was true before is still true, they declare, and shut the book', 'It may be known, but it may not be said in a temple'],
    kind: ['They find room for it between two older truths', 'A truth found by somebody else is allowed to be one'],
  };
}
/** Fewer people than there were. */
function decline(r: Religion): Question | null {
  if (r.peak < 40 || r.cells > r.peak * 0.7) return null;
  return {
    weight: 1.4,
    lean: 0.1,
    about: 'the temples that stand empty',
    strict: ['The people have grown soft, they find, and so has the teaching. Only one of them can be mended here', 'Better few and faithful, they say, and make sure of the few',
      'Whoever stays away is to be asked why, at home and in the evening',
    ],
    kind: ['They ask what would be lost by being kinder. Nobody has an answer ready', 'Whoever comes back is to be asked nothing',
      'The hymns are cut by half, and the doors are left open',
    ],
  };
}
/** When nothing presses, priests still disagree about what their own words mean. */
function wording(w: World, r: Religion): Question {
  const words = r.tenets.length ? r.tenets[(w.year + r.id) % r.tenets.length] : '';
  return {
    weight: 0.5,
    lean: 0,
    about: words ? `what is meant by “${words}”` : `what ${r.god} wants`,
    strict: ['There turns out to be one right reading, and a list of the wrong ones', 'It means what it says, they decide, and will be enforced'],
    kind: ['Several readings are allowed, some of them opposites', 'It was meant kindly, they decide'],
  };
}
/** Holds a council: makes the faith stricter or kinder, and gives back what is told of it. */
export function council(w: World, r: Religion, s: See, seat: City, head: string): string {
  const towns = townsOf(w, r);
  const asked = [
    sickness(w, towns),
    daughter(w, r),
    neighbours(w, towns, r),
    kinWar(w, r),
    learning(w, s),
    decline(r),
    wording(w, r),
  ].filter(q => q !== null);
  const q = wpick(w, asked, x => x.weight) ?? wording(w, r);
  const strict = chance(w, clamp((s.head.loyal + s.head.amb) / 2 + q.lean, 0.08, 0.92));
  r.zeal = clamp(r.zeal + 0.07, 0.12, 1);
  r.toler = clamp(r.toler + (strict ? -0.1 : 0.1), 0.02, 0.98);
  const met = fresh(w, [
    `${head} calls a council of ${F(r)} to ${V(seat)}, about ${q.about}`,
    `A council of ${F(r)} meets in ${V(seat)} over ${q.about}`,
    `The priests of ${F(r)} come to ${V(seat)} to talk about ${q.about}`,
  ]);
  return `${met}. ${fresh(w, strict ? q.strict : q.kind)}`;
}
