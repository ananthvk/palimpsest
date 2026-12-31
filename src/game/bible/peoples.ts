// Peoples, their customs and their languages.
import { PAGE } from '../../words/pages';
import { CONCEPTS, personName, placeName, wordFor } from '../../sim/language';
import { hash } from '../../sim/rng';
import { TRAITS, type Culture, type World } from '../../sim/types';
import { marriageOf } from '../family';
import { abroad } from '../flight';
import { feastInWords, feastsHere } from '../feasts';
import { gamesHere, inWords } from '../games';
import { lore } from '../lore';
import { tongueOf } from '../tongue';
import { waysOf } from '../ways';
import { hearsayOf } from '../hearsay';
import { livingPeoples } from '../living';
import { and, count, point, prose } from './write';

const MOST = 10;
export const living = (w: World): Culture[] =>
  w.cultures.filter(c => c && !c.died && c.pop > 0).sort((a, b) => b.pop - a.pop);

const LEAN: Record<(typeof TRAITS)[number], [low: string, high: string]> = {
  Martial: ['slow to fight', 'quick to fight'],
  Pious: ['easy about the gods', 'devout'],
  Open: [PAGE.wary, 'curious about strangers'],
  Ordered: ['fond of their own way', 'fond of rules'],
  Inventive: ['happy with old tools', 'always changing something'],
  Seafaring: ['at home on land', 'at home on the water'],
};
/** The three ways in which a people differs most from the middle. */
const nature = (c: Culture) =>
  TRAITS.map((t, k) => [Math.abs(c.tr[k] - 0.5), LEAN[t][c.tr[k] > 0.5 ? 1 : 0]] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, 3)
    .map(q => q[1]);

export function peoples(w: World): string[] {
  // Of real peoples only the numbers are told. The rest would be made up.
  const real = livingPeoples(w);
  return living(w)
    .slice(0, MOST)
    .flatMap(c => {
      const ways = real ? null : waysOf(w, c.id);
      const wed = marriageOf(w, c.id);
      const from = c.parents.map(i => w.cultures[i]?.name).filter(Boolean);
      const told = real ? [] : lore(w, c.id).sayings;
      const far = abroad(w, c.id);
      return [
        `### The ${c.name}`,
        '',
        prose([
          real ? `${count(c.pop)} people` : `${count(c.pop)} people, ${and(nature(c))}`,
          from.length ? `They come from the ${and(from)}, since year ${c.born}` : 'They are one of the first peoples',
        ]),
        '',
        ...(ways
          ? [
              point('They live', ways.home.why.join('. ')),
              point('They wear', ways.wear.why.join('. ')),
              point('They eat', `${ways.table.dishes.map(d => `${d.name} (${d.what})`).join(', ')}. ${ways.table.why.join('. ')}`),
            ]
          : []),
        ...(wed ? [point('They marry', prose(wed.says))] : []),
        ...feastsHere(w, c.id)
          .sort((a, b) => b.kept - a.kept)
          .slice(0, 3)
          .map(f => point('They celebrate', feastInWords(f))),
        ...gamesHere(w, c.id)
          .slice(0, 2)
          .map(g => point('They play', inWords(g).join('. '))),
        ...(far ? [point('They live far from home too', `${count(far.people / 1000)} people in ${far.towns} other ${far.towns === 1 ? 'town' : 'towns'}. The largest: ${far.most[0].name} in ${far.most[0].town}. ${far.most[0].says.join('. ')}`)] : []),
        ...(hearsayOf(w, c.id) ?? []).slice(0, 3).map(q => point(`They say of ${q.of}`, `“${q.s}.” ${q.grain}`)),
        ...told.slice(0, 4).map(q => `- “${q.s}”: ${q.m.replace(/\.$/, '')}.`),
        '',
      ];
    });
}
export function tongues(w: World): string[] {
  const seen = new Set<number>();
  const out: string[] = [];
  for (const c of living(w).slice(0, MOST)) {
    if (seen.has(c.lang) || w.langs[c.lang].real) continue;
    seen.add(c.lang);
    // Dice of its own, so that writing the book leaves the world alone.
    const dice = { rng: hash(w.cfg.seed, c.lang, 77) };
    const names = (fem: boolean) =>
      [...new Set(Array.from({ length: 12 }, () => personName(dice, w.langs, c.lang, fem)))].slice(0, 9).join(', ');
    const places = [...new Set(Array.from({ length: 9 }, () => {
      const q = placeName(dice, w.langs, c.lang, ['river', 'hill', 'forest', 'fort', 'market', 'valley']);
      return q.gloss ? `${q.name} (${q.gloss})` : q.name;
    }))].slice(0, 7);
    out.push(
      `### ${c.name}`,
      '',
      point('Women', names(true)),
      point('Men', names(false)),
      point('Places', places.join(', ')),
      ...(tongueOf(w, c.id)?.says ?? []).map(s =>
        point(s.when, `*${s.text}* (${s.words.map(x => x[1]).join(' ')}). ${s.means}.`),
      ),
      point('Words', CONCEPTS.map(k => `${k} ${wordFor(w.langs, c.lang, k)}`).join(', ')),
      '',
    );
  }
  return out;
}
