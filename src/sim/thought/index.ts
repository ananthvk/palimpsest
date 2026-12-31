// How peoples change their minds. Every few years each people weighs each great question again.
import { clamp } from '../dmath';
import { chance, pick } from '../rng';
import { C, P, ev, fresh, woven } from '../core';
import { has } from '../tech';
import { note, person } from '../nobles';
import { quake } from '../land';
import { QUESTIONS, QUESTION_KEYS, thoughtOf, type QuestionKey } from './questions';
import { PICTURES, carrierOf } from './pictures';
import { voyages } from './voyage';
import type { Polity, World } from '../types';

export const THOUGHT = {
  /** Years between two looks at the same question. */ every: 5,
  /** How fast proof convinces, for a year. */ pull: 0.016,
  /** How hard those who live by the old answer push, for a year. */ push: 0.05,
  /** How fast an idea crosses a border. */ spread: 0.008,
  /** Chance a year that whatever holds up a flat world moves. */ stir: 0.006,
};
/** From here on a question is asked aloud, and from here on it is settled. */
const ASKED = 0.1;
const SETTLED = 0.5;

/** How much the old answer is worth to those who speak for it. */
function guard(w: World, p: Polity, foe: 'temple' | 'guilds') {
  if (foe === 'guilds') return 0.25 * (1 - w.cultures[p.cul].tr[2]) + 0.15 * p.unrest;
  const r = w.religions[p.rel];
  return r.folk ? 0.06 : r.hier * r.zeal * (w.courts?.[p.id]?.temple.mode === 'apart' ? 0.3 : 1);
}
function weigh(w: World, p: Polity, k: QuestionKey) {
  const q = QUESTIONS[k];
  const c = w.cultures[p.cul];
  const views = (thoughtOf(w).views[k] ??= []);
  const was = views[c.id] ?? 0;
  let proof = q.seen?.(w, c, p) ?? 0;
  for (const [t, loud] of q.proof) if (has(p.k0, p.k1, t)) proof += loud;
  let heard = 0;
  for (const [id] of p.relto) {
    const o = w.pol[id];
    if (!o.died && o.cul !== c.id) heard = Math.max(heard, (views[o.cul] ?? 0) - was);
  }
  if (!proof && heard < 0.2) return;
  const wall = guard(w, p, q.foe);
  const pull = proof * THOUGHT.pull * (0.35 + c.tr[2]) + heard * THOUGHT.spread;
  const now = (views[c.id] = clamp(
    was + THOUGHT.every * (pull * (1 - was) - (was < SETTLED ? THOUGHT.push * wall * was : 0)),
  ));
  if (was < ASKED && now >= ASKED) speak(w, p, k);
  else if (was < SETTLED && now >= SETTLED) turn(w, p, k);
  else if (now > ASKED && now < SETTLED && chance(w, 0.035 * wall)) punish(w, p, k);
}
const keep = (w: World, k: QuestionKey, c: number, s: string) =>
  note(thoughtOf(w).log, { k, y: w.year, c, s }, 90);
function speak(w: World, p: Polity, k: QuestionKey) {
  const first = !thoughtOf(w).log.some(x => x.k === k);
  const s = `${fresh(w, QUESTIONS[k].first(person(w, p.cul).name, w))}. This is in ${P(p)}`;
  if (!first) return;
  keep(w, k, p.cul, s);
  ev(w, 'tech', 2, s, p.cap);
}
/** Those who live by the old answer have the law on their side for now. */
function punish(w: World, p: Polity, k: QuestionKey) {
  const q = QUESTIONS[k];
  const views = thoughtOf(w).views[k]!;
  const who = person(w, p.cul).name;
  const claim = `“${q.now(w)}”`;
  let s: string;
  if (q.foe === 'guilds') {
    const mills = k === 'machines';
    p.unrest = clamp(p.unrest + 0.05);
    s = mills
      ? pick(w, [
          `At night in ${P(p)} the hand workers break into a mill with hammers. The machines do not defend themselves`,
          `The guilds of ${P(p)} march with their tools over their shoulders. Eleven looms are found in the river`,
        ])
      : `The physicians of ${P(p)} strike ${who} from their list for saying ${claim}. The dead are not asked`;
  } else {
    const r = w.religions[p.rel];
    const hard = r.zeal * p.ruler.piety;
    if (hard > 0.45) {
      s = fresh(w, [
        `${who} says ${claim} in ${P(p)}, and is burned for it with the notes. Two copies had already left the country`,
        `For teaching ${claim}, ${who} is walled up in ${P(p)}. Students bring lunch to the wall for a year, and take dictation`,
        `${who} is drowned in ${P(p)} for ${claim}. The judge asks for the manuscript, and is seen reading it`,
      ]);
      const out = [...p.relto].map(([id]) => w.pol[id]).find(o => !o.died && o.cul !== p.cul);
      if (out) views[out.cul] = clamp((views[out.cul] ?? 0) + 0.04);
    } else if (hard > 0.25) {
      s = fresh(w, [
        `${who} of ${P(p)} is shown the instruments and takes back ${claim}. Outside, ${who} says it again, quietly`,
        `${who} may live, rules the court of ${r.god} in ${P(p)}, but not in a town with a printer. The crime was ${claim}`,
        `${who} loses a post, a house and most friends in ${P(p)} for writing ${claim}. The book sells well`,
      ]);
    } else {
      s = fresh(w, [
        `The priests of ${r.god} in ${P(p)} ask ${who} not to repeat ${claim} until they have read it. They are slow readers`,
        `A public debate in ${P(p)}: ${who} for ${claim}, a priest of ${r.god} against. Both sides sell pies`,
      ]);
    }
  }
  views[p.cul] = Math.max(ASKED, views[p.cul] - 0.05);
  if (p.cells > 60) keep(w, k, p.cul, s);
  ev(w, q.foe === 'guilds' ? 'culture' : 'faith', p.cells > 60 ? 1 : 0, s, p.cap);
}
/** Those who come after the first do not need the argument again. What is told is who they had it from, and how late they are. */
function comeRound(w: World, p: Polity, k: QuestionKey, before: number): string {
  const { views, log } = thoughtOf(w);
  const own = C(w.cultures[p.cul]);
  const ask = QUESTIONS[k].ask;
  const taught = [...p.relto.keys()].map(id => w.pol[id]).filter(o => !o.died && o.cul !== p.cul && (views[k]![o.cul] ?? 0) >= SETTLED);
  const near = taught.length ? C(w.cultures[taught.reduce((a, b) => (b.pop > a.pop ? b : a)).cul]) : '';
  const since = log.find(x => x.k === k);
  const late = since ? w.year - since.y : 0;
  return woven(
    w,
    [
      `“${ask}” The ${own} answer it the new way now`,
      `“${ask}” is no longer a question among the ${own}`,
      `“${ask}” has a new answer in the schools of ${P(p)}`,
      ...(near ? [`“${ask}” The ${own} have the new answer from the ${near}`] : []),
    ],
    [
      before === 1 ? '. One people had got there before them' : `. ${before} peoples had got there before them`,
      ...(late > 20 ? [`, ${late} years after it was first asked out loud`] : []),
      `. In ${P(p)} the old are allowed to keep the old one`,
      ...(p.unrest > 0.4 ? [`. ${P(p)} has louder quarrels to attend to`] : []),
      ...(w.religions[p.rel].folk ? [] : [`. The priests of ${w.religions[p.rel].god} say that they never said otherwise`]),
    ],
  );
}
function turn(w: World, p: Polity, k: QuestionKey) {
  const q = QUESTIONS[k];
  const c = w.cultures[p.cul];
  const before = thoughtOf(w).views[k]!.filter((v, id) => id !== c.id && v >= SETTLED).length;
  const now = q.now(w);
  const s = before ? comeRound(w, p, k, before) : `The ${C(c)} change their minds. ${now}. ${pick(w, q.turn(w))}`;
  // A people that gave up one certainty holds the next a little looser.
  c.tr[2] = clamp(c.tr[2] + 0.03);
  if (q.foe === 'temple' && !w.religions[p.rel].folk) {
    w.religions[p.rel].zeal = clamp(w.religions[p.rel].zeal - 0.03, 0.05);
  }
  if (before < 4) keep(w, k, c.id, s);
  ev(w, 'tech', before ? 0 : 2, s, p.cap);
}
/** What holds up a flat world is alive, or at least not still. */
function stir(w: World) {
  const c = carrierOf(w);
  if (!c || !chance(w, THOUGHT.stir)) return;
  const at = w.m.landCells[Math.floor(w.m.landCells.length * ((w.year * 0.618034) % 1))];
  ev(w, 'nature', w.thought?.under ? 1 : 0, `${PICTURES[c.key].stirs!(c.it)}. Above, people run outside`, at);
  quake(w, at, false);
}
export function thought(w: World) {
  voyages(w);
  if (!w.m.round) stir(w);
  let homes: Map<number, Polity> | null = null;
  for (let n = 0; n < QUESTION_KEYS.length; n++) {
    if ((w.year + n) % THOUGHT.every) continue;
    const k = QUESTION_KEYS[n];
    if (QUESTIONS[k].in && !QUESTIONS[k].in(w)) continue;
    if (!homes) {
      homes = new Map();
      for (const id of w.alive) {
        const p = w.pol[id];
        if ((homes.get(p.cul)?.pop ?? -1) < p.pop) homes.set(p.cul, p);
      }
    }
    for (const p of homes.values()) weigh(w, p, k);
  }
}
