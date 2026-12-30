// People who are already in the history: rulers, masters and whoever else the world keeps by name. When one of them is
// followed, the history says what happens to them and when they die, and the life only tells it from nearby.
// To make another kind of person followable, add an entry to TIES.
import { P, V } from '../core';
import { clamp } from '../dmath';
import { masterOf } from '../learning';
import { CRAFTS } from '../learning/crafts';
import { styleOf } from '../realm';
import type { Ruler, World } from '../types';
import type { Life, Person } from './kinds';
import { joy, tell, type Scene } from './scene';

/** What has to be known to begin the life of somebody who already lives. */
export interface Sitter {
  name: string;
  fem: boolean;
  born: number;
  cell: number;
  cul: number;
  calling: string;
  title: string;
  /** Bold, warm, curious, steady, sly. */ nature?: number[];
  fame: number;
  money: number;
  skill: number;
}
interface Tie {
  find: (w: World, of: number) => Sitter | null;
  /** The people around them whom the history knows. */ circle?: (x: Scene, of: number) => void;
  /** Reads the year. Says how they died, if they did. */ year: (x: Scene, of: number) => string;
}
export type TieKind = keyof typeof TIES;

const lately = (x: Scene, key: string, now: number) => {
  const was = x.l.last[key] ?? now;
  x.l.last[key] = now;
  return now - was;
};
/** Rulers who lose the chair and keep their head. Everything else a reign can end with is a death. */
const ALIVE = /^(left office|lost the throne|overthrown|removed|deposed|driven out|put aside|was thanked)/;
function reigning(x: Scene, r: Ruler) {
  const { w, l } = x;
  const p = x.realm!;
  const deeds = lately(x, 'see.deeds', r.deeds.length);
  if (deeds > 0) {
    tell(
      x,
      2,
      `{n} ${r.deeds[r.deeds.length - 1]}. It will be the first thing anybody says about {him}`,
      undefined,
      true,
    );
  }
  if (lately(x, 'see.wars', p.wars) > 0 && x.foe) {
    tell(
      x,
      0,
      [
        '{n} is at war with {foe}. The map on the table has small wooden soldiers on it, and {he} moves them with one finger',
        'War with {foe}. {n} signs the order twice, because the first pen breaks. Nobody says what everybody thinks about that',
        'The generals agree that {foe} will be beaten by autumn. {n} asks which autumn',
      ],
      undefined,
      true,
    );
  }
  if (lately(x, 'see.won', r.won) > 0) {
    tell(
      x,
      2,
      [
        'A war is won. {n} hears it from a boy who has ridden all night, and gives him {his} own chair',
        'There are bells for a won war. {n} asks for the list of names, and reads all of it',
      ],
      undefined,
      true,
    );
    joy(x, 0.2);
  }
  if (lately(x, 'see.lost', r.lost) > 0) {
    tell(
      x,
      3,
      [
        'A war is lost. For a week nobody at the table looks at {n}',
        '{n} has lost a war. {He} has the wooden soldiers taken out of the room',
      ],
      undefined,
      true,
    );
    joy(x, -0.25);
  }
  const land = lately(x, 'see.land', p.cells);
  if (land < -Math.max(3, p.cells * 0.08)) {
    tell(
      x,
      3,
      '{r} is smaller than last year. The maps have to be drawn again, and nobody wants to be the one who brings {n} the new ones',
      undefined,
      true,
    );
    joy(x, -0.15);
  }
  if (lately(x, 'see.kids', r.kids) > 0) {
    tell(
      x,
      1,
      [
        'There is a child in the palace. The guns are fired, and it wakes up',
        'An heir is born to {n}, or a spare one. The court counts on its fingers',
      ],
      undefined,
      true,
    );
  }
  if (lately(x, 'see.mad', r.mad ? 1 : 0) > 0) {
    tell(
      x,
      3,
      '{n} has begun to talk to somebody at dinner whom nobody else can see. The somebody is winning the arguments',
      undefined,
      true,
    );
  }
  const restless = (p.regions ?? []).filter(q => q.pull > 0.8)[0];
  if (restless && w.year - (l.last['see.region'] ?? -99) > 12) {
    l.last['see.region'] = w.year;
    tell(
      x,
      1,
      `A letter comes from ${V(w.cities[restless.city])}. It is polite, and at the end it asks what {n} would do if they left`,
    );
  }
  if (p.gold < 0 && w.year - (l.last['see.gold'] ?? -99) > 8) {
    l.last['see.gold'] = w.year;
    tell(x, 0, [
      'The treasurer of {r} opens the chest to show {n} the bottom of it',
      'The guards have not been paid since spring. {n} notices how quiet they are',
    ]);
  }
}
export const TIES = {
  ruler: {
    find: (w: World, of: number) => {
      const p = w.pol[of];
      const r = p && !p.died ? p.ruler : null;
      if (!r || r.beast !== undefined || r.mind !== undefined) return null;
      return {
        name: r.name,
        fem: r.fem,
        born: r.born,
        cell: p.cap,
        cul: r.cul,
        calling: 'ruler',
        title: `${styleOf(p).toLowerCase()} of ${p.stem}`,
        nature: [r.mart, 1 - r.amb * 0.7, r.stew, r.stew, r.amb],
        fame: 0.9,
        money: 0.95,
        skill: r.stew,
      };
    },
    year: (x: Scene, of: number) => {
      const { w, l } = x;
      const p = w.pol[of];
      if (!p.died && p.ruler.name === l.name) {
        l.cell = p.cap;
        reigning(x, p.ruler);
        return '';
      }
      const reign = [...p.reigns].reverse().find(q => q.name === l.name);
      const how = reign?.how ?? 'a cause nobody wrote down';
      if (!ALIVE.test(how)) {
        if (!p.died) l.last.heir = p.id;
        return how;
      }
      delete l.tie;
      l.calling = 'pretender';
      l.title = '';
      l.since = w.year;
      l.money *= 0.4;
      tell(
        x,
        3,
        `{n} ${how.startsWith('was') ? how : how === 'left office' ? 'leaves office' : `is no longer ruler of ${P(p)}: ${how}`}. {He} has not carried {his} own bags since {he} was small`,
        undefined,
        true,
      );
      joy(x, how === 'left office' ? 0.1 : -0.3);
      return '';
    },
  },
  master: {
    find: (w: World, of: number) => {
      const m = masterOf(w, of);
      if (!m || m.died) return null;
      return {
        name: m.name,
        fem: m.fem,
        born: m.born,
        cell: w.cities[m.city].cell,
        cul: m.cul,
        calling: 'master',
        title: `master of ${CRAFTS[m.craft].name}`,
        fame: Math.min(1, 0.35 + 0.4 * m.skill),
        money: 0.6,
        skill: Math.min(1, m.skill),
      };
    },
    circle: (x: Scene, of: number) => {
      const m = masterOf(x.w, of)!;
      const t = m.of ? masterOf(x.w, m.of) : undefined;
      if (t) known(x, t.id, 'teacher', `taught them ${CRAFTS[m.craft].name}`);
    },
    year: (x: Scene, of: number) => {
      const { w, l } = x;
      const m = masterOf(w, of);
      if (!m) return 'a cause nobody wrote down';
      l.cell = w.cities[m.city].cell;
      for (const q of w.learning!.masters) {
        if (q.of !== of || q.died || l.people.some(p => p.name === q.name)) continue;
        known(x, q.id, 'pupil', `learned ${CRAFTS[m.craft].name} from them, and is a master too`);
        tell(
          x,
          2,
          `{a} no longer asks {n} anything. From today people call {ahim} a master as well`,
          l.people[l.people.length - 1],
          true,
        );
      }
      const secrets = lately(x, 'see.secrets', m.secrets.length);
      if (secrets > 0) {
        tell(
          x,
          1,
          `{n} has found out ${m.secrets[m.secrets.length - 1]}. {He} looks round to see if anybody was watching`,
          undefined,
          true,
        );
        l.works++;
      }
      return m.died ? (m.how ?? 'old age') : '';
    },
  },
  boss: {
    find: (w: World, of: number) => {
      const g = w.gangs?.[of - 1];
      if (!g || g.died) return null;
      return {
        name: g.boss.name,
        fem: g.boss.fem,
        born: g.boss.born,
        cell: g.cell,
        cul: g.cul,
        calling: 'boss',
        title: `head of ${g.name}`,
        nature: [g.boss.mart, 0.3, g.boss.wile, 0.5, g.boss.wile],
        fame: 0.4,
        money: clamp(0.4 + g.gold / 20),
        skill: g.boss.wile,
      };
    },
    year: (x: Scene, of: number) => {
      const { w, l } = x;
      const g = w.gangs![of - 1];
      if (g.died || g.boss.name !== l.name) {
        const last = g.past.find(q => q.name === l.name);
        const p = w.alive.map(id => w.pol[id]).find(q => q.ruler.name === l.name && q.ruler.born === l.born);
        if (p) {
          l.tie = ['ruler', p.id];
          l.calling = 'ruler';
          l.title = `${styleOf(p).toLowerCase()} of ${p.stem}`;
          return '';
        }
        return last?.how ?? 'something that nobody will talk about';
      }
      l.cell = g.cell;
      l.money = clamp(0.3 + g.gold / 25);
      const news = lately(x, 'see.log', g.log.length);
      if (news > 0) {
        tell(x, 2, `${g.log[g.log.length - 1][1]}. {n} hears of it before the watch does`, undefined, true);
      }
      if (g.heat > 0.6 && w.year - (l.last['see.heat'] ?? -9) > 6) {
        l.last['see.heat'] = w.year;
        tell(x, 3, [
          '{n} sleeps in a different house every night, and has begun to forget which one has the good bed',
          'There is a drawing of {n} on the gate of {t}. {He} thinks it is unfair about the nose',
        ]);
      }
      return '';
    },
  },
  /** A child of a ruling house: the number of the realm times a hundred, and the number within the family. */
  kin: {
    find: (w: World, of: number) => {
      const p = w.pol[Math.floor(of / 100)];
      const k = inHouse(w, of);
      if (!p || p.died || !k || k.died) return null;
      return {
        name: k.name,
        fem: k.fem,
        born: k.born,
        cell: p.cap,
        cul: p.ruler.cul,
        calling: 'heir',
        title: `of the ruling house of ${p.stem}`,
        nature: [k.amb, 1 - k.amb * 0.6, k.wit, k.wit, k.amb],
        fame: 0.5,
        money: 0.85,
        skill: 0.2,
      };
    },
    year: (x: Scene, of: number) => {
      const { w, l } = x;
      const pol = Math.floor(of / 100);
      const p = w.pol[pol];
      // The crown came to them, here or in the half that broke away.
      const now = w.alive
        .map(id => w.pol[id])
        .find(q => q.ruler.born === l.born && q.ruler.name.split(' ')[0] === l.name.split(' ')[0]);
      if (now) {
        l.tie = ['ruler', now.id];
        l.calling = 'ruler';
        l.title = `${styleOf(now).toLowerCase()} of ${now.stem}`;
        l.name = now.ruler.name;
        l.cell = now.cap;
        l.fame = Math.max(l.fame, 0.8);
        tell(
          x,
          3,
          `They kneel when {n} comes in. It takes {him} a moment to see that there is nobody behind {him}`,
          undefined,
          true,
        );
        return '';
      }
      const k = inHouse(w, of);
      if (k?.died) return k.how ?? 'a cause nobody wrote down';
      if (k && !p.died) {
        if (!k.gone) l.cell = p.cap;
        else if (!l.last.left) {
          l.last.left = w.year;
          tell(x, 1, `{n} is no longer at court. {He} ${k.gone}`, undefined, true);
        }
        return '';
      }
      // Nobody at court counts them any more. They live on like other people.
      delete l.tie;
      l.calling = 'pretender';
      l.title = '';
      l.since = w.year;
      return '';
    },
  },
} satisfies Record<string, Tie>;
const inHouse = (w: World, of: number) => {
  const f = w.families?.[Math.floor(of / 100)];
  return f?.kids.find(k => k.id === of % 100) ?? f?.sibs.find(k => k.id === of % 100);
};

/** A master whom the history knows steps into the story of another. */
function known(x: Scene, id: number, role: Person['role'], note: string) {
  const m = masterOf(x.w, id);
  if (!m) return;
  x.l.people.push({
    id: x.l.people.length + 1,
    name: m.name,
    fem: m.fem,
    role,
    born: m.born,
    died: m.died ?? 0,
    warm: 0.4,
    note,
    near: !m.died,
    tie: ['master', id],
  });
}
export const tieOf = (l: Life): Tie | null => (l.tie ? TIES[l.tie[0]] : null);
/** Things that happen to people with ordinary days, and not to those whose days are in the history. */
export const NOT_TIED = new Set([
  'calling',
  'gone',
  'pupil',
  'beaten',
  'house',
  'move',
  'journey',
  'war',
  'sibling',
  'secret',
  'fall',
]);
/** Rulers have children in the history, without names until one of them is crowned. */
export const NOT_RULER = new Set(['child', 'foundling', 'grandchild', 'love', 'marry', 'news']);
