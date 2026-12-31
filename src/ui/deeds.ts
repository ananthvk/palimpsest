// Things worth trying to bring about, or worth waiting to see. Kept in the browser, across every world.
import { NAME } from '../sim/words/names';
import { SAY } from '../words/screen';
import { contest } from './god';
import { nature } from '../game/nature';
import type { Engine } from './engine';
export interface Deed {
  key: string;
  name: string;
  note: string;
  hint: string;
  test: (e: Engine, t: Track) => string | false;
}
/** Small running memory for deeds that need more than one moment. */
export interface Track {
  peak: number;
  calm: number;
  year: number;
  /** The year in which the player began to look. What was so before is nobody's deed. */ began: number;
  graves: number;
  doomed: Map<number, number>;
}
export const fresh = (): Track => ({ peak: 0, calm: 0, year: 0, began: -1, graves: 0, doomed: new Map() });
const live = (e: Engine) => e.f!.pols.filter(p => !p.died);
const said = (e: Engine, r: RegExp) => {
  for (let i = e.evs.length - 1; i >= Math.max(0, e.evs.length - 400); i--) {
    if (r.test(e.evs[i].s)) return e.evs[i].s;
  }
  return '';
};
export const DEEDS: Deed[] = [
  {
    key: 'crown',
    name: 'One crown',
    note: 'A single realm holds half of all land.',
    hint: 'Anoint a hero, then keep the heirs coming.',
    test: e => {
      const land = e.m!.landCells.length;
      const p = live(e).find(p => p.cells > land * 0.5);
      return !!p && p.name;
    },
  },
  {
    key: 'sky',
    name: 'One sky',
    note: 'Three in five people share one faith.',
    hint: 'Great temples in great cities.',
    test: e => {
      const r = e.f!.rels.find(r => !r.folk && r.pop > e.f!.stats.pop * 0.6);
      return !!r && r.name;
    },
  },
  {
    key: 'old',
    name: NAME.olderThanMemory,
    note: 'A realm lives for 1,500 years.',
    hint: 'Calm the unrest, and end the wars it cannot win.',
    test: e => {
      const p = live(e).find(p => e.f!.year - p.born >= 1500);
      return !!p && p.name;
    },
  },
  {
    key: 'babel',
    name: 'Babel',
    note: 'Seventy peoples live at once, each with its own tongue.',
    hint: 'Islands and small realms keep people apart.',
    test: e => e.f!.culs.filter(c => !c.died).length >= 70 && 'a world of seventy tongues',
  },
  {
    key: 'peace',
    name: 'The quiet decade',
    note: 'Ten years without a single war, with fifteen realms or more.',
    hint: 'Impose peace, again and again.',
    test: (e, t) => t.calm >= 10 && e.f!.stats.states >= 15 && 'the whole world',
  },
  {
    key: 'phoenix',
    name: 'The long memory',
    note: 'A realm rises again after 600 years in the ground.',
    hint: 'Raise the banner where an old people remembers.',
    test: e => {
      const p = live(e).find(p => {
        const q = p.parent ? e.pols.get(p.parent) : null;
        return !!q?.died && p.born - q.died >= 600 && e.f!.year - p.born < 60;
      });
      return !!p && p.name;
    },
  },
  {
    key: 'wonders',
    name: 'City of marvels',
    note: 'Four great works stand in one city, one of them 500 years old.',
    hint: 'Golden ages build. So can you.',
    test: e => {
      const c = e.f!.cities.find(
        c =>
          !c.dead &&
          c.wonders.filter(q => !q.gone).length >= 4 &&
          c.wonders.some(q => !q.gone && e.f!.year - q.y > 500),
      );
      return !!c && c.name;
    },
  },
  {
    key: 'city',
    name: 'Two million doors',
    note: 'One city holds two million people.',
    hint: 'Bless its fields and guard it from plague.',
    test: e => {
      const c = e.f!.cities.find(c => !c.dead && c.pop >= 2000);
      return !!c && c.name;
    },
  },
  {
    key: 'heresy',
    name: 'A thousand small doubts',
    note: 'Nine living faiths grow from the same root.',
    hint: 'Prophets, and borders for them to quarrel across.',
    test: e => {
      const n = new Map<number, number>();
      for (const r of e.rels.values()) {
        if (!r.died && !r.folk) for (const p of r.parents) n.set(p, (n.get(p) ?? 0) + 1);
      }
      const x = [...n].find(([, k]) => k >= 9);
      return !!x && (e.rels.get(x[0])?.name ?? 'one faith');
    },
  },
  {
    key: 'dark',
    name: 'The dark century',
    note: 'Half of all people are gone.',
    hint: 'Plague, then hunger, then worse.',
    test: (e, t) => t.peak > 40000 && e.f!.stats.pop < t.peak * 0.5 && 'everyone who is left',
  },
  {
    key: 'stars',
    name: 'Off the page',
    note: 'Someone reaches space before year 1200.',
    hint: 'Many cities, many readers, few fires.',
    test: e => {
      const s = said(e, /space flight/);
      return !!s && e.f!.year < 1200 && 'the first to leave';
    },
  },
  {
    key: 'fire',
    name: 'A single weapon',
    note: 'A city is destroyed in one stroke of human making.',
    hint: 'You do not need to help.',
    test: e => {
      const s = said(e, /with a single weapon/);
      return !!s && 'a silence where a city was';
    },
  },
  {
    key: 'graves',
    name: 'Keeper of graves',
    note: 'Follow five realms, peoples or faiths to their end.',
    hint: 'Open one, press Follow, and wait.',
    test: (_, t) => t.graves >= 5 && 'five epitaphs',
  },
  {
    key: 'tongue',
    name: 'Mother tongue',
    note: 'A people from before year 100 still lives in year 2500.',
    hint: 'Give them room, and keep them off the roads.',
    test: e => {
      const c = e.f!.year >= 2500 && e.f!.culs.find(c => !c.died && c.born < 100);
      return !!c && `the ${c.name}`;
    },
  },
  {
    key: 'god',
    name: 'The only name',
    note: 'Win a game of Pantheon.',
    hint: 'Turn hearts where your colour is already striped.',
    test: e => contest(e.f)?.phase === 'won' && (contest(e.f)!.gods[0]?.name ?? 'you'),
  },
  {
    key: 'after',
    name: SAY.afterTheEnd,
    note: 'A world forgets steam in the Last War, and finds it again.',
    hint: 'Let the great powers quarrel after the atom. Then wait.',
    test: e => !!said(e, /find steam power again/) && 'someone with an old book',
  },
  {
    key: 'ark',
    name: 'Letters home',
    note: 'Hear a voice from another star.',
    hint: 'Space flight, a steady crown and a full treasury.',
    test: e => !!said(e, /A faint voice reaches us/) && 'whoever left',
  },
  {
    key: 'foiled',
    name: 'Not today',
    note: 'Spoil three plots in one game of Pantheon.',
    hint: 'Red cards are plots. Your priests see them coming.',
    test: e => (contest(e.f)?.foiled ?? 0) >= 3 && (contest(e.f)!.gods[0]?.name ?? 'you'),
  },
  {
    key: 'heard',
    name: 'Someone is listening',
    note: 'Answer fifteen prayers in one game of Pantheon.',
    hint: 'Keep a little power in hand. Trouble does not wait.',
    test: e => (contest(e.f)?.answered ?? 0) >= 15 && (contest(e.f)!.gods[0]?.name ?? 'you'),
  },
  {
    key: 'word',
    name: 'A god of their word',
    note: 'Keep a pact with a rival god until it runs out.',
    hint: 'Agree, then leave their people alone.',
    test: e => !!said(e, /They part politely/) && (contest(e.f)?.gods[0]?.name ?? 'you'),
  },
  {
    key: 'defy',
    name: 'Written, then crossed out',
    note: 'Save a realm that was gone in every future you saw.',
    hint: 'Read the stars of small, cornered realms. Then disagree.',
    test: (e, t) => {
      for (const [id, y] of t.doomed) {
        const p = e.pols.get(id);
        if (!p || p.died || y > e.f!.year) t.doomed.delete(id);
        else if (e.f!.year >= y + 50) return p.name;
      }
      return false;
    },
  },
  {
    key: 'woke',
    name: 'What if',
    note: 'Wake a people that stood still for 200 years.',
    hint: 'Look for the moon signs on the Cultures map, then inspire a genius there.',
    test: e => {
      const s = said(e, /(?:After|in) ([2-9]\d\d|\d{4}) (?:still )?years(?:, the whole people|$)/);
      return !!s && 'someone with a new question';
    },
  },
  {
    key: 'doors',
    name: 'Another sky',
    note: 'An ark lands, and its people name a new world.',
    hint: 'Star drives shorten the wait.',
    test: e => !!said(e, /has landed\. After/) && 'the people of the ark',
  },
  {
    key: 'slayer',
    name: 'Up the mountain alone',
    note: 'A ruler kills a monster that raided for a century.',
    hint: 'Worlds with magic have them. Anoint the ruler next door.',
    test: e => {
      const all = e.f!.lairs ?? [];
      // One beast may also be killed by another, and that is nobody's deed.
      const q = all.find(
        q => q.by && q.raids && q.gone - q.since >= 100 && !all.some(other => other.name === q.by),
      );
      return !!q && q.by;
    },
  },
  {
    key: 'readers',
    name: 'The roof of a library',
    note: 'A people digs up what an older one knew, and can still read it.',
    hint: 'Open a ruin where the letters are related.',
    test: e =>
      !!said(e, /The letters can still be read|enough old letters to read them/) &&
      'a shepherd with a sore back',
  },
  {
    key: 'goneback',
    name: 'The god under the floor',
    note: 'A dead faith is found in a ruin, and lives again.',
    hint: 'Look for ruins older than the last temple.',
    test: e =>
      !!said(e, /By winter some of them mean it|has believers again/) && 'someone who read the wall aloud',
  },
  {
    key: 'pages',
    name: 'Every living thing',
    note: 'Write nine in ten pages of the encyclopedia in one game.',
    hint: 'Pantheon or The Oracle. Spread across every kind of country.',
    test: e => {
      if (e.pages.all || !e.m) return false;
      const [a, b] = e.pages.count(nature(e.m));
      return b > 0 && a >= b * 0.9 && 'whoever held the pen';
    },
  },
  {
    key: 'seer',
    name: 'It was foretold',
    note: 'Finish all eight chapters of The Oracle.',
    hint: 'Speak only what you can afford to make true.',
    test: e => e.f!.game?.phase === 'won' && 'the eighth chapter',
  },
];
export interface Done {
  key: string;
  year: number;
  who: string;
  seed: number;
}
const KEY = 'elsewhen-deeds';
export const done = (): Done[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Done[];
  } catch {
    return [];
  }
};
/** Looks at the newest frame and returns any deed that has just come true. */
export function watch(e: Engine, t: Track): { d: Deed; who: string }[] {
  const f = e.f!;
  if (f.year < 50 || !e.m || f.cheats) return [];
  if (t.began < 0) t.began = f.year;
  if (f.stats.wars > 0) t.calm = 0;
  else t.calm += Math.max(0, Math.min(5, f.year - t.year));
  t.year = f.year;
  t.peak = Math.max(t.peak * 0.9985, f.stats.pop);
  if (f.year < t.began + 20) return [];
  const have = done();
  const out: { d: Deed; who: string }[] = [];
  for (const d of DEEDS) {
    if (have.some(h => h.key === d.key)) continue;
    const who = d.test(e, t);
    if (who) {
      have.push({ key: d.key, year: f.year, who, seed: e.save?.cfg.seed ?? 0 });
      out.push({ d, who });
    }
  }
  if (out.length) {
    try {
      localStorage.setItem(KEY, JSON.stringify(have));
    } catch {
      /* private window */
    }
  }
  return out;
}
