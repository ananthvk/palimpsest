// How a people speaks: the order of its sentences, what its people say to each other, and all its words.
// The sentences are chosen by the land and the times: those who live in a desert wish each other water.
import { CONCEPTS, isLoan } from '../sim/language';
import { IDEAS, habit, say, type Idea } from '../sim/naming';
import { orderOf } from '../sim/relics/runes';
import { hash01 } from '../sim/rng';
import { local } from '../sim/nature';
import type { Culture, World } from '../sim/types';

/** What the choice of words hangs on. All from 0 to 1, except where it says otherwise. */
interface Life {
  wet: number;
  warm: number;
  coast: number;
  river: number;
  trees: number;
  /** The part of them whose realm is at war. */ war: number;
  unrest: number;
  sick: number;
  /** How well fed they are, around 1. */ fed: number;
  towns: number;
  /** Whether they hold with a god at all. */ god: boolean;
  /** Realms where they are ruled by another people. */ ruled: number;
}
interface Line {
  /** How much this fits them. Nothing or less means they do not say it. */ fits: (l: Life) => number;
  who?: Idea;
  how?: Idea;
  does?: Idea;
  what?: Idea;
  means: string;
}
/** When something is said, and what may be said then. The line that fits best wins. */
const TIMES: { when: string; lines: Line[] }[] = [
  {
    when: 'On meeting',
    lines: [
      { fits: l => 1.1 - 2.4 * l.wet, who: 'you', does: 'drink', what: 'water', means: 'May you find water' },
      { fits: l => 0.95 - 2 * l.warm, who: 'you', does: 'hold', what: 'fire', means: 'May your fire stay lit' },
      { fits: l => l.war * 0.9, who: 'you', does: 'stand', means: 'Still standing, I see' },
      { fits: l => 0.9 * (1 - l.fed), who: 'you', does: 'eat', means: 'Have you eaten' },
      { fits: l => l.coast * 0.8, who: 'wind', does: 'carry', what: 'you', means: 'A fair wind to you' },
      { fits: () => 0.3, who: 'sun', does: 'see', what: 'you', means: 'The sun sees you' },
      { fits: () => 0.3, who: 'we', does: 'see', what: 'you', means: 'We see you' },
      { fits: () => 0.3, who: 'you', does: 'walk', what: 'long', means: 'You have come a long way. Said even to the neighbours' },
      { fits: () => 0.3, who: 'mother', how: 'old', does: 'stand', means: 'Is your old mother on her feet' },
      { fits: () => 0.3, who: 'peace', does: 'come', means: 'Peace comes in with you' },
      { fits: () => 0.28, who: 'debt', does: 'sleep', means: 'Let us not talk of money yet' },
    ],
  },
  {
    when: 'To a guest at the door',
    lines: [
      { fits: l => 0.9 - 1.8 * l.warm, who: 'fire', does: 'know', what: 'you', means: 'The fire knows you' },
      { fits: l => 2.2 * l.sick, who: 'stranger', does: 'stand', what: 'long', means: 'Wait there a while. We mean it kindly' },
      { fits: l => l.war * 0.7, who: 'friend', how: 'old', does: 'come', means: 'Only old friends come to this door now' },
      { fits: l => 0.85 - l.wet * 1.8, who: 'we', does: 'give', what: 'water', means: 'There is water here for you' },
      { fits: () => 0.35, who: 'house', does: 'hold', what: 'stranger', means: 'The house has room' },
      { fits: () => 0.33, who: 'bread', does: 'know', what: 'you', means: 'The bread is yours too' },
      { fits: () => 0.33, who: 'we', does: 'own', what: 'bread', means: 'There is bread. The rest we can discuss' },
      { fits: () => 0.33, who: 'stranger', does: 'carry', what: 'star', means: 'A stranger brings a star' },
      { fits: () => 0.33, who: 'salt', does: 'hold', what: 'peace', means: 'Salt keeps the peace' },
    ],
  },
  {
    when: 'On parting',
    lines: [
      { fits: l => l.river * 0.9, who: 'river', does: 'return', what: 'you', means: 'May the river bring you back' },
      { fits: l => l.coast * 0.75, who: 'sea', does: 'sleep', means: 'May the sea sleep' },
      { fits: l => l.trees * 0.8, who: 'forest', does: 'fear', what: 'you', means: 'May the forest be more afraid than you' },
      { fits: l => l.war * 0.8, who: 'you', does: 'return', means: 'Come back' },
      { fits: () => 0.3, who: 'you', does: 'walk', what: 'plain', means: 'Level ground to you' },
      { fits: () => 0.3, who: 'star', does: 'walk', what: 'you', means: 'The stars walk with you' },
      { fits: () => 0.3, who: 'house', does: 'know', what: 'you', means: 'The house will remember you' },
      { fits: () => 0.3, who: 'wolf', how: 'full', does: 'see', what: 'you', means: 'May every wolf you meet have eaten' },
      { fits: () => 0.3, who: 'we', does: 'count', what: 'you', means: 'We still count you as here' },
    ],
  },
  {
    when: 'As an insult',
    lines: [
      { fits: l => l.coast * 0.8, who: 'you', does: 'know', what: 'fish', means: 'Your friends are fish' },
      { fits: l => l.towns * 0.85, who: 'you', does: 'count', what: 'sand', means: 'You count sand. It is what they say of clerks' },
      { fits: l => 0.95 - 2 * l.wet, who: 'you', does: 'drink', what: 'debt', means: 'You drink what others carried' },
      { fits: l => l.war * 0.75, who: 'you', does: 'sleep', what: 'war', means: 'You slept through the war' },
      { fits: () => 0.35, who: 'mother', does: 'know', what: 'liar', means: 'Your mother knew what she was raising' },
      { fits: () => 0.35, who: 'you', does: 'stand', what: 'marsh', means: 'You would build in a marsh' },
      { fits: () => 0.35, who: 'you', does: 'fear', what: 'bread', means: 'You are afraid of your own bread' },
      { fits: () => 0.35, who: 'wolf', does: 'return', what: 'you', means: 'A wolf took you and brought you back' },
      { fits: () => 0.35, who: 'you', how: 'empty', does: 'carry', what: 'smoke', means: 'You carry smoke, and think it is heavy' },
      { fits: () => 0.35, who: 'smoke', does: 'know', what: 'you', means: 'Only smoke would have you' },
    ],
  },
  {
    when: 'When things go wrong',
    lines: [
      { fits: l => l.war * 0.95, who: 'king', does: 'eat', what: 'child', means: 'Kings eat children. Said when the army takes the young' },
      { fits: l => 1.1 * (1 - l.fed), who: 'house', how: 'full', does: 'know', what: 'bread', means: 'Easy to talk with a full house' },
      { fits: l => 2.4 * l.sick, who: 'black', does: 'walk', means: 'It is walking again. They do not say what' },
      { fits: l => l.ruled * 0.9, who: 'stranger', does: 'own', what: 'house', means: 'A stranger owns the house. Said very quietly' },
      { fits: l => l.unrest, who: 'chief', does: 'fall', means: 'Chiefs fall. Said hopefully' },
      { fits: l => (l.god ? 0.4 : 0), who: 'god', does: 'sleep', means: 'The god is asleep' },
      { fits: () => 0.4, who: 'storm', does: 'fall', means: 'Storms end' },
      { fits: () => 0.4, who: 'wolf', does: 'count', what: 'grain', means: 'The wolf is counting the grain' },
      { fits: () => 0.4, who: 'moon', does: 'eat', what: 'moon', means: 'Moons come and go' },
      { fits: () => 0.4, who: 'bridge', does: 'fall', means: 'There goes the bridge. Said of anything but bridges' },
      { fits: () => 0.4, who: 'stone', does: 'drink', what: 'water', means: 'One might as well water a stone' },
    ],
  },
  {
    when: 'At a grave',
    lines: [
      { fits: l => l.river * 0.8, who: 'river', does: 'carry', what: 'you', means: 'The river takes you now' },
      { fits: l => l.trees * 0.75, who: 'tree', does: 'know', what: 'you', means: 'The trees will know you' },
      { fits: l => 0.9 - 1.9 * l.warm, who: 'winter', does: 'fall', means: 'Your winter is over' },
      { fits: l => (l.god ? 0.4 : 0), who: 'god', does: 'count', what: 'you', means: 'You are counted' },
      { fits: () => 0.35, who: 'land', does: 'hold', what: 'you', means: 'The land has you' },
      { fits: () => 0.38, who: 'you', does: 'sleep', means: 'You are asleep' },
      { fits: () => 0.38, who: 'we', does: 'hold', what: 'house', means: 'We will look after the house' },
      { fits: () => 0.38, who: 'star', how: 'new', does: 'stand', means: 'There is a new star' },
      { fits: () => 0.38, who: 'you', does: 'walk', what: 'night', means: 'You have the night shift now' },
    ],
  },
];
const FIRST: Record<string, string> = {
  'who does what': 'They say who, then what they do, then to what: we drink water.',
  'who what does': 'The doing comes last: we water drink. One has to hear them out.',
  'does who what': 'The doing comes first: drink we water. One knows at once what it is about, and only then whom to blame.',
  'what does who': 'The thing comes first and who does it comes last: water drink we. Much can be left unsaid that way.',
};

export interface TongueD {
  name: string;
  order: string;
  describe: string;
  article?: string;
  /** What is said and when. */ says: { when: string; text: string; words: [word: string, idea: string][]; means: string }[];
  /** The other parent of a mixed tongue, and the words that came from it. */ loans?: { from: string; words: [string, string][] };
  all: [idea: string, word: string][];
}

/** What life is like for a people, over all the land it lives on. */
function lifeOf(w: World, c: Culture): Life {
  const sum = { wet: 0, warm: 0, coast: 0, river: 0, trees: 0, war: 0, unrest: 0, sick: 0, fed: 0, god: 0, ruled: 0 };
  let n = 0;
  const fighting = new Set(w.wars.filter(q => q && !q.to).flatMap(q => [...q.a, ...q.d]));
  for (const i of w.m.landCells) {
    if (w.cul[i] !== c.id || w.pop[i] <= 0) continue;
    const by = w.pop[i];
    const p = w.own[i] ? w.pol[w.own[i]] : null;
    n += by;
    sum.wet += by * w.m.moist[i];
    sum.warm += by * w.m.temp[i];
    sum.coast += w.m.coast[i] ? by : 0;
    sum.river += w.m.flux[i] > 14 ? by : 0;
    sum.trees += by * Math.min(1, w.m.trees[i]);
    sum.war += p && fighting.has(p.id) ? by : 0;
    sum.unrest += by * w.unrest[i];
    sum.sick += w.plag[i] ? by : 0;
    sum.fed += by * Math.min(1, w.cap[i] / by);
    sum.god += w.religions[w.rel[i]] ? by : 0;
    sum.ruled += p && p.cul !== c.id ? by : 0;
  }
  const of = (x: number) => (n ? x / n : 0);
  const towns = w.cities.reduce((s, t) => s + (t && !t.dead && w.cul[t.cell] === c.id ? t.pop : 0), 0);
  return {
    wet: of(sum.wet),
    warm: of(sum.warm),
    coast: of(sum.coast),
    river: of(sum.river),
    trees: of(sum.trees),
    war: of(sum.war),
    unrest: of(sum.unrest),
    sick: of(sum.sick),
    fed: n ? sum.fed / n : 1,
    towns: Math.min(1, of(towns) * 2),
    god: of(sum.god) > 0.5,
    ruled: of(sum.ruled),
  };
}

/** The tongue of a people. Nothing for those who speak a real one. */
export function tongueOf(w: World, ref: number): TongueD | null {
  const c = w.cultures[ref];
  const l = c && w.langs[c.lang];
  if (!l || l.real) return null;
  const h = habit(w.langs, l.id);
  const order = orderOf(l.id);
  const word = (x: Idea) => say(w.langs, l.id, x);
  const life = lifeOf(w, c);
  const spoken = (q: Line): [string, string][] => {
    const out: Idea[] = [];
    for (const role of order) {
      const x = q[role];
      if (!x) continue;
      const how = role === 'who' ? q.how : undefined;
      if (how && h.describeFirst) out.push(how);
      out.push(x);
      if (how && !h.describeFirst) out.push(how);
    }
    return out.map(x => [word(x), local(w.m, x)]);
  };
  const mixed = CONCEPTS.filter(q => isLoan(w.langs, l.id, q));
  return {
    name: l.name,
    order: FIRST[order.join(' ')],
    describe: h.describeFirst
      ? `A word that describes stands in front: ${word('red')} ${word('river')}, red river.`
      : `A word that describes stands behind: ${word('river')} ${word('red')}, river red.`,
    article: h.article || undefined,
    says: TIMES.map((t, at) => {
      // Where nothing presses, it is a matter of taste, and every tongue has its own.
      const pull = (q: Line, k: number) => (q.fits(life) > 0 ? q.fits(life) + 0.3 * hash01(l.seed, at, k) : 0);
      const q = t.lines.reduce((a, b, k) => (pull(b, k) > pull(a, t.lines.indexOf(a)) ? b : a));
      const words = spoken(q);
      return { when: t.when, text: words.map(x => x[0]).join(' '), words, means: q.means };
    }),
    loans: mixed.length ? { from: w.langs[l.mix].name, words: mixed.map(q => [local(w.m, q), word(q)]) } : undefined,
    all: IDEAS.map((q): [string, string] => [local(w.m, q), word(q)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)),
  };
}
