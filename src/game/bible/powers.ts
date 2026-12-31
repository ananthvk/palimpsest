// Realms and towns as they stand today.
import { nameMeans } from '../../sim/words/phrases';
import { PAGE } from '../../words/pages';
import { P } from '../../sim/core';
import { styled } from '../../sim/forms';
import type { World } from '../../sim/types';
import { civicOf } from '../civic';
import { lore as townLore } from '../citylore';
import { familyPage } from '../family';
import { gazette } from '../gazette';
import { court, friends } from '../intrigue';
import { bookOf, ruleOf, type BookD } from '../lawbook';
import { and, count, point, prose } from './write';

const REALMS = 10;
const TOWNS = 10;
export const standing = (w: World) => [...w.alive].map(i => w.pol[i]).sort((a, b) => b.pop - a.pop);

export function realms(w: World): string[] {
  return standing(w)
    .slice(0, REALMS)
    .flatMap(p => {
      const rule = ruleOf(w, p.id);
      const laws = bookOf(w, p.id);
      const c = court(w, p.id);
      const kin = familyPage(w, p.id);
      const seat = w.cities[w.city[p.cap]];
      const r = p.ruler;
      const web = friends(w, p.id);
      return [
        `### ${p.name}`,
        '',
        prose([
          `${count(p.pop)} people${seat ? `, ruled from ${seat.name}` : ''}, since year ${p.born}`,
          p.how,
          rule ? `Its rule is called ${rule.name.toLowerCase()}. ${rule.mean}` : `It is a ${styled(w, p)}`,
        ]),
        '',
        point(
          'Ruler',
          `${r.name}, ${w.year - r.born} years old, on the throne since ${r.from}${r.vice ? `. Known for ${r.vice}` : ''}${r.virtue ? `${r.vice ? ', and' : '. Known'} for ${r.virtue === 'gratitude' ? 'being glad for others' : r.virtue}` : ''}`,
        ),
        ...(kin?.heirs ? [point('Heirs', kin.heirs)] : []),
        ...(c?.parties ?? []).slice(0, 4).map(f =>
          point(
            f.name[0].toUpperCase() + f.name.slice(1),
            `Led by ${f.head.name}. It wants ${f.wish}${f.sore ? `, and has not forgotten ${f.sore.s}` : ''}${f.plot ? `. In secret: ${f.plot.s}` : ''}`,
          ),
        ),
        ...(c?.feuds ?? []).slice(0, 3).map(q => point('Feud', `${q.a} and ${q.b}, because ${q.why}`)),
        ...(laws ? topLaws(laws) : []),
        ...(web ? foes(w, p.id) : []),
        '',
      ];
    });
}
/** One law from each part of the book, so that a writer sees the whole range. */
const topLaws = (d: BookD) =>
  d.groups
    .slice(0, 5)
    .map(g => g.laws[0])
    .map(l => point(`Law on ${l.name.toLowerCase()}`, `${l.say}${l.punish ? `. ${l.punish}` : ''}`));
/** Whom it likes least and most, by what it remembers. */
function foes(w: World, id: number): string[] {
  const all = [...w.pol[id].relto].filter(([k]) => w.pol[k] && !w.pol[k].died);
  const worst = [...all].sort((a, b) => b[1].gr - a[1].gr).filter(q => q[1].gr > 0.25);
  const best = [...all].sort((a, b) => b[1].op - a[1].op).filter(q => q[1].op > 0.25);
  return [
    ...(worst.length ? [point('Hates', and(worst.slice(0, 3).map(q => P(w.pol[q[0]]))))] : []),
    ...(best.length ? [point('Likes', and(best.slice(0, 3).map(q => P(w.pol[q[0]]))))] : []),
  ];
}

export function towns(w: World): string[] {
  return w.cities
    .filter(c => c && !c.dead)
    .sort((a, b) => b.pop - a.pop)
    .slice(0, TOWNS)
    .flatMap(c => {
      const now = civicOf(w, c.id);
      const p = w.pol[w.own[c.cell]];
      const news = gazette(w, c.id);
      return [
        `### ${c.name}`,
        '',
        prose([
          `${count(c.pop)} people, founded in year ${c.founded}${p && w.own[c.cell] ? `, in ${P(p)}` : ''}`,
          c.gloss && nameMeans(c.gloss),
          c.past.length ? `It used to be called ${and(c.past.slice(-3).map(q => q.name))}` : '',
          now?.crime,
        ]),
        '',
        ...c.wonders.filter(q => !q.gone).slice(0, 3).map(q => point(q.name, `Raised in year ${q.y}`)),
        ...townLore(w, c)
          .slice(0, 3)
          .map(t => point(t.title, `${t.said} In truth: ${t.truth}`)),
        ...(news ? [point(PAGE.inTheNews, news.items.slice(0, 2).map(q => q.head).join('. '))] : []),
        '',
      ];
    });
}
