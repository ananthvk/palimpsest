// What one people says about the others. Every saying grows out of something real: how the others are, what was between them,
// what a traveller wrote. What it grew out of is given with it, so that a writer has both the gossip and the grain in it.
import { C, P, upper } from '../sim/core';
import { knownTo, squareOf } from '../sim/journeys';
import { hash } from '../sim/rng';
import type { Culture, World } from '../sim/types';
import { livingPeoples } from './living';
import { neighbours } from './pair';

export interface Hearsay {
  of: string;
  s: string;
  /** What there is to it. */ grain: string;
}
type Way = [says: string[], grain: string];
/** For each trait: when the others have more of it, and when they have less. */
const TRAITS: [more: Way, less: Way][] = [
  [
    [
      ['Their children cut their teeth on a scabbard', 'If two of them agree, it is because the third has the sword', 'They count years by battles, and have run out of names for them', 'Lend one of them a hoe and you get back a spear'],
      'They are quicker to fight than the people who say this',
    ],
    [
      ['They would surrender to a loud goose', 'Their army has a very good kitchen', 'They hit the table before they hit a man, and then they apologise to the table', 'One can take their cow, if one asks after its health'],
      'They fight less gladly than the people who say this',
    ],
  ],
  [
    [
      ['They pray before sneezing', 'Ask them the way, and you will hear who made the road', 'They have more holy days than days', 'In their towns even the dogs fast'],
      'They are more devout than the people who say this',
    ],
    [
      ['They swear by nothing, and one notices', 'Their gods have given up on them and moved', 'They keep the temple open because of the shade', 'They bargain at funerals'],
      'They are less devout than the people who say this',
    ],
  ],
  [
    [
      ['They would marry a stranger for a good story', 'Their door has no bolt, and their soup has no recipe', 'Whatever you wear, somebody there wears it already, wrong', 'They ask a guest three questions before he has sat down'],
      'They are more open to strangers than the people who say this',
    ],
    [
      ['They greet a stranger with the dog', 'They have one word for guest and thief', 'A bridge there has a gate at both ends', 'If you smile at them, they count their spoons'],
      'They are more wary of strangers than the people who say this',
    ],
  ],
  [
    [
      ['They stand in line to be born', 'Their thieves work from nine to four', 'They have a law about how to look at the sea', 'When the house burns they carry out the papers first'],
      'They are more orderly than the people who say this',
    ],
    [
      ['Two of them make three parties', 'Their king is whoever got up first', 'They pay taxes the way other people pay visits', 'Tell them that the gate is shut and they will thank you for the idea'],
      'They are more unruly than the people who say this',
    ],
  ],
  [
    [
      ['They will take a good clock apart to see why it is good', 'What they cannot mend they improve, and then nobody can', 'Their grandmothers have opinions about gears', 'They would invent a second moon if somebody held the ladder'],
      'New things come to them more easily than to the people who say this',
    ],
    [
      ['They do it like that because it was done like that', 'They saw a wheel once and were against it', 'Their newest song is about rain, and older than the rain', 'If it was good enough for their dead, their dead can use it'],
      'They change their ways more slowly than the people who say this',
    ],
  ],
  [
    [
      ['They are half fish, on the mother’s side', 'They walk on land as if it might move', 'They bury their dead standing, so that they can see the harbour', 'They salt everything, including their manners'],
      'They are more at home on the sea than the people who say this',
    ],
    [
      ['They tie a rope to the shore before they wash', 'They believe that the sea is a mistake somebody will mend', 'Show them a boat and they ask which end one ploughs with', 'Their fish dies of old age'],
      'They fear the sea more than the people who say this',
    ],
  ],
];
/** One of several sayings, by chance, but not one that is already in the list. */
function way(n: number, all: string[], said: Set<string>): string {
  const from = (n >>> 7) % all.length;
  const turned = [...all.slice(from), ...all.slice(0, from)];
  const s = turned.find(q => !said.has(q)) ?? turned[0];
  said.add(s);
  return s;
}
const ago = (years: number) => (years < 1 ? 'this very year' : years === 1 ? 'a year ago' : `${years} years ago`);
/** The last war between realms that these two peoples led. */
function lastWar(w: World, a: number, b: number) {
  const led = (ids: number[], c: number) => ids.find(i => w.pol[i]?.cul === c);
  for (let k = w.wars.length - 1; k >= 0; k--) {
    const q = w.wars[k];
    if (!q) continue;
    const x = led(q.a, b) !== undefined && led(q.d, a) !== undefined;
    const y = led(q.d, b) !== undefined && led(q.a, a) !== undefined;
    if (x || y) return { q, began: x ? 'they' : 'we', foe: w.pol[led(x ? q.a : q.d, b)!] };
  }
  return null;
}
function sayings(w: World, us: Culture, them: Culture, said: Set<string>): Hearsay[] {
  const of = `the ${C(them)}`;
  const n = hash(us.id, them.id, 501);
  const out: Hearsay[] = [];
  const apart = them.tr.map((v, k) => [v - us.tr[k], k]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
  const [by, trait] = apart[0];
  if (Math.abs(by) > 0.12) {
    const [says, grain] = TRAITS[trait][by > 0 ? 0 : 1];
    out.push({ of, s: way(n, says, said), grain });
  }
  const war = lastWar(w, us.id, them.id);
  if (war) {
    const { q, began, foe } = war;
    const long = w.year - q.from;
    out.push({
      of,
      s:
        long < 40
          ? way(n >>> 3, ['Do not ask at our table about them. Somebody will leave the room', 'My uncle can show you where they came over the hill', 'They say that it was us who began. They would'], said)
          : way(n >>> 3, ['Never turn your back on one of them. I do not know why. It is what one says', 'They still owe us a bridge', 'In their songs we lose that war, which is a pity for the songs'], said),
      grain: `${foe ? upper(P(foe)) : 'One of their realms'} and one of ours fought ${q.to === q.from ? `in ${q.from}` : `from ${q.from}${q.to ? ` to ${q.to}` : ' on, and still do'}`}. ${began === 'they' ? 'Theirs' : 'Ours'} began it, ${ago(long)}`,
    });
  }
  return out;
}
/** Those they know, and one at most they have only heard of. */
export function hearsayOf(w: World, id: number): Hearsay[] | null {
  const us = w.cultures[id];
  // Nothing is made up about real peoples.
  if (!us || us.died || livingPeoples(w)) return null;
  const near = neighbours(w, id).slice(0, 4).map(q => w.cultures[q.id]);
  const said = new Set<string>();
  const out = near.flatMap(q => sayings(w, us, q, said));
  const known = knownTo(w, id);
  const far = w.cultures
    .filter(c => c && !c.died && c.id !== id && !near.includes(c) && !known.has(squareOf(w.m, c.home)))
    .sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  // A traveller's book is believed, and its lies travel faster than the rest of it.
  for (const j of w.journeys?.all ?? []) {
    if (j.cul !== id || j.end?.how !== 'home') continue;
    const tall = j.notes.find(q => q.lie && w.cul[q.cell] && w.cul[q.cell] !== id);
    const them = tall && w.cultures[w.cul[tall.cell]];
    if (!them || them.died || out.length > 7 || said.has(tall.lie!)) continue;
    said.add(tall.lie!);
    out.push({ of: `the ${C(them)}`, s: tall.lie!, grain: `[[j${j.id}|${j.who.name}]] told it at home in ${j.end.y}. The notes say: ${tall.s}` });
  }
  if (far) {
    out.push({
      of: 'whoever lives beyond the last hill',
      s: way(hash(id, 77, 3), ['They have their faces on their chests, poor things', 'There is nobody there. That is where the wind is made', 'They eat only on feast days, and then all at once', 'They are exactly like us, only upside down, and it does them no harm'], said),
      grain: `The ${C(far)} live there. Nobody of these people has been to see them`,
    });
  }
  return out.length ? out.slice(0, 9) : null;
}
