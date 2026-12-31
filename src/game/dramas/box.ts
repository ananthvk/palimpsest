// The story of a box on a table: people of one trade who paid a coin a week into it, and what became of that.
import { PAGE } from '../../words/pages';
import { V } from '../../sim/core';
import { job } from '../../sim/classes/jobs';
import { manner } from '../../sim/nobles';
import type { Drama, Finder } from './kinds';

const cap = (s: string) => s.replace(/^the /, 'The ');
export const theBox: Finder = w =>
  [
    ...w.cities.filter(c => c && !c.dead && c.band).map(c => ({ c, b: c.band!, y: w.year, how: '' })),
    ...(w.classes?.gone ?? []).map(g => ({ c: w.cities[g.city], b: g.band, y: g.y, how: g.how })),
  ]
    .filter(q => q.b.log.length > 5 && q.b.dead > 0)
    .map(({ c, b, y, how }): Drama => {
      const j = job(b.job);
      const half = Math.ceil(b.log.length / 2);
      const act = (name: string, log: [number, string][]) => ({
        name,
        from: log[0][0],
        to: log[log.length - 1][0],
        text: log.map(l => l[1]).join('. '),
      });
      return {
        key: `band${c.id}-${b.y}`,
        kind: 'Bread and hours',
        title: [`The box of the ${j.they}`, `${c.name} stands still`, cap(b.name)][b.y % 3],
        line: [
          `The ${j.they} of ${V(c)} put a box on a table in ${b.y}, and pay into it. Then soldiers come, ${b.dead > 1 ? 'more than once' : 'once'}. The box stays on the table`,
          `${cap(b.name)} of ${V(c)} have asked for small things all their life. ${b.won > b.lost ? 'They got most of them, and paid more than they cost' : 'They got few of them, and somebody was shot for it'}`,
        ][(b.y >> 1) % 2],
        pull: 0.9 + b.dead * 0.35 + Math.min(0.9, (b.won + b.lost) * 0.12) + Math.min(0.4, (y - b.y) / 400),
        from: b.y,
        to: y,
        cast: [
          { who: b.head.name, what: `${manner(b.head)}, who speaks for the ${j.they}` },
          { who: 'A master', what: 'who began as one of them, and remembers it when it suits' },
          { who: 'A soldier', what: `whose sister works in ${c.name}` },
        ],
        acts: [act('A coin a week', b.log.slice(0, half)), act(how ? PAGE.theEnd : 'So far', b.log.slice(half)), ...(how ? [{ name: 'The box', from: y, to: y, text: how }] : [])],
        asks: 'How long can one be right on an empty stomach?',
        eyes: [`the one who keeps the key of the box`, `a child in ${c.name}, who carries soup to the gate`],
        tags: [`band${c.id}`],
      };
    });
