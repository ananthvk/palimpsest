// How a people marries, who pays for it, where the two then live, what a child born outside of it is worth, and who gets
// the farm, or the crown. Each people settles these five questions from the land it lives on and from what has happened to
// it, and may settle them again when the answer has gone badly enough. One entry in a table is one more way to do it.
import { F, C, ev, know } from '../core';
import { clamp } from '../dmath';
import { chance, hash01 } from '../rng';
import { TK } from '../tech';
import { num } from '../rules';
import type { Culture, World } from '../types';

/** What bears on such things, 0 to 1. */
export interface Ground {
  herds: number;
  /** Little land that can be farmed, and none to spare. */ narrow: number;
  crowd: number;
  sea: number;
  war: number;
  trade: number;
  martial: number;
  pious: number;
  open: number;
  ordered: number;
  clever: number;
  /** Names and land pass through the father, the mother, or both. */ father: number;
  mother: number;
  letters: number;
  modern: number;
  /** What their faith teaches: one promise, or a full house. */ one: number;
  many: number;
  /** How often sharing out a crown, or fighting for one, has cost them. */ torn: number;
  /** How often a child or a fool has come to the throne by being first in line. */ misled: number;
}
interface Way {
  name: string;
  says: string;
  from: (g: Ground) => number;
}
export interface Form extends Way {
  /** How many somebody rich may be married to at the same time. */ most: number;
  /** Partners who live in the house and are not married. */ beside?: number;
  /** What a year does to the chance that a marriage ends while both live. */ ends?: number;
}
export const FORMS: Record<string, Form> = {
  pair: {
    name: 'one and one',
    says: 'Two people marry, and that is all of them',
    most: 1,
    from: g => 0.45 + 0.35 * g.crowd + 0.2 * g.letters + 1.1 * g.one + 0.3 * g.modern,
  },
  wives: {
    name: 'several wives',
    says: 'A man may marry again without ending the first marriage, if he can feed everybody in it. Few can',
    most: 4,
    from: g =>
      g.father * (0.15 + 0.6 * g.herds + 0.5 * g.war + 0.3 * g.martial + 0.8 * g.many) * (1 - 0.7 * g.modern),
  },
  husbands: {
    name: 'several husbands',
    says: 'Brothers marry one wife together, so that the farm never has to be divided',
    most: 3,
    from: g =>
      (0.9 * g.narrow * g.narrow + 0.35 * g.mother + 0.3 * g.many) * (1 - 0.7 * g.modern) * (1 - 0.5 * g.war),
  },
  beside: {
    name: 'one marriage and a second house',
    says: 'One marriage counts. Whoever is rich keeps others beside it, who have a roof, a rank and no vote',
    most: 1,
    beside: 3,
    from: g =>
      (0.6 * g.ordered * g.crowd + 0.4 * g.trade * g.ordered + 0.2 * g.martial) *
      (1 - 0.5 * g.one) *
      (1 - 0.8 * g.modern),
  },
  visits: {
    name: 'visits',
    says: 'Nobody moves in with anybody. A man comes in the evening, leaves before breakfast, and raises his sister’s children',
    most: 2,
    ends: 0.12,
    from: g => g.mother * (0.45 + 0.3 * g.sea + 0.3 * g.trade + 0.2 * g.open),
  },
  terms: {
    name: 'marriage for a term',
    says: 'A marriage is agreed for some years, in front of witnesses, and can be renewed. Most are',
    most: 1,
    ends: 0.1,
    from: g => 0.1 + 0.45 * g.trade * g.open + 0.3 * g.sea * g.open + 0.25 * g.modern * g.open,
  },
  circle: {
    name: 'a house of many',
    says: 'Several men and several women marry each other at once, and nobody outside is quite sure who is whose',
    most: 4,
    from: g => 0.05 + 0.4 * g.open * (1 - g.martial) * (1 - g.ordered) + 0.25 * g.many * g.open,
  },
};
export const PAYS: Record<string, Way> = {
  bride: {
    name: 'a price for the bride',
    says: 'His family pays hers, in animals if there are animals',
    from: g => 0.3 + 0.6 * g.herds + 0.2 * g.war,
  },
  groom: {
    name: 'a price for the groom',
    says: 'Her family pays his, and starts saving when she is born',
    from: g => 0.15 + 0.4 * g.crowd * g.ordered + 0.3 * g.father * g.crowd,
  },
  work: {
    name: 'work instead of money',
    says: 'He works for her parents for some years first. They find out what he is like',
    from: g => 0.35 * (1 - g.crowd) + 0.3 * g.mother,
  },
  feast: {
    name: 'a feast',
    says: 'Nobody pays anybody. Everybody eats',
    from: g => 0.2 + 0.4 * g.open + 0.3 * g.modern,
  },
};
export const HOMES: Record<string, Way> = {
  his: {
    name: 'with his parents',
    says: 'They live with his parents',
    from: g => 0.2 + 0.7 * g.father * (0.5 + g.herds),
  },
  hers: { name: 'with her parents', says: 'They live with her parents', from: g => 0.1 + 0.9 * g.mother },
  own: {
    name: 'under a roof of their own',
    says: 'They build a house of their own, and until it is finished there is no wedding',
    from: g => 0.2 + 0.4 * g.trade + 0.4 * g.modern + 0.2 * g.open,
  },
};
/** What a child is worth whose parents were not married to each other. From nothing to everything. */
export interface Outside extends Way {
  share: number;
}
export const OUTSIDE: Record<string, Outside> = {
  nothing: {
    name: 'nothing',
    says: 'A child born outside a marriage has no father on paper and no share in anything',
    share: 0,
    from: g => 0.2 + 0.5 * g.pious * g.ordered + 0.6 * g.one,
  },
  sword: {
    name: 'a horse and a sword',
    says: 'A child born outside a marriage is fed, taught to fight and sent away with a blessing. They make good captains and bad cousins',
    share: 0.25,
    from: g => 0.15 + 0.6 * g.martial + 0.3 * g.war,
  },
  half: {
    name: 'half a share',
    says: 'A child born outside a marriage has half a share, and everybody at table knows which half',
    share: 0.5,
    from: g => 0.2 + 0.4 * g.ordered + 0.3 * g.trade,
  },
  whole: {
    name: 'the same as any other',
    says: 'A child is a child. The word for one born outside a marriage does not exist, and strangers who ask are stared at',
    share: 1,
    from: g => 0.05 + 0.7 * g.open * (1 - g.one) + 0.4 * g.mother + 0.5 * g.modern,
  },
};
export type HeirKey = 'eldest' | 'youngest' | 'named' | 'shared' | 'sister' | 'best' | 'both';
export const HEIRS: Record<HeirKey, Way> = {
  eldest: {
    name: 'the eldest',
    says: 'Everything goes to the eldest. The others get advice',
    from: g => 0.3 + 0.35 * g.ordered + 0.25 * g.letters + 0.5 * g.torn,
  },
  youngest: {
    name: 'the youngest',
    says: 'The elder ones are sent out with a herd each, one after another. The youngest keeps the hearth and whatever is left',
    from: g => 0.65 * g.herds * (1 - 0.6 * g.crowd),
  },
  named: {
    name: 'whoever was named',
    says: 'The old one says who it will be, usually late, and to somebody who was not writing it down',
    from: g => 0.2 + 0.35 * g.clever + 0.3 * g.open + 0.4 * g.misled,
  },
  shared: {
    name: 'all of them, in shares',
    says: 'Every child gets a share. It is fair, and after three generations nobody has anything',
    from: g => 0.25 + 0.45 * g.herds * g.martial + 0.35 * (1 - g.ordered) - 0.8 * g.torn,
  },
  sister: {
    name: 'a sister’s child',
    says: 'A man’s heir is his sister’s child, because about that one there is no doubt',
    from: g => 0.95 * g.mother,
  },
  best: {
    name: 'the strongest',
    says: 'It goes to the one who is still standing. Funerals are short, and watched closely by the neighbours',
    from: g => 0.1 + 0.55 * g.martial * g.war + 0.35 * g.misled - 0.4 * g.torn,
  },
  both: {
    name: 'son or daughter alike',
    says: 'The eldest inherits, and nobody asks whether it is a son or a daughter',
    from: g => 0.05 + 0.35 * g.open + 0.7 * g.modern + 0.3 * (1 - g.father) * (1 - g.mother),
  },
};
export interface Custom {
  form: string;
  pays: string;
  home: string;
  outside: string;
  heirs: HeirKey;
  y: number;
  /** What it used to be, newest last. */ was?: { y: number; what: string }[];
  torn?: number;
  misled?: number;
}
const TABLES = { form: FORMS, pays: PAYS, home: HOMES, outside: OUTSIDE, heirs: HEIRS } as const;
type Question = keyof typeof TABLES;
/** A people that has settled a question does not open it again for a small reason. */
const HABIT = 0.28;

function groundOf(w: World, c: Culture): Ground {
  const m = w.m;
  const i = m.land[c.home] ? c.home : m.landCells[0];
  const r = w.religions[w.rel[i]];
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const teach = r && !r.folk ? (r.teach ?? []) : [];
  const t = c.tr;
  return {
    herds: clamp(m.graze[i] * 1.3) * (know(w, i, TK.herding) ? 1 : 0.2),
    narrow: clamp((m.rough[i] - 1.1) * 0.9) * clamp(1.2 - m.fert[i] * 2),
    crowd: clamp(w.pop[i] / 22),
    sea: m.coast[i] ? 1 : 0,
    war: p?.wars ? 1 : 0.25,
    trade: clamp(w.traffic[i] / 2),
    martial: t[0],
    pious: t[1],
    open: t[2],
    ordered: t[3],
    clever: t[4],
    father: c.descent === 0 ? 1 : c.descent === 2 ? 0.4 : 0,
    mother: c.descent === 1 ? 1 : c.descent === 2 ? 0.25 : 0,
    letters: know(w, i, TK.writing) ? 1 : 0,
    modern: know(w, i, TK.enlighten) ? (know(w, i, TK.electric) ? 1 : 0.5) : 0,
    one: teach.includes('one') ? r.zeal : 0,
    many: teach.includes('many') ? r.zeal : 0,
    torn: clamp(c.wed?.torn ?? 0),
    misled: clamp(c.wed?.misled ?? 0),
  };
}
/** Every people leans its own way in things that the land leaves open. */
const taste = (w: World, c: Culture, key: string) =>
  0.45 * hash01(w.cfg.seed, c.id * 131 + key.length, key.charCodeAt(0) * 7 + key.charCodeAt(2));
function best(w: World, c: Culture, g: Ground, q: Question, now?: string): string {
  let top = '';
  let most = -1;
  for (const [k, way] of Object.entries(TABLES[q] as Record<string, Way>)) {
    const v = way.from(g) + taste(w, c, k) + (k === now ? HABIT : 0);
    if (v > most) {
      most = v;
      top = k;
    }
  }
  return top;
}
/** How a people marries and inherits. Settled the first time somebody asks. */
export function customOf(w: World, cul: number): Custom {
  const c = w.cultures[cul];
  if (c.wed) return c.wed;
  const g = groundOf(w, c);
  const ask = (q: Question) => best(w, c, g, q);
  return (c.wed = {
    form: ask('form'),
    pays: ask('pays'),
    home: ask('home'),
    outside: ask('outside'),
    heirs: ask('heirs') as HeirKey,
    y: w.year,
  });
}
const TOLD: Record<Question, (now: string) => string> = {
  form: s => `The way to marry among them is ${s} now`,
  pays: s => `Whoever marries among them settles it with ${s} from now on`,
  home: s => `The newly married live ${s} from now on`,
  outside: s => `A child born outside a marriage gets ${s} from now on`,
  heirs: s => `What somebody leaves goes to ${s} from now on`,
};
/** Now and then a people asks one of the questions again. */
export function rethink(w: World, c: Culture) {
  const now = customOf(w, c.id);
  now.torn = (now.torn ?? 0) * 0.75;
  now.misled = (now.misled ?? 0) * 0.75;
  if (!chance(w, 0.35 * num(w, 'family.change'))) return;
  const g = groundOf(w, c);
  for (const q of ['heirs', 'form', 'outside', 'home', 'pays'] as Question[]) {
    const to = best(w, c, g, q, now[q]);
    if (to === now[q]) continue;
    const old = (TABLES[q] as Record<string, Way>)[now[q]];
    const next = (TABLES[q] as Record<string, Way>)[to];
    (now.was ??= []).push({ y: w.year, what: `${old.name}, until ${w.year}` });
    if (now.was.length > 8) now.was.shift();
    (now as unknown as Record<string, string>)[q] = to;
    now.y = w.year;
    const r = w.religions[w.rel[c.home]];
    const why =
      q === 'heirs' && g.torn > 0.4
        ? `The ${C(c)} have buried enough brothers`
        : q === 'heirs' && g.misled > 0.4
          ? `The ${C(c)} have been ruled by enough children`
          : q === 'form' && (g.one > 0.3 || g.many > 0.3)
            ? `${F(r)} has opinions about weddings, and the ${C(c)} have stopped arguing`
            : `The ${C(c)} have done it otherwise for so long that nobody knows why`;
    if (c.pop > w.stats.pop * 0.01) {
      ev(w, 'culture', c.pop > w.stats.pop * 0.08 ? 1 : 0, `${why}. ${TOLD[q](next.name)}`, c.home);
    }
    return;
  }
}
