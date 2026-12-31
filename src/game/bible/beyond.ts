// The sky, magic, faiths and gods.
import { preachedBy } from '../../sim/words/phrases';
import { PAGE } from '../../words/pages';
import { BIOMES } from '../../sim/kinds';
import type { World } from '../../sim/types';
import { artsOf, magicPage } from '../arts';
import { creed } from '../creed';
import { heavenPage } from '../heaven';
import { mythFor } from '../myth/tell';
import { skyD } from '../sky';
import { teachingsOf } from '../teachings';
import { living } from './peoples';
import { and, count, point, prose } from './write';

export function sky(w: World): string[] {
  const first = living(w)[0];
  const d = first && skyD(w, first.id);
  const lands = new Map<string, number>();
  for (let i = 0; i < w.m.n; i++) {
    if (!w.m.land[i]) continue;
    const name = BIOMES[w.m.biome[i]].toLowerCase();
    lands.set(name, (lands.get(name) ?? 0) + 1);
  }
  const most = [...lands].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return [
    prose([
      `It is year ${w.year}`,
      `Most of the land is ${and(most.map(q => q[0]))}`,
      d?.moons.length ? `In the sky: ${and(d.moons)}` : '',
    ]),
    '',
    ...(d?.cal ? [point(`The calendar of the ${first.name}`, `${d.cal.say} The months are ${and(d.cal.months.map(m => m.name))}`)] : []),
    ...(d ? [point('The bright band across the night', `${d.band.name}. ${d.band.tale}`)] : []),
    ...(d?.figures ?? []).slice(0, 6).map(f => point(`${f.name}, ${f.gloss}`, f.tale)),
    '',
  ];
}
export function magic(w: World): string[] {
  if (!w.magic) return [];
  return artsOf(w)
    .filter(a => a.who.length)
    .sort((a, b) => b.who.reduce((n, q) => n + q.v, 0) - a.who.reduce((n, q) => n + q.v, 0))
    .slice(0, 6)
    .flatMap(a => {
      const d = magicPage(w, a.id);
      return [
        `### ${a.name}`,
        '',
        prose([a.sums, d?.draws]),
        '',
        point('How it is done', a.how),
        point(PAGE.whatItCosts, a.cost),
        ...(d?.truth ?? []).slice(0, 4).map(q => point(q.q.replace(/\?$/, ''), q.is)),
        point('Who can do it', and(a.who.slice(0, 5).map(q => `the ${q.name}`))),
        '',
      ];
    });
}
export function faiths(w: World): string[] {
  return w.religions
    .filter(r => r && !r.died && !r.folk && r.pop > 0)
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 7)
    .flatMap(r => {
      const c = creed(w, r);
      const m = mythFor(w, r.id);
      const t = teachingsOf(w, r.id);
      return [
        `### ${r.name}`,
        '',
        prose([`${count(r.pop)} follow it`, r.founder && preachedBy(r.founder, r.born), !m && c?.story]),
        '',
        ...(m ? [`${m.story.join(' ')}`, ''] : []),
        ...(t?.rules ?? []).slice(0, 7).map(q => point(q.side[0].toUpperCase() + q.side.slice(1), q.say)),
        ...(c?.days ?? []).map(q => point(q.n, q.s)),
        '',
      ];
    });
}
export function gods(w: World): string[] {
  const d = heavenPage(w);
  return (d?.gods ?? []).slice(0, 12).flatMap(g => [
    `### ${g.title[0].toUpperCase()}${g.title.slice(1)}`,
    '',
    prose([`${g.rank}, once ${g.was}`, g.auth.length ? `Holds ${and(g.auth.map(a => a.name.toLowerCase()))}` : '']),
    '',
    ...g.tale.slice(-5).map(t => `- ${told(t)}`),
    '',
  ]);
}
/** A line of a tale is a year and a sentence, however it is kept. */
const told = (t: unknown): string => {
  const [y, s] = Array.isArray(t) ? t : [(t as { y: number }).y, (t as { s: string }).s];
  return `Year ${y}: ${s}`;
};
