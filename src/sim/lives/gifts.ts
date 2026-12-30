// What a god can press into the hand of one person, good or bad, and what that person makes of it. This is the only way
// in which a followed life changes the world: a gift is a deed of the player, and what follows from it is history.
// To add one, add an entry. `does` happens at once. The laws run every year for those who have it.
import { chance, pick } from '../rng';
import { F, V, ev, learn } from '../core';
import { plague, prophet } from '../land';
import { starfall } from '../metals';
import { TECHS, has } from '../tech';
import type { World } from '../types';
import type { Life } from './kinds';
import { hurt, joy, luck, money, since, tell, type Scene } from './scene';
import { met, type LifeLaw } from './laws';

export interface Gift {
  name: string;
  curse?: boolean;
  /** One line on the button. */ says: string;
  does: (x: Scene) => void;
  laws?: Omit<LifeLaw, 'key'>[];
  /** Added to the chance of dying each year, as a factor. */ risk?: number;
}
const holds = (l: Life, key: string) => l.gifts?.some(g => g.k === key) ?? false;
const [BOLD, WARM, CURIOUS, STEADY] = [0, 1, 2, 3];
const own = (x: Scene) => (x.l.tie?.[0] === 'ruler' ? x.realm : null);
/** Ideas that lie so many steps beyond what this place knows. */
function beyond(w: World, cell: number, steps: number) {
  const known = (key: string) => {
    const t = TECHS.find(q => q.key === key);
    return !t || t.off || has(w.k0[cell], w.k1[cell], t.id);
  };
  const open = TECHS.filter(t => !t.off && !known(t.key));
  const near = open.filter(t => t.pre.every(known));
  if (steps < 2) return near;
  const keys = new Set(near.map(t => t.key));
  const far = open.filter(t => !near.includes(t) && t.pre.every(k => known(k) || keys.has(k)));
  return far.length ? far : near;
}
/** Somebody has really found it, here and now. The rest of the world may learn it from this place. */
function found(x: Scene, id: number, line: string) {
  const { w, l } = x;
  const t = TECHS[id];
  learn(w, l.cell, id);
  w.firsts[t.key] ||= w.year;
  ev(w, 'tech', 2, line.replace('TECH', t.name.toLowerCase()), l.cell);
  l.works++;
  l.fame = Math.min(1, l.fame + 0.4);
  met(x, 'known');
}
const at = (x: Scene) => (x.city ? V(x.city) : 'a village without a name');

export const GIFTS: Record<string, Gift> = {
  genius: {
    name: 'A brilliant mind',
    says: 'From tonight nothing is difficult, except other people',
    does: x => {
      x.l.nature[CURIOUS] = 1;
      x.l.skill = Math.max(x.l.skill, 0.55);
      const p = own(x);
      if (p) p.ruler.stew = 1;
      tell(
        x,
        1,
        '{n} wakes in the night and understands something. Then the next thing, which follows from it. It does not stop by morning',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.age > 14 && beyond(x.w, x.l.cell, 1).length ? 0.09 : 0),
        rest: 7,
        does: x => {
          const t = pick(x.l, beyond(x.w, x.l.cell, 1));
          found(
            x,
            t.id,
            `${x.l.name} of ${at(x)} works out TECH alone, at a kitchen table. Nobody there had asked for it`,
          );
          tell(
            x,
            2,
            [
              `{n} has worked out ${t.name.toLowerCase()}. {He} explains it to the neighbours with two spoons and a string. One of them understands`,
              `It is ${t.name.toLowerCase()}, and it works. {n} looks at it for an hour and then starts taking it apart again`,
            ],
            undefined,
            true,
          );
          joy(x, 0.2);
        },
      },
      {
        odds: x => (x.age > 16 ? 0.12 : 0),
        rest: 6,
        does: x => {
          tell(x, 3, [
            '{n} finishes the sentences of other people, correctly. {He} is invited less often',
            '{n} has not slept for three days and has filled the wall. Someone brings soup and is not noticed',
            'Two professors, or what passes for them here, come to test {n}. They leave early',
          ]);
          joy(x, -0.05);
        },
      },
    ],
  },
  gold: {
    name: 'A shower of coins',
    says: 'More money than anybody in the street has ever seen',
    does: x => {
      money(x, 1);
      const p = own(x);
      if (p) p.gold += 20 + p.income * 12;
      else if (x.city) x.city.trade += 4;
      tell(
        x,
        0,
        p
          ? 'The vault of {r} is full in the morning. It was not full in the evening. {n} decides not to ask'
          : 'Coins fall on the roof of {n}, and only there. It takes until noon. By then everybody in {t} is related to {him}',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.l.money > 0.6 && !own(x) ? 0.16 : 0),
        rest: 5,
        does: x => {
          if (luck(x) < 0.45) {
            money(x, -0.4);
            hurt(x, 0.25 * luck(x));
            tell(
              x,
              3,
              [
                'Three men with cloths over their faces know exactly where {n} keeps it',
                'The new servant of {n} is gone in the morning, and so is the small chest. The big one was too heavy',
              ],
              undefined,
              true,
            );
            joy(x, -0.2);
          } else {
            money(x, -0.15);
            tell(x, 1, [
              'A cousin of {n} appears, and then a cousin of the cousin. They have a plan for a mill',
              '{n} pays for a new roof on the school. {He} is asked about the well, too',
              'People laugh at the jokes of {n} now. {He} has begun to test it with bad ones',
            ]);
          }
        },
      },
    ],
  },
  vision: {
    name: 'A revelation',
    says: 'One clear look at something nobody will build for a long time',
    does: x => {
      const all = beyond(x.w, x.l.cell, 2);
      if (!all.length) {
        tell(
          x,
          3,
          '{n} dreams of something new, and wakes up in a world that has it already',
          undefined,
          true,
        );
        return;
      }
      const t = pick(x.l, all);
      x.l.last.vision = t.id;
      tell(
        x,
        3,
        `In a dream somebody shows {n} ${t.name.toLowerCase()}, and how the parts go together. {He} draws it on the floor with coal before it fades`,
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.l.last.vision !== undefined && x.age > 12 ? 0.22 : 0),
        rest: 4,
        does: x => {
          const { w, l } = x;
          const t = TECHS[l.last.vision];
          if (has(w.k0[l.cell], w.k1[l.cell], t.id)) {
            delete l.last.vision;
            tell(
              x,
              2,
              `Everybody has ${t.name.toLowerCase()} now. {n} says {he} saw it first. Nobody asks where`,
              undefined,
              true,
            );
            return;
          }
          const ready = beyond(w, l.cell, 1).some(q => q.id === t.id);
          const open =
            w.cultures[l.cul].tr[4] * 0.5 + (1 - w.religions[w.rel[l.cell]].zeal) * 0.3 + l.fame * 0.4;
          if (ready && chance(l, 0.25 + 0.6 * open)) {
            delete l.last.vision;
            found(
              x,
              t.id,
              `${l.name} of ${at(x)} builds TECH from a drawing on a floor, and says it came in a dream`,
            );
            tell(
              x,
              1,
              `It takes four tries and one eyebrow. Then ${t.name.toLowerCase()} stands in the yard of {n}, and does what it did in the dream`,
              undefined,
              true,
            );
            joy(x, 0.35);
          } else if (chance(l, 0.4 * w.religions[w.rel[l.cell]].zeal)) {
            hurt(x, 0.35);
            l.fame = Math.min(1, l.fame + 0.15);
            tell(
              x,
              0,
              `The priests of ${F(w.religions[w.rel[l.cell]])} want to know who else was in the dream of {n}. They ask for two days`,
              undefined,
              true,
            );
            joy(x, -0.3);
          } else {
            tell(x, 2, [
              `{n} explains ${t.name.toLowerCase()} to the whole inn. They like the part with the wheels`,
              `{n} builds a small model of ${t.name.toLowerCase()}, and it does nothing. A part is missing that nobody here can make yet`,
              `{n} sells the drawing for a goose. The buyer hangs it over a crack in the wall`,
            ]);
          }
        },
      },
    ],
  },
  stone: {
    name: 'A stone from the sky',
    says: 'Metal that nobody has a name for, in the field behind the house',
    does: x => {
      starfall(x.w, x.l.cell);
      tell(
        x,
        1,
        'Something comes down in the field behind the house of {n}, and the snow around it is gone. In the morning it is still warm, and it is not stone',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.age > 14 ? 0.12 : 0),
        rest: 60,
        does: x => {
          x.l.works++;
          money(x, 0.3);
          x.l.fame = Math.min(1, x.l.fame + 0.3);
          tell(
            x,
            2,
            [
              '{n} has a smith make a knife from the thing in the field. It cuts the anvil',
              'A rich stranger buys a piece of the thing in the field from {n}, wrapped in wet cloth. {He} is never seen again',
            ],
            undefined,
            true,
          );
        },
      },
    ],
  },
  years: {
    name: 'Long years',
    says: 'Death looks the other way for a while',
    risk: 0.15,
    does: x => {
      x.l.health = 1;
      tell(x, 1, 'A cough that {n} has had since {he} was small is gone. So is the scar', undefined, true);
    },
    laws: [
      {
        odds: x => (x.age > 75 ? 0.25 : 0),
        rest: 6,
        does: x => {
          tell(x, 3, [
            '{n} goes to another burial of somebody younger. People have begun to look at {him} and count',
            'A child asks {n} what the king before the king before this one was like. “Short,” says {n}',
            '{n} is asked for the secret. {He} says it is onions, and in a month there are no onions in {t}',
          ]);
          x.l.fame = Math.min(1, x.l.fame + 0.05);
        },
      },
    ],
  },
  charm: {
    name: 'A golden tongue',
    says: 'People will want to believe every word',
    does: x => {
      x.l.nature[WARM] = 1;
      for (const p of x.l.people) if (!p.died) p.warm = Math.min(1, p.warm + 0.4);
      const p = own(x);
      if (p) {
        p.ruler.dipl = 1;
        p.legit = Math.min(1, p.legit + 0.2);
      }
      tell(
        x,
        0,
        '{n} asks for bread, and the baker cries. {He} will have to be careful with this',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.age > 22 && !own(x) && x.l.fame > 0.3 ? 0.05 : 0),
        rest: 500,
        does: x => {
          const r = prophet(x.w, x.l.cell, false);
          x.l.fame = 1;
          tell(
            x,
            1,
            `{n} says something about kindness at a market, and forty people follow {him} home. By winter it is ${F(r)}, and it has rules {he} never made`,
            undefined,
            true,
          );
        },
      },
      {
        odds: x => (x.age > 15 ? 0.2 : 0),
        rest: 4,
        does: x => {
          x.l.fame = Math.min(1, x.l.fame + 0.12);
          money(x, 0.08);
          tell(x, 2, [
            '{n} settles a quarrel about a wall that is older than both houses. Both sides thank {him}. The wall is moved',
            '{n} tells a story in the square, and the shops close to listen',
          ]);
        },
      },
    ],
  },
  sickness: {
    name: 'A sickness',
    curse: true,
    says: 'It begins with one person',
    does: x => {
      hurt(x, 0.35);
      tell(
        x,
        3,
        '{n} has a fever that no one in {t} knows. {He} holds on to the table and says it is nothing',
        undefined,
        true,
      );
      plague(x.w, x.l.cell);
    },
  },
  ruin: {
    name: 'Bad luck',
    curse: true,
    says: 'Whatever can fall will fall, and on this person',
    risk: 1.6,
    does: x => {
      money(x, -0.3);
      tell(
        x,
        3,
        'The ladder, the plate, the cat and the letter all go wrong on one day. {n} laughs about it, that first day',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.age > 5 ? 0.45 : 0),
        rest: 1,
        does: x => {
          money(x, -0.12);
          hurt(x, 0.12 * luck(x));
          joy(x, -0.08);
          const p = own(x);
          if (p && luck(x) < 0.3) p.legit = Math.max(0.05, p.legit - 0.08);
          tell(x, pick(x.l, [0, 1, 2, 3]), [
            'Lightning strikes the one tree under which {n} is not standing, and it falls on {him}',
            '{n} buys a horse on a Monday. It is stolen on Tuesday, and found on Wednesday by its first owner',
            'The bridge holds for everybody except {n}',
            '{n} wins a pig at the fair. It eats the prize money of the second game',
            'The roof of {n} comes down in still weather. The builder has never seen anything like it, and takes notes',
            'People cross the street when {n} comes, not from dislike. They have children',
          ]);
        },
      },
    ],
  },
  madness: {
    name: 'Voices',
    curse: true,
    says: 'Someone will talk to them, and it will not be you',
    does: x => {
      x.l.nature[STEADY] = 0.05;
      const p = own(x);
      if (p) p.ruler.mad = true;
      tell(
        x,
        3,
        'Somebody says the name of {n} in an empty room. It is a friendly voice. That is the worst part',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.age > 8 ? 0.35 : 0),
        rest: 3,
        does: x => {
          joy(x, -0.07);
          for (const p of x.l.people) if (!p.died) p.warm -= 0.08;
          tell(x, pick(x.l, [0, 1, 2, 3]), [
            '{n} has moved all the clocks to face the wall',
            '{n} writes forty letters to someone called Aru. Nobody called Aru has ever lived here',
            '{n} will not cross the third step any more. After a while nobody else does either',
            'In the middle of dinner {n} says “no, that was the other one” to the salt',
            '{n} paints the same door for a year. People begin to say that it is very good, and that they would not open it',
          ]);
          if (luck(x) < 0.12) x.l.fame = Math.min(1, x.l.fame + 0.2);
        },
      },
    ],
  },
  alone: {
    name: 'To be forgotten',
    curse: true,
    says: 'Faces, names and invitations will slip',
    does: x => {
      x.l.fame = 0;
      for (const p of x.l.people) {
        p.warm *= 0.3;
        if (!['mother', 'father', 'spouse', 'child'].includes(p.role)) p.near = false;
      }
      tell(
        x,
        3,
        'The innkeeper asks {n} whether {he} is new in {t}. {He} has eaten there every week for years',
        undefined,
        true,
      );
      joy(x, -0.3);
    },
    laws: [
      {
        odds: () => 0.25,
        rest: 4,
        does: x => {
          x.l.fame = 0;
          joy(x, -0.06);
          tell(x, 3, [
            '{n} is left off the list again. The man with the list is very sorry, and asks how it is spelled',
            'Somebody sits down on {n} in the temple. They both apologise',
          ]);
        },
      },
    ],
  },
  truth: {
    name: 'No more lies',
    curse: true,
    says: 'They will say what they think, to everybody, at once',
    does: x => {
      x.l.nature[BOLD] = 0.9;
      tell(
        x,
        0,
        '“It is a very ugly baby,” says {n}, and puts a hand over {his} own mouth, too late',
        undefined,
        true,
      );
    },
    laws: [
      {
        odds: x => (x.age > 6 ? 0.3 : 0),
        rest: 3,
        does: x => {
          const who = x.l.people.filter(p => !p.died && p.near);
          const p = who.length ? pick(x.l, who) : undefined;
          if (p) p.warm = Math.max(-1, p.warm - 0.3);
          x.l.fame = Math.min(1, x.l.fame + 0.08);
          const realm = own(x);
          if (realm) realm.legit = Math.max(0.05, realm.legit - 0.04);
          tell(
            x,
            2,
            p
              ? [
                  '{a} asks {n} how the soup is. {n} says it, all of it. {a} takes off the apron',
                  '{n} tells {a} what everybody has been saying for years. It is quiet for a week',
                ]
              : ['{n} is asked in court what {he} saw, and tells them, and then tells them about the judge'],
            p,
          );
        },
      },
    ],
  },
};
/** Gives it. Returns an error, or nothing. */
export function bestow(x: Scene, key: string): string {
  const g = GIFTS[key];
  const { l } = x;
  if (!g) return 'There is no such gift.';
  if (l.died) return `${l.name} is dead. Nothing helps, and nothing hurts.`;
  if (holds(l, key) && key !== 'gold') return `${l.name} has that already.`;
  (l.gifts ??= []).push({ k: key, y: x.w.year });
  g.does(x);
  l.pages.sort((a, b) => a.y - b.y || a.q - b.q);
  return '';
}
/** The laws of every gift, asked only of those who have it. */
export const GIFT_LAWS: LifeLaw[] = Object.entries(GIFTS).flatMap(([k, g]) =>
  (g.laws ?? []).map((law, n) => ({
    ...law,
    key: `gift ${k} ${n}`,
    odds: (x: Scene) => (holds(x.l, k) && since(x, `gift ${k} ${n}`) > 0 ? law.odds(x) : 0),
  })),
);
/** How much likelier than others somebody is to die this year. */
export const fate = (l: Life) => (l.gifts ?? []).reduce((a, g) => a * (GIFTS[g.k]?.risk ?? 1), 1);
