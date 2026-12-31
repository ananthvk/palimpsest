// The page of one war: what it was about, what was foretold, what it cost and how it ended, and the letters that were kept.
// Everything except the letters is read from the records. The letters are written here, but only from what the records say.
import { P, know } from '../../sim/core';
import { wordsOf } from '../../sim/divine/omens';
import { personName } from '../../sim/language';
import { hash } from '../../sim/rng';
import { TK } from '../../sim/tech';
import type { Polity, War, World } from '../../sim/types';
import { outcome } from '../outcome';
import { ANSWERS, ANY_CLAIM, CLAIMS, DRAWN, FRONT, GREETS, LOSERS, REPLIES, THREATS, VICTORS, type Case, type Tone } from './voice';

export interface Letter {
  y: number;
  /** Who wrote it, to whom, and how it came. */ head: string;
  /** Which side, for the colour of its edge. */ side: 'a' | 'd';
  color: number;
  text: string;
}
export interface WarD {
  id: number;
  name: string;
  from: number;
  to: number;
  over: string;
  attackers: string[];
  defenders: string[];
  omen: string;
  facts: string[];
  letters: Letter[];
}
interface Head {
  name: string;
  tr: number[];
  mad: boolean;
  vice?: string;
}
/** Who sat on the throne of a realm in a year. */
function rulerIn(p: Polity, y: number): Head {
  const past = p.reigns.find(r => r.from <= y && r.to >= y);
  if (past && (p.died || y < p.ruler.from)) return past;
  const r = p.ruler;
  return { name: r.name, tr: [r.mart, r.stew, r.dipl, r.piety, r.amb], mad: r.mad, vice: r.vice };
}
const TONES: Tone[] = ['blunt', 'dry', 'smooth', 'pious', 'grand'];
function toneOf(r: Head): Tone {
  if (r.mad) return 'mad';
  if (r.vice === 'pride') return 'grand';
  const top = r.tr.indexOf(Math.max(...r.tr));
  return r.tr[top] > 0.62 ? TONES[top] : 'plain';
}
const ABOUT: Record<string, string> = {
  reclaim: 'lost land',
  faith: 'faith',
  revenge: 'an old wound',
  riches: 'riches',
  goods: 'something one side had and the other needed',
  land: 'land',
  curse: 'a hatred that nobody could explain',
  omen: 'a sign in the sky',
  independence: 'the wish to be a country',
  succession: 'a crown',
  league: 'fear of a realm that had grown too large',
};
const ORDER = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const thousands = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1)} million` : n >= 1 ? `${Math.round(n)} thousand` : `${Math.max(1, Math.round(n * 10)) * 100}`;
const lands = (n: number) => (n === 1 ? 'one province' : `${n} provinces`);
/** Wars that already say in their name which one they are. */
const COUNTED = /^(Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Latest|Last)\b/;
const between = (w: World, W: War) =>
  w.wars.filter(
    x => x && x.from <= W.from && ((x.a[0] === W.a[0] && x.d[0] === W.d[0]) || (x.a[0] === W.d[0] && x.d[0] === W.a[0])),
  );
type End = { how: 'none' | 'drawn' | 'some' | 'all'; won: 'a' | 'd' };
function endOf(w: World, W: War): End {
  const res = W.result;
  if (!W.to) return { how: 'none', won: 'a' };
  // A realm may have changed its style since, but it keeps the heart of its name.
  const who = res.split(/ (?:conquers|wins|becomes) /)[0];
  const is = (p: Polity) => who.includes(p.stem) || who.includes(p.adj);
  const won = is(w.pol[W.a[0]]) ? 'a' : is(w.pol[W.d[0]]) ? 'd' : '';
  const loser = won === 'a' ? w.pol[W.d[0]] : w.pol[W.a[0]];
  if (res.includes('becomes a vassal of')) return { how: 'some', won: won === 'a' ? 'd' : 'a' };
  if (won && res.includes('conquers')) return { how: 'all', won };
  if (won && /wins/.test(res)) return { how: loser.died === W.to ? 'all' : 'some', won };
  return { how: /peace/i.test(res) ? 'drawn' : 'none', won: 'a' };
}

const PAPER = /letter|\bread|writ|sign|treaty|paper|\bpen\b|\bmaps?\b|historians|files|\blist\b|enclosed|account|correct/i;
/** Starts every sentence with a capital, also when it begins with the name of a realm. */
const neat = (t: string) => t.replace(/(^|[.!?] )(the \[\[)/g, (_, a: string, b: string) => `${a}T${b.slice(1)}`);
function lettersOf(w: World, W: War): Letter[] {
  if (w.cfg.real) return [];
  const [A, D] = [w.pol[W.a[0]], w.pol[W.d[0]]];
  // Before anybody could write there were no treaties to sign and no letters to boil.
  const one = (list: ((c: Case) => string)[], slot: number, c: Case, script: boolean): string => {
    const all = list.map(say => say(c));
    const fit = script ? all : all.filter(t => !PAPER.test(t));
    const from = fit.length ? fit : all;
    return from[hash(W.id, slot, 77) % from.length];
  };
  const case_ = (y: number, side: 'a' | 'd'): { c: Case; tone: Tone } => {
    const [m, o] = side === 'a' ? [A, D] : [D, A];
    const me = rulerIn(m, y);
    return {
      c: { me: me.name, you: rulerIn(o, y).name, mine: P(m), yours: P(o), good: W.good },
      tone: toneOf(me),
    };
  };
  const script = w.firsts.writing;
  const written = (p: Polity, y: number) => !!script && script <= y && know(w, p.cap, TK.writing);
  const out: Letter[] = [];
  const put = (y: number, side: 'a' | 'd', from: string, to: string, text: string) => {
    const p = side === 'a' ? A : D;
    const how = written(p, y) ? '' : ', learned by heart by a messenger';
    out.push({ y, side, color: p.color, head: `${from} to ${to}${how}`, text: neat(text) });
  };
  const first = case_(W.from, 'a');
  const omen = wordsOf(W);
  const before = COUNTED.test(W.name) ? 0 : between(w, W).length;
  const [sa, sd] = [written(A, W.from), written(D, W.from)];
  put(
    W.from,
    'a',
    first.c.me,
    first.c.you,
    [
      one(GREETS[first.tone], 1, first.c, sa),
      one(CLAIMS[W.cause] ?? ANY_CLAIM, 2, first.c, sa),
      ...(omen ? [`The priests have been asked. “${omen.say},” they say. I think that is clear enough`] : []),
      ...(before > 2 ? [`This will be the ${ORDER[before] ?? 'next'} war between us, if anybody is still counting`] : []),
      one(THREATS[first.tone], 3, first.c, sa),
    ].join('. '),
  );
  const reply = case_(W.from, 'd');
  const answer = ANSWERS[W.cause];
  put(
    W.from,
    'd',
    reply.c.me,
    reply.c.you,
    [...(answer ? [one(answer, 4, reply.c, sd)] : []), one(REPLIES[reply.tone], 5, reply.c, sd)].join('. '),
  );
  const until = W.to || w.year;
  if (until - W.from >= 2) out.push(soldier(w, W, written));
  const end = endOf(w, W);
  if (end.how === 'none') return out;
  const lost = end.won === 'a' ? 'd' : 'a';
  // On the day the other realm ends there is nobody left to write to.
  const X = case_(W.to, end.won);
  if (end.how === 'all') {
    put(W.to, end.won, X.c.me, `the people of ${X.c.yours}`, one(VICTORS[X.tone].all, 6, X.c, written(end.won === 'a' ? A : D, W.to)));
  } else if (end.how === 'drawn') {
    put(W.to, 'a', X.c.me, X.c.you, one(DRAWN[X.tone], 6, X.c, written(A, W.to)));
  } else {
    const L = case_(W.to, lost);
    put(W.to, end.won, X.c.me, X.c.you, one(VICTORS[X.tone].some, 6, X.c, written(end.won === 'a' ? A : D, W.to)));
    put(W.to, lost, L.c.me, L.c.you, one(LOSERS[L.tone], 7, L.c, written(lost === 'a' ? A : D, W.to)));
  }
  return out;
}
/** Somebody who has to be there writes home. */
function soldier(
  w: World,
  W: War,
  written: (p: Polity, y: number) => boolean,
): Letter {
  const one = (list: string[], slot: number) => list[hash(W.id, slot, 77) % list.length];
  const side = hash(W.id, 8, 77) % 2 ? 'a' : 'd';
  const p = w.pol[side === 'a' ? W.a[0] : W.d[0]];
  const gain = side === 'a' ? W.takenA - W.takenD : W.takenD - W.takenA;
  const dice = { rng: hash(W.id, 9, 77) } as World;
  const name = personName(dice, w.langs, w.cultures[p.cul].lang, false);
  const y = W.from + 1;
  const where = gain > 0 ? FRONT.far : gain < 0 ? FRONT.back : FRONT.still;
  return {
    y,
    side,
    color: p.color,
    head: `${name}, a soldier of ${P(p)}, to those at home${written(p, y) ? '' : ', carried by somebody going that way'}`,
    text: [one(where, 10), one(W.hungry ? FRONT.hungry : FRONT.why, 11), one(FRONT.end, 12)].join('. ') + `. ${name}`,
  };
}

export function warPage(w: World, id: number): WarD | null {
  const W = w.wars[id];
  if (!W) return null;
  const [A, D] = [w.pol[W.a[0]], w.pol[W.d[0]]];
  const omen = wordsOf(W);
  const nth = COUNTED.test(W.name) ? 0 : between(w, W).length;
  const years = (W.to || w.year) - W.from;
  const x = W.result ? outcome(w, W) : '';
  return {
    id,
    name: W.name,
    from: W.from,
    to: W.to,
    over: W.good ?? ABOUT[W.cause] ?? '',
    attackers: W.a.map(q => P(w.pol[q])),
    defenders: W.d.map(q => P(w.pol[q])),
    omen: omen ? `Before it began ${omen.by} was told: “${omen.say}.” “${omen.read},” said ${omen.by}` : '',
    facts: [
      W.to
        ? `It lasted ${years < 1 ? 'less than a year' : years === 1 ? 'one year' : `${years} years`}. ${x}`
        : `It has gone on for ${years < 1 ? 'less than a year' : years === 1 ? 'one year' : `${years} years`}, and nobody has asked for terms`,
      ...(W.dead > 0.05 ? [`About ${thousands(W.dead)} people have died in it`] : []),
      ...(W.takenA || W.takenD
        ? [
            `${[W.takenA && `${P(A)} and its friends took ${lands(W.takenA)}`, W.takenD && `${P(D)} and its friends took ${lands(W.takenD)}`].filter(Boolean).join(', and ').replace(/^the /, 'The ')} in the fighting`,
          ]
        : []),
      ...(W.hungry ? ['Its soldiers starved, because the bread did not reach them'] : []),
      ...(nth > 1 ? [`It is the ${ORDER[nth] ?? `${nth}th`} war between the two`] : []),
    ],
    letters: lettersOf(w, W),
  };
}
export interface WarRow {
  id: number;
  name: string;
  from: number;
  to: number;
  a: string;
  d: string;
  /** Beside the bloodiest, 0 to 1. */ blood: number;
  end: string;
}
const row = (w: World, W: War, most: number): WarRow => ({
  id: W.id,
  name: W.name,
  from: W.from,
  to: W.to,
  a: P(w.pol[W.a[0]]),
  d: P(w.pol[W.d[0]]),
  blood: W.dead / most,
  end: W.result ? outcome(w, W) : '',
});
const table = (w: World, list: War[]): WarRow[] => {
  const most = Math.max(0.1, ...list.map(W => W.dead));
  return list.map(W => row(w, W, most));
};
/** Every war that is being fought, and the worst of all time. */
export function allWars(w: World): { now: WarRow[]; worst: WarRow[]; count: number } {
  const all = w.wars.filter(W => W);
  return {
    now: table(
      w,
      all.filter(W => !W.to).sort((p, q) => q.dead - p.dead || p.id - q.id),
    ),
    worst: table(
      w,
      all
        .filter(W => W.to)
        .sort((p, q) => q.dead - p.dead || p.id - q.id)
        .slice(0, 30),
    ),
    count: all.length,
  };
}
/** The wars of one realm, the latest first. */
export const realmWars = (w: World, pol: number): WarRow[] =>
  table(
    w,
    w.wars
      .filter(W => W && (W.a.includes(pol) || W.d.includes(pol)))
      .reverse()
      .slice(0, 12),
  );
