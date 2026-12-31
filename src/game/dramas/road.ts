// Stories of people who belong to no realm: a quarter of strangers, a company for hire, a house that lends.
import { RULES } from '../../sim/rules/list';
import { PAGE } from '../../words/pages';
import { C, P, V } from '../../sim/core';
import type { Company } from '../../sim/companies';
import { quarterName, type Quarter } from '../../sim/flight';
import { manner } from '../../sim/nobles';
import { hash } from '../../sim/rng';
import type { House } from '../../sim/traders';
import type { Act, Drama, Finder } from './kinds';

const way = <T>(id: number, ways: T[]): T => ways[id % ways.length];
type Line = [number, string];
const DULL = /^Paid off by|^Hired by|took over$|was chosen$|^Opened an office|paid back the last|before everybody else/;
/** The lines worth reading: all that are not routine, with as much routine as it takes to fill a page, and none twice. */
function telling(log: Line[], most: number): Line[] {
  const once = log.filter((l, k) => log.findIndex(o => o[1] === l[1]) === k);
  const keen = once.filter(l => !DULL.test(l[1]));
  const rest = once.filter(l => DULL.test(l[1]));
  const room = Math.max(0, most - keen.length);
  const step = Math.max(1, rest.length / Math.max(1, room));
  const filler = rest.filter((_, k) => Math.floor(k / step) !== Math.floor((k - 1) / step)).slice(0, room);
  return [...keen.slice(-most), ...filler].sort((a, b) => a[0] - b[0]);
}
/** A life told in its own records: each act is a run of them. */
function chapters(all: Line[], names: string[]): Act[] {
  const log = telling(all, 11);
  const size = Math.ceil(log.length / names.length);
  return names
    .map((name, k) => ({ name, part: log.slice(k * size, (k + 1) * size) }))
    .filter(a => a.part.length)
    .map(({ name, part }) => ({
      name,
      from: part[0][0],
      to: part[part.length - 1][0],
      text: part.map(l => l[1]).join('. '),
    }));
}

const ENDS: Record<NonNullable<Quarter['end']>['how'], (from: string, to: string) => string> = {
  home: from => `They go back to ${from}. Everybody who walks in through the gate was born somewhere else`,
  melted: (from, to) => `Nobody in ${to} can say any more who came from ${from}. The name of the quarter stays on the wall`,
  driven: (_, to) => `They are driven out of ${to}, with what they can carry`,
  lost: (_, to) => `The quarter ends together with ${to}`,
};
/** A quarter that still speaks of the old town when nobody alive has seen it. */
export const theKey: Finder = w =>
  (w.flight?.all ?? [])
    .filter(q => q.keeps && w.year - q.keeps > 8)
    .map((q): Drama => {
      const from = V(w.cities[q.from]);
      const to = V(w.cities[q.to]);
      const until = q.end?.y ?? w.year;
      const home = q.end?.how === 'home';
      return {
        key: `quarter${q.id}`,
        kind: PAGE.farFromHome,
        title: way(hash(q.id, q.y, 7), [quarterName(w, q), `The road from ${w.cities[q.from].name}`, 'A house nobody has seen']),
        line: way(hash(q.id, q.y, 9), [
`In ${q.y} they left ${from} ${q.why}, and settled in ${to}. A lifetime later their grandchildren still talk about the old streets as if they had walked there this morning`,
          `A quarter of ${to} is named after ${from}, which most of the people in it have never seen. Their families left it in ${q.y}, ${q.why}`,
          `In ${to} there are doors that are painted as doors were painted in ${from}. That was in ${q.y}, before they left it ${q.why}.`,
        ]),
        pull: 1 + (home ? 1.3 : 0) + q.gave.length * 0.2 + Math.min(0.7, (until - q.y) / 300) + Math.min(0.5, q.came / 40),
        from: q.y,
        to: until,
        cast: [
          { who: `The people of ${quarterName(w, q)}`, what: `${C(w.cultures[q.cul])}, and tired of being asked` },
          { who: `The people of ${to}`, what: q.liked > 0.5 ? 'who have got used to them' : 'who have not got used to them' },
        ],
        acts: [
          { name: 'The road', from: q.y, to: q.y, text: `They leave ${from} ${q.why}, and reach ${to}` },
          ...(q.gave.length
            ? [
                {
                  name: 'What their hands know',
                  from: q.gave[0][1],
                  to: q.gave[q.gave.length - 1][1],
                  text: `They teach ${to} what it did not know, and are thanked for it by some`,
                },
              ]
            : []),
          {
            name: 'The story',
            from: q.keeps!,
            to: q.keeps!,
            text: `The last people who saw ${from} with their own eyes are dead. The quarter goes on speaking of it`,
          },
          {
            name: q.end ? PAGE.theEnd : 'Today',
            from: until,
            to: until,
            text: q.end ? ENDS[q.end.how](from, to) : `They are still in ${to}, and it is still not settled whether that is home`,
          },
        ],
        asks: home ? 'What do you do when the town in the stories turns out to be a town?' : 'How long can one be from somewhere else?',
        eyes: [
          `a grandmother in ${quarterName(w, q)}, who was born there and tells everybody that she was not`,
          `a neighbour in ${w.cities[q.to].name}, who wants to know what is in the soup`,
        ],
        tags: [`quarter${q.id}`],
      };
    });

const crowned = (c: { end?: { how: string } }) => /throne|became the ruler/.test(c.end?.how ?? '');
/** Soldiers for hire who served many, or one too well. */
export const captains: Finder = w =>
  (w.companies?.all ?? [])
    .filter(c => c.log.length > 6)
    .map((c: Company): Drama => {
      const until = c.end?.y ?? w.year;
      return {
        key: `company${c.id}`,
        kind: RULES.companies.name,
        title: way(hash(c.id, c.y, 5), [`The ${c.name}`, 'Paid until autumn', 'Somebody else’s war']),
        line: `The ${c.name} began as an army that nobody had paid. ${crowned(c) ? 'It ended on a throne' : c.broke ? 'It fought for whoever did better, and sometimes changed its mind in the middle' : 'It kept its word to people who did not always keep theirs'}`,
        pull: 0.9 + (crowned(c) ? 1.4 : 0) + Math.min(0.9, c.broke * 0.3) + Math.min(0.5, c.log.length / 48),
        from: c.y,
        to: until,
        cast: [
          { who: `${c.captain.name}, its ${c.end ? 'last captain' : 'captain'}`, what: manner(c.captain) },
          ...c.past.slice(-2).map(p => ({ who: p.name, what: `captain until ${p.to}` })),
          { who: `The treasurer of ${P(w.pol[c.from])}`, what: 'who sent an army home without its wages' },
        ],
        acts: [
          {
            name: 'Without wages',
            from: c.y,
            to: c.y,
            text: `${c.war.replace(/^the /, 'The ')} is over, and ${P(w.pol[c.from])} has no money left. Part of its army does not go home`,
          },
          ...chapters(c.log, ['Under other flags', c.end ? 'The last contract' : 'So far']),
        ],
        asks: 'Whom does a soldier betray who never swore anything to anybody?',
        eyes: [`the cook of the ${c.name}, who has cooked under every flag there is, in one kettle`, `${c.captain.name}, at night, with the accounts`],
        tags: [`company${c.id}`],
      };
    });
const lends = (h: House) => h.loans.length > 0 || h.log.some(l => l[1].startsWith('Lent') || l[1].includes('paid back'));
/** A family that lent to kings. */
export const lenders: Finder = w =>
  (w.traders?.all ?? [])
    .filter(h => h.log.length > 6)
    .map((h: House): Drama => {
      const until = h.end?.y ?? w.year;
      const failed = /^Failed/.test(h.end?.how ?? '');
      const first = h.past[0]?.name ?? h.head.name;
      return {
        key: `house${h.id}`,
        kind: 'A house of trade',
        title: way(hash(h.id, h.y, 6), [h.name, 'As good as gold', 'What the king owes']),
        line: `A family in ${V(w.cities[h.seat])} begins with ${h.deals}${lends(h) ? ' and ends up lending to kings' : ` and ends up with offices in ${h.offices.length} towns`}. ${crowned(h) ? 'Then it buys one of the thrones' : failed ? 'Then one morning everybody wants their money back' : h.end ? 'Then a king remembers that he has soldiers' : 'So far the kings have paid enough of it back'}`,
        pull: 0.9 + (crowned(h) ? 1.2 : 0) + (failed ? 1 : 0) + (h.end ? 0.3 : 0) + Math.min(0.6, (until - h.y) / 300),
        from: h.y,
        to: until,
        cast: [
          { who: `${h.head.name}, ${h.end ? 'the last head of the house' : 'head of the house'}`, what: manner(h.head) },
          ...(first !== h.head.name ? [{ who: first, what: `head of the house until ${h.past[0].to}` }] : []),
          { who: 'A clerk in the smallest office', what: 'who adds up the numbers and then adds them up again' },
        ],
        acts: chapters(h.log, ['A name on paper', lends(h) ? 'Loans to kings' : 'Cousins in every town', h.end ? 'The end of credit' : 'So far']),
        asks: 'What is a promise worth when the one who made it has an army?',
        eyes: ['the clerk, who knew first', `${h.head.name}, who knew and said nothing`],
        tags: [`house${h.id}`],
      };
    });
