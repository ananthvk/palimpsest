// What really fell on a land, as it is told there. The blow is true and so is the year. The reason is the tellers' own, and
// where the player had a hand in it the tellers have usually given the credit to somebody else.
import { hash } from '../../sim/rng';
import { nearCity } from '../../sim/land';
import type { Tale, TaleKind } from '../../sim/tales';
import type { Religion, World } from '../../sim/types';
import type { Deity, Realm } from './family';

export interface Memory {
  /** What they tell. */ told: string;
  /** What happened. */ real: string;
  y: number;
  /** Which god gets the blame, in the family. */ who: number;
}
interface Told {
  by: Realm[];
  told: ((g: string, at: string) => string)[];
  real: string;
}
/** Which gods would be blamed for a thing, first choice first, what is said to have happened, and the plain truth. */
const TOLD: Partial<Record<TaleKind, Told>> = {
  drought: {
    by: ['river', 'sky', 'grain', 'storm'],
    real: 'a drought',
    told: [
      (g, at) => `${g} was not thanked at ${at}, and took the rain away to see who would notice`,
      (g, at) => `${g} lay down across the sky above ${at} and slept through two summers`,
    ],
  },
  plague: {
    by: ['death', 'night', 'sea', 'market'],
    real: 'a plague',
    told: [
      (g, at) =>
        `${g} went from door to door in ${at} asking for a cup of water, and was refused at every one but the last`,
      (g, at) => `${g} counted the people of ${at}, and did not like the number`,
    ],
  },
  quake: {
    by: ['mountain', 'death', 'fire', 'mana'],
    real: 'an earthquake',
    told: [
      (g, at) => `${g} turned over in bed under ${at}`,
      (g, at) => `Someone in ${at} swore by ${g} and did not mean it. The ground was asked to answer`,
    ],
  },
  volcano: {
    by: ['fire', 'mountain', 'craft'],
    real: 'the mountain breaking open',
    told: [(g, at) => `${g} was cooking near ${at}, and left the lid off`],
  },
  flood: {
    by: ['river', 'sea', 'storm', 'moon'],
    real: 'a flood',
    told: [
      (g, at) =>
        `${g} told one old woman in ${at} to buy a boat. Nobody else was told, and that is still held against ${g}`,
      (g, at) => `${g} washed ${at} because it had been asked for rain by two neighbours at the same time`,
    ],
  },
  sunk: {
    by: ['sea', 'death', 'mountain', 'moon'],
    real: 'land that sank into the sea, and a town with it',
    told: [
      (g, at) => `${g} had been promised ${at}, long ago, by somebody who thought it would never come up`,
      (g, at) => `${g} asked ${at} to be quiet for one night. It was a feast day`,
      (g, at) => `${g} liked ${at} so much that nobody else was to have it`,
    ],
  },
  risen: {
    by: ['sea', 'mountain', 'moon', 'craft'],
    real: 'land that came up out of the sea',
    told: [
      (g, at) => `${g} had left something at the bottom near ${at}, and lifted the whole sea floor to look for it`,
      (g, at) => `${g} thought that ${at} could do with more room, and pulled`,
    ],
  },
  wave: {
    by: ['sea', 'moon', 'death'],
    real: 'a wave out of the sea',
    told: [(g, at) => `${g} came ashore at ${at} to fetch something that had been taken`],
  },
  storm: {
    by: ['storm', 'sky', 'sea'],
    real: 'a great storm',
    told: [(g, at) => `${g} lost a hat over ${at}, and went back and forth until it was found`],
  },
  cold: {
    by: ['night', 'mountain', 'sky'],
    real: 'a winter that killed',
    told: [(g, at) => `${g} fell asleep at ${at} with a hand on the sun`],
  },
  locusts: {
    by: ['grain', 'herd', 'death'],
    real: 'a plague of locusts',
    told: [(g, at) => `${g} invited guests to the fields of ${at}, and did not say how many`],
  },
  fire: {
    by: ['fire', 'craft', 'storm'],
    real: 'a wildfire',
    told: [(g, at) => `${g} was dancing in the hills over ${at}, and somebody applauded`],
  },
  star: {
    by: ['sky', 'fire', 'moon'],
    real: 'a stone from the sky',
    told: [(g, at) => `${g} threw a star at ${at}. The reason was lost with those who knew it`],
  },
  bless: {
    by: ['grain', 'herd', 'river'],
    real: 'a run of good harvests, sent from above',
    told: [
      (g, at) =>
        `${g} ate at a poor table near ${at}, asked for more, and has been paying for the meal ever since`,
    ],
  },
  heal: {
    by: ['dream', 'craft', 'river'],
    real: 'a sickness that lifted, and not by itself',
    told: [(g, at) => `${g} sat up all night with the sick of ${at}, disguised as somebody's aunt`],
  },
  smite: {
    by: ['storm', 'sky', 'war'],
    real: 'a blow out of a clear sky',
    told: [(g, at) => `${g} pointed at ${at}. It is not known whether ${g} meant to`],
  },
  prophet: {
    by: ['sky', 'dream', 'moon'],
    real: 'a voice that somebody heard',
    told: [(g, at) => `${g} whispered to one person in ${at}, to save time`],
  },
  inspire: {
    by: ['craft', 'dream', 'market'],
    real: 'an idea that came from nowhere',
    told: [(g, at) => `${g} left a tool on a wall in ${at}, and pretended to have forgotten it`],
  },
  shrine: {
    by: ['sky', 'mountain'],
    real: 'a temple raised in one season',
    told: [(g, at) => `${g} put up a house in ${at} in one night, and nobody has dared to say that it leaks`],
  },
};

/** The blows this faith's people tell of. Most are blamed on whichever god looks after such things. */
export function memories(w: World, r: Religion, gods: Deity[]): Memory[] {
  const kin = new Set([r.id, ...r.parents]);
  const mine = (w.tales ?? []).filter(
    t => TOLD[t.k]?.told.length && (kin.has(t.r) || (t.p === r.cul && r.folk)),
  );
  const out: Memory[] = [];
  const said = new Set<TaleKind>();
  for (const t of [...mine].sort((a, b) => weight(b) - weight(a) || a.y - b.y)) {
    if (said.has(t.k)) continue;
    said.add(t.k);
    const q = TOLD[t.k]!;
    const who = blamed(q.by, gods, t);
    out.push({
      told: q.told[hash(r.id, t.y, 7) % q.told.length](gods[who].name, t.of ? w.cities[t.of].name : nearCity(w, t.c)),
      real: `In year ${t.y} there was ${q.real}${agent(w, t)}`,
      y: t.y,
      who,
    });
    if (out.length === 4) break;
  }
  return out.sort((a, b) => a.y - b.y);
}
const weight = (t: Tale) =>
  (t.g !== undefined ? 3 : 0) + (t.k === 'volcano' || t.k === 'sunk' ? 3 : t.k === 'plague' ? 2 : t.k === 'quake' ? 1.5 : 1);
function blamed(by: Realm[], gods: Deity[], t: Tale): number {
  const real = t.g ? gods.findIndex(d => d.pan === t.g) : -1;
  if (real >= 0) return real;
  for (const k of by) {
    const i = gods.findIndex(d => d.realm === k);
    if (i >= 0) return i;
  }
  return 0;
}
/** Who really did it. The Sandbox player has no name in this world. */
function agent(w: World, t: Tale): string {
  if (t.g === undefined) return '. Nobody sent it';
  if (!t.g) return '. That was you';
  const g = w.pan?.gods[t.g - 1];
  return g ? `. That was ${g.name}${g.id === 1 ? ', which is to say you' : ''}` : '';
}
