// The laws of one life. Each says how likely something is this year, given who the person is and what goes on around
// them, and what follows. Nothing here has a date. To add something that can happen to people, add an entry.
import { PHRASE } from '../words/phrases';
import { FORMS, OUTSIDE, customOf } from '../family/customs';
import { isReal } from '../real';
import { isOn } from '../rules';
import { pick } from '../rng';
import { personName } from '../language';
import { CALLINGS } from './callings';
import { SECRETS, WANTS, type Person, type Role } from './kinds';
import {
  ageOf,
  fill,
  hurt,
  joy,
  kin,
  luck,
  money,
  one,
  roll,
  since,
  tell,
  townNear,
  type Scene,
} from './scene';
import { openCallings, takeUp } from './work';

export interface LifeLaw {
  key: string;
  /** Chance this year. */ odds: (x: Scene) => number;
  /** Years before it can happen again. Absent means once in a life. */ rest?: number;
  does: (x: Scene) => void;
}
const [BOLD, WARM, CURIOUS, STEADY, SLY] = [0, 1, 2, 3, 4];
const is = (x: Scene, k: number) => x.l.nature[k];
const between = (x: Scene, from: number, to: number) => x.age >= from && x.age < to;
/** Someone new walks into the story. */
export function meet(x: Scene, role: Role, note: string, years: number, warm: number, fem?: boolean): Person {
  const { w, l } = x;
  const woman = fem ?? luck(x) < 0.5;
  const taken = new Set([l.name, ...l.people.map(p => p.name)]);
  let name = personName(l, w.langs, w.cultures[l.cul].lang, woman);
  for (let k = 0; k < 12 && taken.has(name); k++) {
    name = personName(l, w.langs, w.cultures[l.cul].lang, woman);
  }
  const p: Person = {
    id: l.people.length + 1,
    name,
    fem: woman,
    role,
    born: Math.round(w.year - years * ((w.year - l.born) / Math.max(1, x.age))),
    died: 0,
    warm,
    note,
    near: true,
  };
  l.people.push(p);
  return p;
}
const ask = (x: Scene, key: string, who: Person | undefined, question: string, yes: string, no: string) => {
  x.l.fork = {
    key,
    y: x.w.year,
    ask: fill(x, question, who),
    yes: fill(x, yes, who),
    no: fill(x, no, who),
    who: who?.id ?? 0,
  };
};
const met = (x: Scene, want: string) => {
  const { l } = x;
  if (l.want !== want || l.wantMet) return;
  l.wantMet = x.w.year;
  tell(x, 3, WANTS[want].met, undefined, true);
  joy(x, 0.35);
};
export { met };

/** Work that nobody can do without reading. */
const LETTERED = new Set(['scribe', 'printer', 'scholar', 'engineer', 'doctor', 'clerk', 'pilot', 'coder']);
const CHILDHOOD: LifeLaw[] = [
  {
    key: 'first',
    odds: x => (between(x, 1, 3) ? 0.6 : 0),
    does: x =>
      tell(x, 1, [
        '{n} learns to walk, and at once goes in the wrong direction',
        'The first word {n} says is “no”. It will be useful',
        '{n} is found asleep in a basket with a cat that belongs to nobody',
      ]),
  },
  {
    key: 'sibling',
    odds: x => (x.age < 13 && kin(x, 'mother').length ? 0.16 : 0),
    rest: 2,
    does: x => {
      const p = meet(x, 'sibling', PHRASE.sameBed, 0, 0.5);
      tell(
        x,
        2,
        [
          'A {asib} is born, {a}. {n} is shown {ahim} and asks when {ahe} goes back',
          'There is a {asib} now, {a}. {n} has to share the warm side of the bed',
        ],
        p,
      );
    },
  },
  {
    key: 'play',
    odds: x => (between(x, 4, 12) ? 0.35 : 0),
    rest: 2,
    does: x =>
      tell(x, 1, [
        '{n} digs a hole to the other side of the world and has to be home before it is finished',
        '{n} eats something from under a tree on a dare. It is a long night',
        '{n} asks where the sun goes. {He} is given three answers by three people and keeps all of them',
        '{n} has a place behind the wall that nobody knows about. Everybody knows about it',
        '{n} follows the soldiers to the edge of {t} and is brought back by the ear',
        '{n} keeps a frog in a jar and lets it go on the third day, with a speech',
      ]),
  },
  {
    key: 'friend',
    odds: x =>
      between(x, 5, 60) && kin(x, 'friend').length < 3 ? (x.age < 20 ? 0.16 : 0.05) * (0.5 + is(x, WARM)) : 0,
    rest: 4,
    does: x => {
      const young = x.age < 14;
      const p = meet(
        x,
        'friend',
        young ? 'met as a child' : 'met in the usual way, by arguing',
        x.age + luck(x) * 4 - 2,
        0.6,
      );
      tell(
        x,
        1,
        young
          ? [
              '{n} and {a} throw stones at each other, and are friends by evening',
              '{a} has a dog. {n} becomes a friend of the dog, and then of {a}',
            ]
          : [
              '{n} and {a} disagree about everything, every week, at the same table',
              '{a} lends {n} something and never asks for it back. {n} notices that',
            ],
        p,
      );
    },
  },
  {
    key: 'letters',
    odds: x => {
      if (!knows(x, 'writing') || !between(x, 6, 40)) return 0;
      if (LETTERED.has(x.l.calling)) return 1;
      const school = (x.city && x.city.pop > 3 ? 1 : 0.4) * (knows(x, 'printing') ? 2.5 : 1);
      return school * (x.age < 14 ? 0.1 : 0.03) * (0.4 + 1.4 * is(x, CURIOUS)) * (0.5 + x.l.money);
    },
    does: x => {
      tell(
        x,
        3,
        [
          '{n} learns the letters from someone who shouts',
          '{n} learns to read, and finds out what the sign on the bridge has been saying all these years',
        ],
        undefined,
        true,
      );
      met(x, 'letters');
    },
  },
];
const knows = (x: Scene, tool: string) => openCallings(x.w, x.l.cell, true).tools.has(tool);

const WORK: LifeLaw[] = [
  {
    key: 'calling',
    odds: x => (x.l.calling === '' && x.age >= 12 ? 0.35 + (x.age - 12) * 0.2 : 0),
    does: x => {
      const old = one(x, 'father', 'mother');
      takeUp(x, Object.keys(CALLINGS)[x.l.last.wish ?? -1]);
      const teacher = meet(
        x,
        'teacher',
        `taught them to be a ${CALLINGS[x.l.calling].name}`,
        x.age + 22 + luck(x) * 20,
        0.2,
      );
      tell(
        x,
        0,
        [
          '{n} is sent to {a}, to become a {work}. The first year is sweeping',
          '{a} looks at {n} for a while and says {he} will do. {n} is going to be a {work}',
        ],
        teacher,
        true,
      );
      if (old && luck(x) < 0.3) {
        old.warm -= 0.25;
        tell(x, 0, '{a} had something else in mind for {n}, and says so once a week', old);
      }
    },
  },
  {
    key: 'day',
    odds: x => (x.l.calling ? 0.42 : 0),
    rest: 1,
    does: x => tell(x, 1, CALLINGS[x.l.calling].days),
  },
  {
    key: 'best',
    odds: x => (x.l.calling && x.l.skill > 0.45 ? 0.07 * x.l.skill * (0.5 + is(x, CURIOUS)) : 0),
    rest: 9,
    does: x => {
      tell(x, 2, CALLINGS[x.l.calling].best, undefined, true);
      x.l.works++;
      x.l.fame = Math.min(1, x.l.fame + 0.16 + 0.14 * luck(x));
      money(x, 0.12);
      joy(x, 0.18);
      if (x.l.fame > 0.42) met(x, 'known');
      if (x.l.skill > 0.72) met(x, 'master');
    },
  },
  {
    key: 'bad',
    odds: x => (x.l.calling ? 0.05 * (CALLINGS[x.l.calling].risk ?? 1) : 0),
    rest: 5,
    does: x => {
      const risk = CALLINGS[x.l.calling].risk ?? 1;
      tell(x, 3, CALLINGS[x.l.calling].bad);
      money(x, -0.14);
      joy(x, -0.12);
      hurt(x, 0.09 * risk * luck(x));
    },
  },
  {
    key: 'gone',
    odds: x => {
      const c = CALLINGS[x.l.calling];
      return c?.until?.some(t => knows(x, t)) && x.age > 16 && x.age < 60 ? 0.12 : 0;
    },
    rest: 12,
    does: x => {
      const was = CALLINGS[x.l.calling].name;
      takeUp(x);
      if (CALLINGS[x.l.calling].name === was) return;
      tell(
        x,
        0,
        `Nobody needs a ${was} any more. There is a machine for it, or a better way. {n} becomes a {work}, and is the oldest beginner there`,
        undefined,
        true,
      );
      x.l.skill *= 0.4;
      joy(x, -0.1);
    },
  },
  {
    key: 'pupil',
    odds: x => (x.l.skill > 0.5 && x.age > 30 && kin(x, 'pupil').length < 2 ? 0.07 : 0),
    rest: 9,
    does: x => {
      const p = meet(x, 'pupil', `came to learn from ${x.l.name}`, 13 + luck(x) * 4, 0.3);
      tell(
        x,
        0,
        [
          '{a} comes to {n} to learn. {n} hears {his} own teacher’s words come out of {his} own mouth',
          '{n} takes on {a}, who breaks two things on the first day and cries about only one',
        ],
        p,
      );
    },
  },
  {
    key: 'beaten',
    odds: x => (kin(x, 'pupil').some(p => ageOf(x, p) > 22) ? 0.1 : 0),
    rest: 20,
    does: x => {
      const p = kin(x, 'pupil').find(q => ageOf(x, q) > 22)!;
      tell(
        x,
        2,
        '{a} is better at it than {n} now. They both know, and neither says it. {n} brings {ahim} the good tools in a cloth',
        p,
        true,
      );
      joy(x, 0.12);
      p.warm = 0.9;
    },
  },
  {
    key: 'house',
    odds: x => (x.l.money > 0.5 && x.age > 20 ? 0.2 : 0),
    does: x => {
      tell(
        x,
        0,
        '{n} buys a house in {t}, with a roof that needs work and a neighbour who says so',
        undefined,
        true,
      );
      money(x, -0.3);
      met(x, 'roof');
    },
  },
];
/** How many somebody may be married to at once, by the custom of their people. */
const mayMarry = (x: Scene) =>
  isReal(x.w) || !isOn(x.w, 'family') ? 1 : FORMS[customOf(x.w, x.l.cul).form].most;
const HEART: LifeLaw[] = [
  {
    key: 'love',
    odds: x =>
      x.age > 16 && x.age < 58 && !kin(x, 'love').length && kin(x, 'spouse').length < mayMarry(x)
        ? (x.age < 32 ? 0.17 : 0.06) * (0.5 + is(x, WARM)) * (kin(x, 'spouse').length ? 0.15 * x.l.money : 1)
        : 0,
    rest: 3,
    does: x => {
      const same = luck(x) < 0.07;
      const p = meet(x, 'love', 'the one', x.age + luck(x) * 8 - 4, 0.65, same ? x.l.fem : !x.l.fem);
      tell(
        x,
        1,
        [
          '{n} sees {a} carry a ladder through a crowd, badly, and that is that',
          '{a} laughs at something {n} did not mean as a joke. {n} walks home the long way',
          '{n} has gone to the same well four times today. {a} works across from it',
        ],
        p,
        true,
      );
      joy(x, 0.2);
    },
  },
  {
    key: 'marry',
    odds: x => (kin(x, 'love').length && x.age > 18 ? 0.4 : 0),
    rest: 3,
    does: x => {
      const p = kin(x, 'love')[0];
      ask(
        x,
        'marry',
        p,
        'Should {n} marry {a}?',
        '{n} asks {a}, and has forgotten the words by the second one',
        '{n} waits, and says nothing, and hopes that is understood',
      );
      tell(
        x,
        2,
        [
          'People have started to say {n} and {a} as if it were one word',
          '{a} asks {n} what {he} is waiting for',
        ],
        p,
      );
    },
  },
  {
    key: 'child',
    odds: x => {
      const p = kin(x, 'spouse')[0];
      // Two people who are both followed have their children once.
      if (!p || (p.life && p.life < x.l.id)) return 0;
      const mother = x.l.fem ? x.age : p.fem ? ageOf(x, p) : 99;
      return mother < 43 && x.l.fem !== p.fem ? 0.24 / (1 + 0.3 * kin(x, 'child').length) : 0;
    },
    rest: 2,
    does: x => {
      const p = meet(x, 'child', 'their child', 0, 0.8);
      const first = x.l.people.filter(q => q.role === 'child').length === 1;
      tell(
        x,
        pick(x.l, [0, 1, 2, 3]),
        first
          ? [
              '{a} is born. {n} counts the fingers twice',
              '{n} has a {akid}, {a}. {n} is afraid of everything from this day on, in a new way',
            ]
          : [
              'Another one: {a}. The others look at {ahim} and then at the food',
              '{a} is born in the time it takes to fetch someone',
            ],
        p,
        first,
      );
      joy(x, 0.15);
      money(x, -0.04);
      if (kin(x, 'child').length >= 3) met(x, 'family');
      // Birth is dangerous where nobody washes their hands.
      const danger = knows(x, 'medicine') ? 0.002 : 0.012;
      const mother = x.l.fem ? null : x.l.people.find(q => q.role === 'spouse' && !q.died);
      if (mother?.fem && luck(x) < danger) lose(x, mother, 'the birth of {ahis} child');
      else if (x.l.fem && luck(x) < danger) hurt(x, 0.9);
    },
  },
  {
    key: 'outside',
    odds: x => {
      const p = kin(x, 'love')[0];
      return p && !isReal(x.w) && x.l.fem !== p.fem && x.age > 17 && x.age < 43 && !p.life ? 0.05 : 0;
    },
    rest: 8,
    does: x => {
      const p = meet(x, 'child', 'born before any wedding', 0, 0.8);
      const share = isOn(x.w, 'family') ? OUTSIDE[customOf(x.w, x.l.cul).outside].share : 0;
      tell(
        x,
        share > 0.8 ? 1 : 3,
        share > 0.8
          ? '{a} is born, and nobody in {t} asks {n} whether there was a wedding. There was not'
          : share > 0.2
            ? '{a} is born before there was a wedding. {n} is told what such a child may have, and it is less'
            : '{a} is born before there was a wedding. In {t} people cross the street, and {n} learns who does not',
        p,
        true,
      );
      joy(x, share > 0.8 ? 0.15 : -0.05);
    },
  },
  {
    key: 'foundling',
    odds: x =>
      kin(x, 'spouse').length && !kin(x, 'child').length && x.age > 30 && x.age < 55
        ? 0.08 * (0.5 + is(x, WARM))
        : 0,
    does: x => {
      const p = meet(x, 'child', 'taken in', 3 + luck(x) * 5, 0.6);
      tell(
        x,
        3,
        'A child without anyone, called {a}, is fed at the back door for a week. Then there is a bed. Nobody decides it',
        p,
        true,
      );
      if (x.l.want === 'family') met(x, 'family');
    },
  },
  {
    key: 'quarrel',
    odds: x =>
      kin(x, 'spouse', 'sibling', 'friend', 'child').some(p => ageOf(x, p) > 14) ? 0.09 * (1.4 - x.l.joy) : 0,
    rest: 4,
    does: x => {
      const p = pick(
        x.l,
        kin(x, 'spouse', 'sibling', 'friend', 'child').filter(q => ageOf(x, q) > 14),
      );
      p.warm -= 0.3;
      tell(
        x,
        3,
        [
          '{n} and {a} have words about money, which is to say about something else',
          '{n} says a thing to {a} that is true, and cannot be put back',
          '{a} forgets a day that {n} had thought about for weeks',
        ],
        p,
      );
      joy(x, -0.08);
      if (p.warm < -0.25) {
        tell(
          x,
          3,
          [
            '{a} stops coming. There is a plate too many for a while',
            '{n} and {a} cross the street now when they see each other',
          ],
          p,
          true,
        );
        if (p.role === 'friend') p.role = 'rival';
        else p.near = false;
      }
    },
  },
  {
    key: 'mend',
    odds: x => (x.l.people.some(p => !p.died && !p.near) ? 0.07 * (0.6 + is(x, WARM)) : 0),
    rest: 3,
    does: x => {
      const p = x.l.people.find(q => !q.died && !q.near)!;
      ask(
        x,
        'mend',
        p,
        '{a} has sent word. Should {n} answer?',
        '{n} answers {a}',
        '{n} puts the letter away',
      );
      tell(
        x,
        0,
        'After all this time there is word from {a}. It is four lines long, and one of them is about the weather',
        p,
      );
    },
  },
  {
    key: 'rival',
    odds: x => (x.l.calling && x.age > 18 && !kin(x, 'rival').length ? 0.05 * (0.6 + is(x, BOLD)) : 0),
    rest: 15,
    does: x => {
      const p = meet(x, 'rival', 'wants the same things', x.age + luck(x) * 10 - 5, -0.4);
      tell(
        x,
        2,
        [
          '{a} opens up across the street and does what {n} does, a little cheaper',
          '{a} tells people a story about {n}. It is a good story, and most of it is not so',
          'Something goes to {a} that had been promised to {n}',
        ],
        p,
      );
    },
  },
  {
    key: 'fall',
    odds: x => (kin(x, 'rival').length ? 0.06 : 0),
    rest: 8,
    does: x => {
      const p = kin(x, 'rival')[0];
      if (luck(x) < 0.5) {
        ask(
          x,
          'help',
          p,
          '{a} is in trouble, and {n} could help. Should {he}?',
          '{n} knocks at the door of {a}',
          '{n} lets it happen',
        );
        tell(x, 1, 'Things go badly for {a}. The shutters stay down, and {ahe} has sold the horse', p);
        met(x, 'even');
      } else {
        tell(
          x,
          1,
          [
            '{a} gets the thing that {n} wanted, and wears it to the market',
            '{a} has the better year, and is polite about it, which is the worst part',
          ],
          p,
        );
        joy(x, -0.08);
        money(x, -0.05);
      }
    },
  },
];
/** Somebody dies. The person is the one who has to go on. */
export function lose(x: Scene, p: Person, why: string) {
  p.died = x.w.year;
  const line: Partial<Record<Role, string[]>> = {
    mother: [
      '{a}, mother of {n}, dies of WHY. {n} finds that {he} knows all her recipes and none of the amounts',
    ],
    father: ['{a}, father of {n}, dies of WHY. His boots stay by the door until spring'],
    spouse: [
      '{a} dies of WHY. {n} still sleeps on one side of the bed',
      '{a} dies of WHY. {n} says something to {ahim} the next morning, and stops halfway',
    ],
    child: ['{a}, {akid} of {n}, dies of WHY. There is nothing to write here'],
    friend: [
      '{a} dies of WHY. {n} loses the only other person who was there',
      '{a} dies of WHY. {n} still saves up things to tell {ahim}',
    ],
    sibling: ['{a}, {asib} of {n}, dies of WHY. Nobody else is left who knows about the frog'],
    rival: ['{a} dies of WHY. {n} goes to the burial and stands at the back, and is surprised'],
    teacher: ['{a}, who taught {n}, dies of WHY. {n} gets the hammer, or what was the hammer in their work'],
    love: [
      '{a} dies of WHY, before anything was settled. {n} is not family, and has to hear it in the street',
    ],
    pupil: ['{a} dies of WHY. {n} puts {ahis} tools away last'],
  };
  tell(
    x,
    pick(x.l, [0, 2, 3]),
    (line[p.role] ?? line.friend!).map(s => s.replace('WHY', why)),
    p,
    true,
  );
  joy(x, p.role === 'rival' ? -0.02 : -0.12 - 0.25 * Math.max(0, p.warm));
}
const ROAD: LifeLaw[] = [
  {
    key: 'journey',
    odds: x => (x.age > 15 && x.age < 65 ? 0.045 * (0.4 + is(x, BOLD) + is(x, CURIOUS)) : 0),
    rest: 6,
    does: x => {
      const { w, l } = x;
      const to = w.cities.filter(c => c && !c.dead && c !== x.city && w.m.mass[c.cell] === w.m.mass[l.cell]);
      if (!to.length) return;
      const near = to.sort((a, b) => dist(x, a.cell) - dist(x, b.cell)).slice(0, 6);
      const c = pick(l, near);
      tell(x, 1, [
        `{n} travels to [[t${c.id}|${c.name}]] and back, and finds {t} smaller than {he} left it`,
        `{n} goes to [[t${c.id}|${c.name}]] on business and stays three weeks longer than the business`,
      ]);
      if (w.m.coast[c.cell]) met(x, 'sea');
      joy(x, 0.05);
    },
  },
  {
    key: 'move',
    odds: x => {
      const push = x.hunger > 1.15 || x.battle || (x.realm && x.w.unrest[x.l.cell] > 0.6) ? 0.12 : 0.012;
      return x.age > 18 && x.age < 60
        ? push * (0.5 + is(x, BOLD)) * (x.l.want === 'far' && !x.l.wantMet ? 3 : 1)
        : 0;
    },
    rest: 10,
    does: x => {
      const c = elsewhere(x);
      if (!c) return;
      x.l.last.moveTo = c.id;
      ask(
        x,
        'move',
        undefined,
        `Should {n} leave {t} for [[t${c.id}|${c.name}]]?`,
        '{n} packs, and it all fits on one cart',
        '{n} stays. Somebody has to',
      );
      tell(x, 0, [
        `There is said to be work in [[t${c.id}|${c.name}]]`,
        `Half the street has gone to [[t${c.id}|${c.name}]]. {n} hears that it is better there, from people who have not been`,
      ]);
    },
  },
  {
    key: 'coast',
    odds: x => (x.w.m.coast[x.l.cell] && x.l.want === 'sea' ? 1 : 0),
    does: x => met(x, 'sea'),
  },
];
const dist = (x: Scene, cell: number) =>
  Math.abs((cell % x.w.m.w) - (x.l.cell % x.w.m.w)) +
  Math.abs(Math.floor(cell / x.w.m.w) - Math.floor(x.l.cell / x.w.m.w));
/** A better town, not too far: bigger, fed and at peace. */
function elsewhere(x: Scene) {
  const { w, l } = x;
  const good = w.cities.filter(
    c =>
      c &&
      !c.dead &&
      c !== x.city &&
      dist(x, c.cell) < 22 &&
      w.m.mass[c.cell] === w.m.mass[l.cell] &&
      c.pop > (x.city?.pop ?? 1) * 0.5 &&
      w.plag[c.cell] < 0.05,
  );
  return good.sort((a, b) => b.pop / (6 + dist(x, b.cell)) - a.pop / (6 + dist(x, a.cell)))[0];
}
const HIDDEN: LifeLaw[] = [
  {
    key: 'secret',
    odds: x => (!x.l.secret && x.age > 15 && x.age < 60 ? 0.05 * (0.6 + is(x, SLY)) : 0),
    does: x => {
      const { l } = x;
      const can = Object.keys(SECRETS).filter(
        k =>
          (k !== 'other' || kin(x, 'spouse').length) &&
          (k !== 'letter' || knows(x, 'writing')) &&
          (k !== 'debt' || knows(x, 'coinage')) &&
          (k !== 'voice' || !!x.w.m.nat),
      );
      l.secret = pick(l, can);
      l.secretY = x.w.year;
      tell(x, 3, SECRETS[l.secret].begin, undefined, true);
    },
  },
  {
    key: 'out',
    odds: x => (x.l.secret && !x.l.secretOut && x.w.year - x.l.secretY > 3 ? 0.02 * (1.5 - is(x, SLY)) : 0),
    does: x => {
      const s = SECRETS[x.l.secret];
      x.l.secretOut = x.w.year;
      tell(x, 2, s.out, undefined, true);
      joy(x, -s.shame * 0.6);
      x.l.fame *= 1 - s.shame * 0.5;
      const p = one(x, 'spouse', 'friend', 'child');
      if (!p) return;
      p.warm -= s.shame;
      if (p.warm < 0) {
        p.near = false;
        tell(x, 3, '{a} is gone by the end of the week', p);
      } else tell(x, 3, '{a} says {ahe} had known for years, and passes the bread', p);
    },
  },
  {
    key: 'confess',
    odds: x =>
      x.l.secret && !x.l.secretOut && x.w.year - x.l.secretY > 6 && one(x, 'spouse', 'friend') ? 0.03 : 0,
    rest: 12,
    does: x => {
      const p = one(x, 'spouse', 'friend')!;
      ask(
        x,
        'confess',
        p,
        'Should {n} tell {a} what {he} has kept quiet about?',
        '{n} tells {a}, all of it, looking at the table',
        '{n} says it was nothing',
      );
      tell(x, 3, '{a} asks {n} what is wrong, and for once waits for the answer', p);
    },
  },
];
const WORLD: LifeLaw[] = [
  {
    key: 'war',
    odds: x => (x.wars.length && x.foe && x.age > 5 ? 0.6 : 0),
    rest: 7,
    does: x => {
      const fit = x.age > 17 && x.age < 45 && x.l.calling !== 'soldier';
      tell(
        x,
        1,
        [
          '{r} is at war with {foe}. Bread goes up the same afternoon',
          'War with {foe}. People in {t} who could not find it on a map know all about it by supper',
        ],
        undefined,
        true,
      );
      if (fit && luck(x) < 0.5) {
        ask(
          x,
          'enlist',
          undefined,
          'They are taking names for the army of {r}. Should {n} go?',
          '{n} puts {his} name down',
          '{n} finds something to do in the back',
        );
      }
    },
  },
  {
    key: 'battle',
    odds: x => (x.battle ? 0.7 : 0),
    rest: 3,
    does: x => {
      tell(
        x,
        2,
        [
          'They fight so close to {t} that {n} can hear it, and then can hear it stop',
          'Soldiers come through. They pay for some of what they take',
          '{n} spends two nights in a cellar with nine people and a goat',
        ],
        undefined,
        true,
      );
      hurt(x, 0.12 * luck(x));
      money(x, -0.12);
      joy(x, -0.1);
    },
  },
  {
    key: 'plague',
    odds: x => (x.plague > 0.03 ? 0.8 : 0),
    rest: 4,
    does: x => {
      tell(
        x,
        3,
        [
          'There is sickness in {t}. Doors have marks on them, and {n} learns to read the marks',
          'The sickness is in the next street, and then it is in this one',
        ],
        undefined,
        true,
      );
      hurt(x, 0.35 * luck(x));
      const p = one(x, 'spouse', 'child', 'friend', 'mother', 'father', 'sibling', 'rival');
      if (p && luck(x) < 0.4) lose(x, p, 'the sickness');
      else if (is(x, WARM) > 0.6) tell(x, 3, '{n} carries water to houses that nobody else goes into');
    },
  },
  {
    key: 'hunger',
    odds: x => (x.hunger > 1.2 ? 0.5 : 0),
    rest: 4,
    does: x => {
      tell(
        x,
        3,
        [
          'There is not enough to eat in {t}. {n} knows how many beans are in the jar',
          'They eat the seed corn, and do not look at each other while they do',
        ],
        undefined,
        true,
      );
      hurt(x, 0.14);
      joy(x, -0.12);
      money(x, -0.08);
    },
  },
  {
    key: 'tool',
    odds: x => (x.tools.length && x.age > 6 ? 0.5 : 0),
    rest: 6,
    does: x =>
      tell(x, 1, [
        `Something new has come to {t}: ${low(x.tools[x.tools.length - 1])}. {n} does not see what it is for`,
        `{n} sees ${low(x.tools[x.tools.length - 1])} for the first time, walks round it, and has questions`,
      ]),
  },
  {
    key: 'news',
    odds: x => (x.news.length && x.age > 7 ? 0.55 : 0),
    rest: 2,
    does: x => {
      const e = [...x.news].sort((a, b) => b.i - a.i)[0];
      tell(x, 2, [
        `They talk of one thing in {t} that year. ${e.s}`,
        `{n} is in the market when it is read out. ${e.s}`,
      ]);
    },
  },
];
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const AGEING: LifeLaw[] = [
  {
    key: 'ill',
    odds: x =>
      (x.age < 6 ? 0.07 : 0.03 + Math.max(0, x.age - 45) * 0.0035) * (knows(x, 'medicine') ? 0.5 : 1),
    rest: 4,
    does: x => {
      tell(x, 3, [
        '{n} is ill for most of the winter, and is told afterwards who sat there',
        'A fever. {n} says things to people who are not in the room',
        '{n} coughs until spring',
      ]);
      hurt(x, 0.05 + 0.3 * luck(x));
    },
  },
  {
    key: 'grandchild',
    odds: x => (kin(x, 'child').some(p => ageOf(x, p) > 22) ? 0.14 : 0),
    rest: 4,
    does: x => {
      const p = pick(
        x.l,
        kin(x, 'child').filter(q => ageOf(x, q) > 22),
      );
      tell(
        x,
        1,
        [
          '{a} has a child. {n} is allowed to hold it, and is told how',
          'There is a new one at the house of {a}, with the ears of {n}',
        ],
        p,
      );
      joy(x, 0.12);
      if (x.l.want === 'family') met(x, 'family');
    },
  },
  {
    key: 'grey',
    odds: x => (x.age > 52 ? 0.25 : 0),
    rest: 6,
    does: x =>
      tell(x, 3, [
        '{n} calls a child by the name of somebody who has been dead for thirty years. The child answers',
        '{n} sits in the sun against the wall and is greeted by everyone who passes. {He} knows about half of them',
        '{n} walks to the end of the street. It used to be shorter',
        '{n} gives away things that people will need, one at a time, so that it is not noticed',
        'People ask {n} how it was before. {n} tells them, and it gets a little better every time',
      ]),
  },
  {
    key: 'peace',
    odds: x => (x.l.want === 'peace' && x.age > 45 && !x.wars.length && x.l.money > 0.35 ? 0.08 : 0),
    does: x => met(x, 'peace'),
  },
  {
    key: 'quiet',
    odds: x => (x.age > 14 ? 0.1 : 0),
    rest: 5,
    does: x =>
      tell(x, 1, [
        'Nothing happens this year. {n} will think of it, later, as one of the good ones',
        '{n} plants a tree. It is for somebody else, as trees are',
        'It snows on the wrong day, and all of {t} stops to look at it',
        '{n} finds a coin with the face of a ruler nobody remembers, and keeps it',
        '{n} makes the soup {his} mother made. It is not the same. It is not bad',
      ]),
  },
];
export const LAWS: LifeLaw[] = [...CHILDHOOD, ...WORK, ...HEART, ...ROAD, ...HIDDEN, ...WORLD, ...AGEING];

/** What follows from a choice. */
export const ANSWERS: Record<string, (x: Scene, yes: boolean, who?: Person) => void> = {
  marry: (x, yes, p) => {
    if (!p || p.died) return;
    if (yes) {
      p.role = 'spouse';
      p.note = `married in ${x.w.year}`;
      tell(
        x,
        1,
        [
          '{n} and {a} are married. It rains, which is said to be lucky by everyone who has a coat',
          '{n} marries {a}. An uncle speaks for too long',
        ],
        p,
        true,
      );
      joy(x, 0.25);
    } else {
      p.warm -= 0.5;
      p.near = false;
      p.role = 'friend';
      p.note = 'once nearly more than a friend';
      tell(x, 1, '{a} marries somebody else in the autumn. {n} sends a good present', p, true);
      joy(x, -0.12);
    }
  },
  mend: (x, yes, p) => {
    if (!p || p.died) return;
    p.near = yes;
    p.warm = yes ? 0.4 : p.warm - 0.2;
    tell(
      x,
      1,
      yes
        ? '{n} and {a} meet halfway, at an inn, and talk about the food for an hour before anything else'
        : '{n} does not answer {a}. The letter stays in the drawer with the string',
      p,
      yes,
    );
    joy(x, yes ? 0.15 : -0.03);
  },
  help: (x, yes, p) => {
    if (!p || p.died) return;
    if (yes) {
      money(x, -0.1);
      p.role = 'friend';
      p.note = 'was an enemy first';
      p.warm = 0.5;
      tell(
        x,
        2,
        '{n} helps {a} up again. Neither of them is comfortable. A basket of eggs comes every month after that',
        p,
        true,
      );
    } else {
      p.near = false;
      tell(
        x,
        2,
        '{a} leaves {t} with one bag. {n} watches from behind the curtain, and the curtain moves',
        p,
        true,
      );
    }
  },
  move: (x, yes) => {
    const c = x.w.cities[x.l.last.moveTo];
    if (!yes || !c || c.dead) {
      return tell(x, 1, '{n} stays in {t}. The ones who left write that it is much the same there');
    }
    tell(
      x,
      1,
      `{n} leaves {t} for [[t${c.id}|${c.name}]], and looks back once, at the wrong moment`,
      undefined,
      true,
    );
    x.l.cell = c.cell;
    x.l.fed = x.w.food[c.cell];
    x.city = c;
    for (const p of x.l.people) {
      if (['friend', 'rival', 'teacher', 'mother', 'father', 'sibling'].includes(p.role) && luck(x) < 0.8) {
        p.near = false;
      }
    }
    met(x, 'far');
    if (x.w.m.coast[c.cell]) met(x, 'sea');
  },
  confess: (x, yes, p) => {
    if (!p || p.died) return;
    if (!yes) {
      return tell(x, 3, '“It is nothing,” says {n}. {a} nods, and it is a little less warm in the room', p);
    }
    p.warm = Math.min(1, p.warm + 0.2);
    tell(
      x,
      3,
      '{a} listens to the end, and then asks if {n} has eaten. It is easier to carry after that',
      p,
      true,
    );
    joy(x, 0.15);
  },
  enlist: (x, yes) => {
    if (!yes) return tell(x, 2, 'The column leaves without {n}. {He} does not go to the gate to watch');
    tell(
      x,
      2,
      [
        '{n} comes home from the war with {foe}. {He} sleeps on the floor for a month',
        '{n} was in the war with {foe}. {He} tells the funny parts',
      ],
      undefined,
      true,
    );
    hurt(x, 0.15 + 0.45 * luck(x) * luck(x));
    x.l.fame = Math.min(1, x.l.fame + 0.08);
    x.l.nature[BOLD] = Math.min(1, x.l.nature[BOLD] + 0.1);
    joy(x, -0.15);
  },
};
/** How the person decides when nobody whispers. */
export const LEANS: Record<string, (x: Scene, who?: Person) => number> = {
  marry: (x, p) => 0.55 + 0.4 * (p?.warm ?? 0),
  mend: x => 0.25 + 0.6 * is(x, WARM),
  help: x => 0.1 + 0.7 * is(x, WARM),
  move: x => 0.2 + 0.6 * is(x, BOLD),
  confess: x => 0.2 + 0.4 * is(x, WARM) - 0.3 * is(x, SLY),
  enlist: x => 0.1 + 0.6 * is(x, BOLD) - 0.2 * is(x, STEADY),
};
export { roll, since, townNear };
