// Large events, seen from inside one life. Each entry says how to tell from the world that such a thing happened here this
// year, what it means to people of different work, and what it does to them. What somebody has lived through is kept, comes
// back when they are old, and is summed up on their last page. To add a kind of event, add an entry.
import { apart } from '../around';
import { F, P } from '../core';
import type { Life, Seen } from './kinds';
import { hurt, joy, kin, luck, money, one, roll, tell, type Scene } from './scene';
import { lose } from './laws';

/** Work sorted by how it meets the world. */
const TRADES = {
  field: ['farmer', 'herder', 'fisher', 'hunter', 'miller'],
  hand: ['potter', 'smith', 'weaver', 'mason', 'baker', 'hand', 'engineer'],
  book: ['scribe', 'scholar', 'printer', 'clerk', 'coder', 'mage'],
  sword: ['soldier', 'sellsword', 'pilot'],
  shop: ['trader', 'innkeeper', 'sailor'],
  care: ['priest', 'healer', 'doctor'],
  edge: ['thief', 'singer'],
};
type Trade = keyof typeof TRADES;
const tradeOf = (l: Life) => (Object.keys(TRADES) as Trade[]).find(k => TRADES[k].includes(l.calling));

interface Moment {
  key: string;
  /** Its name if it happened here this year, or nothing. */ seen: (x: Scene) => string | null;
  /** For anybody. WHAT is the name. */ any: string[];
  /** For those whose work gives them another view of it. */ as?: Partial<Record<Trade, string[]>>;
  child?: string[];
  does?: (x: Scene) => void;
  /** How it is spoken of decades later. */ later: string[];
  /** How it is counted at the end: for one, and for several. */ sum: [one: string, many: string];
}
const wreck = (x: Scene) => (x.city?.scars ?? []).find(s => s[0] === x.w.year && s[1] >= 0.2);
/** What the chronicle says happened within a morning's walk, without its last full stop. */
const from = (x: Scene, k: string, i: number) =>
  x.news.find(e => e.k === k && e.i >= i && apart(x.w.m, e.c, x.l.cell) <= 3)?.s.replace(/\.$/, '') ?? null;
/** The house is gone, and sometimes somebody with it. */
function ruin(x: Scene) {
  const share = wreck(x)?.[1] ?? 0.3;
  if (roll(x, share)) {
    money(x, -0.35);
    hurt(x, 0.15 * luck(x));
    tell(x, 3, [
      'The house of {n} is one of those that are not there any more. {He} finds the door handle',
      '{n} looks for the street first, and then for the house, and sits down where the kitchen was',
      'What {n} owns now fits into a blanket with the corners tied',
    ]);
  }
  const p = one(x, 'spouse', 'child', 'friend', 'mother', 'father', 'sibling');
  if (p && roll(x, share * 0.3)) lose(x, p, 'what happened to the town');
  joy(x, -0.2);
}
const MOMENTS: Moment[] = [
  {
    key: 'wreck',
    seen: x => {
      const s = wreck(x);
      return s ? s[2] : null;
    },
    any: [
      'It is the year WHAT. {n} will count the other years from this one',
      '{n} is on the wrong side of {t} that day, or the right one. People argue for years about which it was',
      'Afterwards {n} walks through {t} WHAT-YEAR and greets everybody {he} meets, also those {he} does not like',
    ],
    child: [
      '{n} is carried out of {t} under somebody’s arm, and remembers only the shoes',
      '{n} is told to hold on to a rope and not to look. {He} holds on, and looks',
    ],
    as: {
      hand: [
        'There is more work in {t} than hands, for the worst of reasons. {n} rebuilds four houses before {his} own',
      ],
      care: ['{n} does not sleep for three nights. On the fourth somebody takes the lamp out of {his} hand'],
      shop: [
        '{n} gives away what is left in the store, and writes down who took what, and then burns the list',
      ],
      edge: ['For a week nobody in {t} locks anything. {n} finds that {he} cannot do it'],
      sword: ['{n} stands guard over a heap of stones, because somebody has to be told to do something'],
    },
    does: ruin,
    later: [
      'A child asks {n} about the year WHAT. {n} tells about the dog that was found alive, and not about the rest',
      '{n} still wakes when the wind smells of smoke. It has been YEARS years',
    ],
    sum: ['the wreck of {t}', 'the wreck of {t} NUMBER times over'],
  },
  {
    key: 'wonder',
    seen: x => x.city?.wonders.find(q => q.y === x.w.year)?.name ?? null,
    any: [
      'WHAT is finished. {n} stands under it with everybody else, and for a moment nobody pushes',
      'They take the ropes off WHAT. {n} says it is smaller than expected, and goes back three times to look',
    ],
    child: ['{n} is lifted up to see WHAT, and sees mostly hats'],
    as: {
      hand: [
        'WHAT is finished. On the underside of one stone, where nobody will ever look, is the name of {n}',
        '{n} has worked on WHAT for so long that the evenings are strange now',
      ],
      book: ['{n} is asked for a line to carve on WHAT. They take the shortest of the nine {he} brings'],
      shop: ['Strangers come to see WHAT, and strangers eat. {n} buys a second table'],
    },
    does: x => {
      joy(x, 0.08);
      if (['mason', 'engineer', 'smith'].includes(x.l.calling)) {
        x.l.works++;
        money(x, 0.1);
      }
    },
    later: [
      '{n} takes a grandchild’s hand and puts it flat on WHAT. “Feel that,” {he} says. “I was younger than it”',
    ],
    sum: ['the raising of WHAT', 'NUMBER great works finished'],
  },
  {
    key: 'faith',
    seen: x => {
      const r = x.w.religions[x.w.rel[x.l.cell]];
      return x.l.faith && r.id !== x.l.faith && !r.folk ? F(r) : null;
    },
    any: [
      'Most of {t} follows WHAT now. {n} goes along to see, and stands near the door',
      'The old altar is still warm when the priests of WHAT move in. {n} helps to carry the benches, because benches are benches',
      '{n} keeps the old prayers in the kitchen and says the new ones outside, for WHAT',
    ],
    as: {
      care: ['WHAT has come to {t}. {n} now does the same things for the sick under another name'],
      book: ['{n} has to copy every book in {t} again, because WHAT has another word for heaven'],
    },
    later: ['{n} says the old prayer by mistake at a burial. Three other old people join in'],
    sum: ['a change of gods', 'NUMBER changes of gods'],
  },
  {
    key: 'free',
    seen: x =>
      x.realm && x.realm.id !== x.l.realm && x.l.realm && x.w.year - x.realm.born < 2 ? P(x.realm) : null,
    any: [
      'They tear the seals off the doors in {t}. It is all WHAT now, and {n} is hoarse for two days',
      'On the first morning of WHAT {n} goes out early to see whether anything looks different',
    ],
    child: [
      'Everybody is shouting, and it is a good shout. {n} shouts WHAT as well, without knowing what it is',
    ],
    as: {
      sword: ['{n} takes the old badge off, and is given a new one that afternoon by the same sergeant'],
      book: ['{n} writes the name WHAT for the first time and has to decide how it is spelled'],
      edge: [
        'There is a song about WHAT by evening, and {n} knows who made it up, and is not modest about it',
      ],
    },
    does: x => joy(x, 0.12),
    later: [
      'Young people in {t} complain about WHAT. {n} listens for a while and then tells them what there was before',
    ],
    sum: ['the birth of WHAT', 'the birth of NUMBER realms'],
  },
  {
    key: 'seat',
    seen: x =>
      x.realm && x.realm.capY === x.w.year && x.w.year - x.realm.born > 3 && x.city?.cell === x.realm.cap
        ? P(x.realm)
        : null,
    any: [
      'The court of WHAT moves to {t}, with eleven hundred trunks. {n} holds a horse for somebody important and is never told who',
      '{t} is the seat of WHAT now. Rents double. {n} has opinions about it',
    ],
    as: {
      shop: ['The court of WHAT comes to {t} and is hungry. {n} learns six words that only rich people use'],
      edge: ['The court of WHAT comes to {t}, with silver spoons. {n} thinks about the spoons'],
    },
    does: x => money(x, 0.08),
    later: [],
    sum: ['the coming of the court to {t}', 'NUMBER arrivals of a court'],
  },
  {
    key: 'idea',
    seen: x => from(x, 'tech', 1),
    any: ['It happens here, of all places. WHAT. {n} knows somebody who knows the one who did it'],
    as: {
      book: ['WHAT. {n} had nearly thought of it {him}self, and says so for the rest of {his} life'],
      hand: ['WHAT. They come to {n} to have the first one made, and {n} makes it, and then makes it better'],
    },
    does: x => {
      if (tradeOf(x.l) === 'hand') x.l.fame = Math.min(1, x.l.fame + 0.1);
    },
    later: [],
    sum: ['one idea that the world had not had before', 'NUMBER ideas that the world had not had before'],
  },
  {
    key: 'calamity',
    seen: x => (x.plague > 0.03 ? null : from(x, 'nature', 2)),
    any: [
      'WHAT. {n} is on the roof when it comes, and stays there',
      'WHAT. {n} counts the people in the room twice',
    ],
    as: {
      field: ['WHAT. {n} walks to the end of the field, or to where it was, and back'],
      care: ['WHAT. People ask {n} why. {He} gives them something to carry'],
    },
    does: x => {
      money(x, -0.12);
      hurt(x, 0.12 * luck(x));
      joy(x, -0.1);
    },
    later: ['{n} will not sleep on the ground floor. Everybody in the family has stopped asking'],
    sum: ['one great calamity', 'NUMBER great calamities'],
  },
  {
    key: 'peace',
    seen: x => {
      const r = x.realm;
      if (!r || x.wars.length) return null;
      const war = x.w.wars.find(q => q && q.to === x.w.year && (q.a.includes(r.id) || q.d.includes(r.id)));
      return war && x.w.year - war.from > 3 ? `the ${war.name}` : null;
    },
    any: [
      'WHAT is over. {n} hears it from somebody running, and for once it is worth running for',
      'The bells for the end of WHAT start in {t} and are answered from three villages. {n} has forgotten that sound',
      'WHAT is over. The first night nobody trusts it',
      'WHAT ends on paper first, and in {t} some weeks later, when the last men come up the road',
    ],
    as: {
      sword: ['WHAT is over. {n} sleeps in a bed, and gets up in the night to sleep on the floor'],
      field: ['WHAT is over. The horses come back thinner, and two of them know {n}'],
      care: ['WHAT is over, says everyone. {n} still has forty of them lying in a barn'],
    },
    does: x => joy(x, 0.1),
    later: [
      '{n} meets a man of the same age from the other side of WHAT. They compare knees',
      '{n} finds a button from WHAT in a drawer, and cannot say how it got there, and does',
    ],
    sum: ['the end of WHAT', 'the end of NUMBER wars'],
  },
];
/** Puts the name of the event into a line. The words after "when" also serve for the year it happened in. */
const put = (line: string, what: string) =>
  line
    .replace('WHAT-YEAR', 'on the first morning')
    .replace(
      /the year WHAT/,
      /^(when|in) /.test(what)
        ? `the year ${what.replace(/^in /, 'of ').replace(/^of (a|the) /, 'of $1 ')}`
        : `the year of ${what}`,
    )
    .replace(/WHAT/g, what);

/** What of this year's history reached this person. Called before the person notices who rules them now. */
export function witness(x: Scene) {
  const { l, w } = x;
  if (x.age < 4) return;
  let told = 0;
  for (const m of MOMENTS) {
    if (told > 1) return;
    if (l.saw?.some(s => s.k === m.key && w.year - s.y < (m.key === 'peace' ? 18 : 6))) continue;
    const what = m.seen(x);
    if (!what) continue;
    const mine = x.age >= 12 ? m.as?.[tradeOf(l) ?? 'edge'] : undefined;
    const lines = x.age < 12 && m.child ? m.child : mine && l.calling && roll(x, 0.75) ? mine : m.any;
    tell(
      x,
      2,
      lines.map(s => put(s, what)),
      undefined,
      true,
    );
    (l.saw ??= []).push({ k: m.key, y: w.year, s: what });
    m.does?.(x);
    told++;
  }
}
/** Something from long ago comes back. */
export const memory = {
  key: 'memory',
  rest: 6,
  odds: (x: Scene) => (x.age > 45 && old(x).length ? 0.12 : 0),
  does: (x: Scene) => {
    const all = old(x);
    const s = all[Math.floor(luck(x) * all.length)];
    const m = MOMENTS.find(q => q.key === s.k)!;
    s.told = true;
    tell(
      x,
      3,
      m.later.map(t => put(t, s.s).replace('YEARS', String(x.w.year - s.y))),
    );
  },
};
const old = (x: Scene): Seen[] =>
  (x.l.saw ?? []).filter(
    s => !s.told && x.w.year - s.y > 14 && MOMENTS.some(m => m.key === s.k && m.later.length > 0),
  );
const NUMBERS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** What a long life has lived through, for the last page. Null when it was a quiet one. */
export function livedThrough(x: Scene): string | null {
  const parts = MOMENTS.flatMap(m => {
    const all = (x.l.saw ?? []).filter(s => s.k === m.key);
    if (!all.length) return [];
    const said = all.length === 1 ? m.sum[0] : m.sum[1].replace('NUMBER', NUMBERS[all.length] ?? 'many');
    return [put(said, all[0].s)];
  });
  if (parts.length < 2) return null;
  const list = `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return kin(x, 'child').length
    ? `{He} had seen ${list}, and told {his} children about some of it`
    : `{He} had seen ${list}`;
}
