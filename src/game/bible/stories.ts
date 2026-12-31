// Creatures, famous things, stories, and what may happen next.
import { nameMeans } from '../../sim/words/phrases';
import { P, V } from '../../sim/core';
import type { World } from '../../sim/types';
import { believed } from '../believed';
import { dramas } from '../dramas';
import { underworld } from '../outlaws';
import { relicBook, relicPage } from '../relics';
import { beastPage, STANCE } from '../bestiary';
import { standing } from './powers';
import { and, point, prose } from './write';

export function beasts(w: World): string[] {
  return (w.lairs ?? [])
    .map((q, n) => ({ q, page: beastPage(w, n + 1) }))
    .filter(b => b.q.name && !b.q.gone && b.page)
    .slice(0, 10)
    .map(({ q, page }) => {
      const kind = w.m.nat?.beasts[q.beast]?.name.toLowerCase();
      const last = page!.foes[page!.foes.length - 1];
      return point(
        q.name,
        prose([
          `${kind ? `A ${kind} that ` : ''}${STANCE[q.stance]}`,
          last && `In year ${last.y} ${last.who} ${last.end}`,
        ]),
      );
    });
}
export function treasures(w: World): string[] {
  return (relicBook(w)?.all ?? []).slice(0, 10).flatMap(q => {
    const r = relicPage(w, q.id);
    return r ? [point(r.name, prose([r.what, r.gloss && nameMeans(r.gloss), r.made && `Made in ${r.made}`, r.where]))] : [];
  });
}
export function stories(w: World): string[] {
  return dramas(w)
    .slice(0, 8)
    .flatMap(d => [
      `### ${d.title}`,
      '',
      prose([`${d.kind}, year ${d.from} to ${d.to}`, d.line]),
      '',
      ...d.cast.slice(0, 6).map(c => `- **${c.who}**, ${c.what}`),
      '',
      ...d.acts.map((a, n) => `${n + 1}. **${a.name}.** ${a.text}`),
      '',
      prose([d.asks]),
      `Tell it through the eyes of ${and(d.eyes)}.`.replace('..', '.'),
      '',
    ]);
}
const OLD = [
  (who: string, n: number) => `${who} is ${n}, and everybody is doing the sum`,
  (who: string, n: number) => `${who} is ${n} and naps during audiences. The heirs do not nap`,
  (who: string, n: number) => `${who} is ${n}. The physicians have started to agree with each other, which is a bad sign`,
  (who: string, n: number) => `At ${n}, ${who} has begun giving things away, and people are watching what goes to whom`,
];
/** Strains that are in the world now: plots, feuds, empty stomachs, lies about old wars. */
export function plots(w: World): string[] {
  const out: string[] = [];
  for (const p of standing(w).slice(0, 25)) {
    const near = [...p.relto].filter(([k, r]) => w.pol[k] && !w.pol[k].died && r.gr > 0.6).map(q => w.pol[q[0]]);
    if (p.unrest > 0.3) out.push(point(p.name, `Close to a revolt under ${p.ruler.name}`));
    else if (w.year - p.ruler.born > 68) out.push(point(p.name, OLD[p.id % OLD.length](p.ruler.name, w.year - p.ruler.born)));
    else if (p.gold < -p.income * 2) out.push(point(p.name, 'The treasury is empty, and the soldiers have noticed'));
    if (near.length && !p.wars) out.push(point(p.name, `An old hatred for ${and(near.slice(0, 2).map(P))} waits for an excuse`));
  }
  for (const c of w.cities.filter(q => q && !q.dead && (q.civic?.food ?? 1) < 0.8).slice(0, 4)) {
    out.push(point(c.name, `${V(c)} does not have enough bread, and the harvest is some way off`));
  }
  for (const g of underworld(w).now.slice(0, 4)) out.push(point(g.name, `${g.what}. ${g.lives}`));
  for (const p of standing(w).slice(0, 6)) {
    const lie = believed(w, p.id).find(b => b.tellings.some(t => t.far > 0.6));
    const told = lie?.tellings.find(t => t.far > 0.6);
    if (lie && told) out.push(point(`What people in ${p.name} believe about the ${lie.name}`, `“${told.s}” It is not true. ${lie.real}`));
  }
  return [...new Set(out)].slice(0, 28);
}
