// Lives that the player follows, from the first cry to the last word. A life is grown beside the world: it has a stream
// of chance of its own and only reads what happens around it, so the history is the same whether anybody is watched. The
// one exception is a gift from the player, see gifts.ts.
import { END } from '../words/endings';
import { PHRASE } from '../words/phrases';
import { NO } from '../words/answers';
import { chance, gauss, hash, pick, rint, rnd } from '../rng';
import { clamp } from '../dmath';
import { personName } from '../language';
import { P } from '../core';
import { paceOf } from '../race';
import type { World } from '../types';
import { CALLINGS } from './callings';
import { SECRETS, WANTS, type Life } from './kinds';
import { ANSWERS, LAWS as DAILY, LEANS, lose, meet } from './laws';
import { ageOf, look, tell, words, type Scene } from './scene';
import { openCallings, takeUp } from './work';
import { agree, followKnown, followRelation } from './follow';
import { GIFT_LAWS, bestow, fate } from './gifts';
import { livedThrough, memory, witness } from './witness';
import { MEMORIES, bornAgain } from './again';
import { NOT_RULER, NOT_TIED, tieOf, type TieKind } from './ties';

export { openCallings } from './work';
export type { Life } from './kinds';
export { GIFTS } from './gifts';
export { TIES } from './ties';
/** Set how many lives a world remembers, and how hard the years are. */
const LIVES = { most: 30, together: 5, hard: 0.00006, steep: 0.095, usual: 0.004 };

/** Says why nobody else can be followed now, or nothing. */
export const room = (w: World) =>
  (w.lives ?? []).filter(l => !l.died).length >= LIVES.together
    ? `${LIVES.together} lives at a time is as many as one can follow.`
    : '';
/** A new page in the book: somebody of whom only the name and the place are known. */
export function fresh(
  w: World,
  who: { name?: string; fem?: boolean; born: number; cell: number; cul: number },
): Life {
  const lives = (w.lives ??= []);
  const id = (lives[lives.length - 1]?.id ?? 0) + 1;
  const { cell, cul } = who;
  const g = { rng: hash(hash(w.cfg.seed, w.year, cell), id, 4177) | 0 };
  const fem = who.fem ?? chance(g, 0.5);
  const { tools } = openCallings(w, cell, true);
  // Where everybody can read, nobody dreams of it.
  const lettersMatter = tools.has('writing') && !tools.has('enlighten');
  const wants = Object.keys(WANTS).filter(
    k => k !== 'even' && (k !== 'sea' || !w.m.coast[cell]) && (k !== 'letters' || lettersMatter),
  );
  const l: Life = {
    id,
    rng: g.rng,
    name: who.name ?? personName(g, w.langs, w.cultures[cul].lang, fem),
    fem,
    born: who.born,
    died: 0,
    how: '',
    cell,
    cul,
    realm: w.own[cell],
    crown: w.own[cell] ? w.pol[w.own[cell]].ruler.name : '',
    faith: w.rel[cell],
    k0: w.k0[cell],
    k1: w.k1[cell],
    calling: '',
    since: 0,
    art: 0,
    skill: 0.05,
    fed: w.food[cell],
    money: 0.15 + 0.35 * rnd(g),
    health: 0.85,
    joy: 0.6,
    fame: 0,
    nature: Array.from({ length: 5 }, () => clamp(0.5 + gauss(g) * 0.22, 0.05, 0.95)),
    want: pick(g, wants),
    wantMet: 0,
    secret: '',
    secretY: 0,
    secretOut: 0,
    people: [],
    fork: null,
    answer: 0,
    last: {},
    pages: [],
    told: [],
    works: 0,
  };
  lives.push(l);
  while (lives.length > LIVES.most) {
    const old = lives.findIndex(q => q.died);
    lives.splice(Math.max(0, old), 1);
  }
  return l;
}
/** Turns to somebody who is already there: `person:life:number`, or a kind of person from the history, as `ruler:12`. */
export function followSomebody(w: World, who: string): string {
  const [kind, a, b] = who.split(':');
  if (kind === 'next') return bornAgain(w, +a);
  return kind === 'person' ? followRelation(w, +a, +b) : followKnown(w, kind as TieKind, +a);
}
/** The player gives somebody something, good or bad. */
export function gift(w: World, id: number, key: string): string {
  const l = w.lives?.find(q => q.id === id);
  return l ? bestow(look(w, l), key) : NO.nobody;
}
function parents(x: Scene, age: number) {
  const mother = meet(x, 'mother', 'mother', age + 18 + rnd(x.l) * 16, 0.8, true);
  const father = meet(x, 'father', 'father', age + 20 + rnd(x.l) * 18, 0.6, false);
  return [mother.name, father.name];
}
/** The first page of a life that is followed from its first day. */
export function cry(x: Scene) {
  const [mother, father] = parents(x, 0);
  tell(
    x,
    rint(x.l, 4),
    `{n} is born ${x.city ? 'in or near {t}' : 'in a village with no name on any map'}, to ${mother} and ${father}${x.realm ? `. The ruler of {r} is ${x.realm.ruler.name}, who is not told` : ''}`,
    undefined,
    true,
  );
}
/** Somebody is born, or is met grown up. Returns an error, or nothing. */
export function beginLife(w: World, cell: number, wish: string, grown: boolean): string {
  if (!w.m.land[cell] || w.pop[cell] < 0.2) return 'Nobody lives there.';
  const full = room(w);
  if (full) return full;
  const cul = w.cul[cell];
  const age = grown ? 18 + (hash(w.cfg.seed, w.year, cell) % 6) : 0;
  const l = fresh(w, { born: w.year - Math.round(age * paceOf(w, cul)), cell, cul });
  if (wish) l.last.wish = Object.keys(CALLINGS).indexOf(wish);
  const x = look(w, l);
  if (!grown) {
    cry(x);
    return '';
  }
  parents(x, age);
  takeUp(x, wish);
  l.skill = 0.3;
  l.last.calling = l.last.first = l.last.want = w.year;
  meet(x, 'friend', PHRASE.sinceSmall, age + rnd(l) * 3, 0.6);
  if (chance(l, 0.6)) meet(x, 'sibling', PHRASE.sameBed, age - 4 + rnd(l) * 9, 0.5);
  tell(
    x,
    0,
    `{n} is ${age}, a {work} ${x.city ? 'in {t}' : 'in a village'}, and wants ${wantOf(x)}`,
    undefined,
    true,
  );
  return '';
}
const wantOf = (x: Scene) => words(x, WANTS[x.l.want].say);
/** The player whispers an answer to a choice. */
export function whisper(w: World, id: number, yes: boolean): string {
  const l = w.lives?.find(q => q.id === id);
  if (!l?.fork) return 'That moment has passed.';
  l.answer = yes ? 1 : 2;
  return '';
}
function decide(x: Scene) {
  const { l } = x;
  const f = l.fork;
  if (!f || (f.y === x.w.year && !l.answer)) return;
  const who = l.people.find(p => p.id === f.who);
  const yes = l.answer ? l.answer === 1 : chance(l, clamp(LEANS[f.key](x, who), 0.03, 0.97));
  l.fork = null;
  l.answer = 0;
  ANSWERS[f.key](x, yes, who);
}
/** Chance that somebody of this age dies this year with nothing special the matter. */
const hazard = (age: number) => {
  const infant = age < 1 ? 0.02 : age < 5 ? 0.006 : 0;
  let climb = LIVES.hard;
  for (let k = 0; k < age; k++) climb *= 1 + LIVES.steep;
  return Math.min(0.9, infant + LIVES.usual * 0.4 + climb);
};
/** The realm, the ruler and the faith of the place change over people's heads. */
function overhead(x: Scene) {
  const { w, l } = x;
  const i = l.cell;
  if (x.age > 5) {
    if (w.own[i] !== l.realm) {
      const was = l.realm ? w.pol[l.realm] : null;
      if (x.realm && was) {
        tell(
          x,
          2,
          [
            `{t} belongs to {r} now, and not to ${P(was)}. The tax man is the same one, in a new coat`,
            `The flag over {t} is changed at night. In the morning {n} lives in {r}`,
          ],
          undefined,
          true,
        );
      } else if (x.realm) {
        tell(
          x,
          2,
          '{t} has a ruler now. It is called {r}, and somebody comes to count the houses',
          undefined,
          true,
        );
      } else if (was) {
        tell(
          x,
          2,
          `${P(was)} is gone from here. For a while nobody comes to collect anything, and people do not like how quiet it is`,
          undefined,
          true,
        );
      }
    } else if (x.realm && x.realm.ruler.name !== l.crown && w.year - (l.last.crown ?? -9) > 4) {
      l.last.crown = w.year;
      tell(x, 1, [
        `There is a new ruler of {r}, ${x.realm.ruler.name}. {n} hears it from a man selling onions`,
        `Bells for ${x.realm.ruler.name}, who rules {r} from today. They get the afternoon off`,
      ]);
    }
  }
  l.realm = w.own[i];
  l.crown = x.realm?.ruler.name ?? '';
  l.faith = w.rel[i];
}
/** Years pass for everyone in the story, and for the person's own body and purse. */
function years(x: Scene) {
  const { l } = x;
  const pace = paceOf(x.w, l.cul);
  const safe = 1 / pace;
  for (const p of l.people) {
    if (p.died || p.life || p.of || p.tie) continue;
    const old = ageOf(x, p);
    const risk = hazard(old) * safe * (x.plague > 0.03 ? 2.5 : 1) * (x.hunger > 1.2 ? 1.6 : 1);
    if (!chance(l, risk)) continue;
    if (p.near || ['mother', 'father', 'child'].includes(p.role)) {
      lose(
        x,
        p,
        old > 62
          ? END.oldAge
          : old < 5
            ? 'a fever'
            : pick(l, ['a fever', 'a bad fall', 'the lungs', 'something in the blood']),
      );
    } else p.died = x.w.year;
  }
  const c = CALLINGS[l.calling];
  const pay = c ? c.pay * (0.5 + 0.7 * l.skill) : 0.25;
  l.money = clamp(l.money + (pay - l.money) * 0.08 * safe - (x.hunger > 1.1 ? 0.03 : 0));
  if (c) {
    l.skill = clamp(
      l.skill +
        (0.95 - l.skill) *
          0.045 *
          safe *
          (0.6 + 0.7 * l.nature[3]) *
          (l.gifts?.some(g => g.k === 'genius') ? 3 : 1),
    );
  }
  l.health = clamp(l.health + (0.95 - Math.max(0, x.age - 40) * 0.012 - l.health) * 0.18);
  l.joy = clamp(
    l.joy + (0.5 + 0.1 * l.people.filter(p => !p.died && p.near && p.warm > 0.3).length - 0.2 - l.joy) * 0.12,
  );
}
/** The last page: only what is true of the life that was written down. */
function end(x: Scene, how: string) {
  const { l, w } = x;
  l.died = w.year;
  l.how = how;
  l.fork = null;
  const age = w.year - l.born;
  const close = l.people.filter(
    p =>
      !p.died &&
      p.near &&
      p.warm > 0.3 &&
      ['spouse', 'child', 'friend', 'pupil', 'sibling', 'mother', 'father'].includes(p.role),
  );
  const ruled = l.tie?.[0] === 'ruler';
  const there = ruled
    ? ''
    : close.length
      ? `. ${list(close.slice(0, 3).map(p => p.name))} ${close.length > 1 ? 'are' : 'is'} there`
      : '. Nobody is there';
  tell(
    x,
    rint(l, 4),
    l.tie
      ? `{n}, {work}, is dead at ${age}. The chronicle says: ${how}${there}`
      : `{n} dies of ${how}, ${age ? `aged ${age}` : 'before the first birthday'}${there}`,
    undefined,
    true,
  );
  if (x.age < 12) return;
  const kids = l.people.filter(p => p.role === 'child').length;
  const best = l.works
    ? `, and ${l.works === 1 ? 'one thing' : `${l.works} things`} people still talk about`
    : '';
  if (!ruled) {
    tell(
      x,
      3,
      `{He} leaves ${kids ? (kids === 1 ? 'one child' : `${kids} children`) : 'no children'}${best}`,
    );
  }
  const past = ruled ? null : livedThrough(x);
  if (past) tell(x, 3, past, undefined, true);
  tell(
    x,
    3,
    l.wantMet
      ? `{He} had wanted ${wantOf(x)}, and got it in ${l.wantMet}`
      : `{He} had wanted ${wantOf(x)}. {He} ${words(x, WANTS[l.want].not)}`,
  );
  if (l.secret && !l.secretOut) {
    tell(x, 3, `Nobody ever learned that {he} ${words(x, SECRETS[l.secret].kept)}`, undefined, true);
  }
}
const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
function mortal(x: Scene): string {
  const { l } = x;
  const safe = 1 / paceOf(x.w, l.cul);
  if (l.health < 0.04) {
    return x.plague > 0.03 ? 'the sickness' : x.hunger > 1.2 ? 'hunger' : x.battle ? 'wounds' : 'an illness';
  }
  const weak = (1 + (1 - l.health) * 2.2) * fate(l);
  if (x.plague > 0.03 && chance(l, x.plague * 0.12 * weak)) return 'the sickness';
  if (x.hunger > 1.3 && chance(l, 0.02 * weak)) return 'hunger';
  if (!chance(l, hazard(x.age) * weak * safe)) return '';
  return x.age > 62
    ? END.oldAge
    : x.age < 5
      ? 'a fever'
      : pick(l, ['a fever', 'the lungs', 'a fall', 'the heart']);
}
const LAWS = [memory, ...DAILY, ...GIFT_LAWS, ...MEMORIES];
/** One year of every life that is followed. Called last, when the year has happened. */
export function lives(w: World) {
  for (const l of w.lives ?? []) {
    if (l.died) continue;
    const x = look(w, l);
    if (x.age >= 9 && l.last.want === undefined) {
      l.last.want = w.year;
      tell(x, 0, `More than anything, {n} wants ${wantOf(x)}. {He} tells nobody`, undefined, true);
    }
    agree(x);
    const tie = tieOf(l);
    // Whoever is in the history lives and dies there.
    const fated = tie?.year(x, l.tie![1]) ?? '';
    if (!l.tie || l.tie[0] !== 'ruler') {
      witness(x);
      overhead(x);
    }
    years(x);
    decide(x);
    const how = l.tie ? fated : mortal(x);
    if (how) {
      end(x, how);
      continue;
    }
    let told = 0;
    const start = rint(l, LAWS.length);
    for (let k = 0; k < LAWS.length && told < 4; k++) {
      const law = LAWS[(start + k) % LAWS.length];
      const last = l.last[law.key];
      if (last !== undefined && (law.rest === undefined || w.year - last < law.rest)) continue;
      if (l.fork && FORKS.has(law.key)) continue;
      if (l.tie && (NOT_TIED.has(law.key) || (l.tie[0] === 'ruler' && NOT_RULER.has(law.key)))) continue;
      if (!chance(l, Math.min(1, law.odds(x)))) continue;
      l.last[law.key] = w.year;
      law.does(x);
      told++;
    }
    l.fed += (w.food[l.cell] - l.fed) * 0.12;
    l.k0 = w.k0[l.cell];
    l.k1 = w.k1[l.cell];
    l.pages.sort((a, b) => a.y - b.y || a.q - b.q);
  }
}
/** Laws that may ask for a choice. Only one can be open at a time. */
const FORKS = new Set(['marry', 'mend', 'fall', 'move', 'confess', 'war']);
