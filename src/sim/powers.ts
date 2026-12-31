// What a god can do. Powers bend one law in one place and let the rest of the world react.
import { paceOf } from './race';
import { SIGN, callsToFall } from './words/signs';
import { NO } from './words/answers';
import { NAME } from './words/names';
import { makeMove } from './fiction/hand';
import { starfall } from './metals';
import { goBack } from './goingback';
import { beginLife, followSomebody, gift, whisper } from './lives';
import { apart } from './around';
import { reply, self } from './pacts';
import { decree } from './decrees';
import { clamp } from './dmath';
import { chance, hash, pick } from './rng';
import { setRule } from './rules';
import { setLaw } from './laws';
import { raise } from './wonders';
import { C, F, P, V, addCul, addRel, cellsOf, ev, index, know, learn, fresh, scar, woven } from './core';
import { blessed, parched, shadowed, struck } from './miracles-told';
import { disk, invent, nearCity, plague, prophet, quake } from './land';
import { addCity, blank, civilWar, closeReign, crown, life, newRuler, relOf, revolt, take } from './realm';
import { peace, war } from './war';
import { lair } from './beasts';
import { dig } from './ruins';
import { dig as push, settleGround } from './dig';
import { wake } from './still';
import { reveal } from './visions';
import { reachOf, type Held } from './divine/authority';
import { NT, TECHS, canLearn, has } from './tech';
import { remember } from './tales';
import type { Polity, World } from './types';

/** What a miracle costs a god, near its own people. A miracle seen too often is not a miracle: each repeat makes it dearer, and it is forgotten over a generation. */
export const fee = (
  g: { worn?: Partial<Record<PowerKey, number>>; auth?: Held[] } | null | undefined,
  k: PowerKey,
) => Math.max(1, Math.round(PW[k].cost * (1 + 0.35 * (g?.worn?.[k] ?? 0)) * reachOf(g, k)));
export type PowerKey =
  | 'bless'
  | 'drought'
  | 'plague'
  | 'heal'
  | 'quake'
  | 'volcano'
  | 'meteor'
  | 'inspire'
  | 'prophet'
  | 'convert'
  | 'settle'
  | 'calm'
  | 'discord'
  | 'revolt'
  | 'smite'
  | 'anoint'
  | 'madden'
  | 'heir'
  | 'hatred'
  | 'peace'
  | 'marry'
  | 'crown'
  | 'grant'
  | 'gold'
  | 'schism'
  | 'shrine'
  | 'holywar'
  | 'unearth'
  | 'rouse'
  | 'reveal';
export interface Power {
  key: PowerKey;
  name: string;
  group: 'Land' | 'People' | 'Rulers' | 'Realms';
  target: 'cell' | 'realm' | 'pair' | 'brush';
  cost: number;
  r?: number;
  note: string;
  /** Said as well in the Pantheon. */ pan?: string;
  hint: string;
}
export const POWERS: Power[] = [
  {
    key: 'bless',
    name: 'Bless harvest',
    group: 'Land',
    target: 'cell',
    cost: 2,
    r: 6,
    note: 'Fat years. More food, more people, less anger. Worn soil comes back to life.',
    hint: 'Pick a land to bless',
  },
  {
    key: 'drought',
    name: 'Withhold rain',
    group: 'Land',
    target: 'cell',
    cost: 3,
    r: 7,
    note: 'Hunger for a decade. The hungry move or revolt.',
    hint: 'Pick a land to dry out',
  },
  {
    key: 'quake',
    name: 'Earthquake',
    group: 'Land',
    target: 'cell',
    cost: 4,
    r: 4,
    note: 'Levels towns and roads.',
    hint: 'Pick the epicentre',
  },
  {
    key: 'volcano',
    name: 'Volcano',
    group: 'Land',
    target: 'cell',
    cost: 7,
    r: 6,
    note: 'Kills the slopes and cools the whole world.',
    hint: 'Pick a mountain to open',
  },
  {
    key: 'meteor',
    name: NAME.fallingStar,
    group: 'Land',
    target: 'cell',
    cost: 12,
    r: 4,
    note: 'Nothing is left. Not a subtle sign.',
    hint: 'Pick where it falls',
  },
  {
    key: 'plague',
    name: 'Plague',
    group: 'People',
    target: 'cell',
    cost: 6,
    note: 'Spreads on foot and by ship. Where two faiths share a town, the one that failed the sick loses people.',
    hint: 'Pick where the first one falls ill',
  },
  {
    key: 'heal',
    name: 'Heal',
    group: 'People',
    target: 'cell',
    cost: 2,
    r: 8,
    note: 'Ends sickness here and guards against its return.',
    hint: 'Pick a land to heal',
  },
  {
    key: 'inspire',
    name: 'Inspire a genius',
    group: 'People',
    target: 'cell',
    cost: 4,
    note: 'Someone here learns something new. A people that stood still starts moving again.',
    hint: 'Pick where the genius is born',
  },
  {
    key: 'reveal',
    name: 'Show a secret',
    group: 'People',
    target: 'cell',
    cost: 4,
    note: 'One person sees something happen. What it leads to depends on what these people already know, and on who they are.',
    hint: 'Pick who should see it',
  },
  {
    key: 'prophet',
    name: 'Send a prophet',
    group: 'People',
    target: 'cell',
    cost: 6,
    note: 'A new faith begins here, and it is zealous.',
    hint: 'Pick where the prophet preaches',
  },
  {
    key: 'convert',
    name: NAME.turnHearts,
    group: 'People',
    target: 'cell',
    cost: 3,
    r: 4,
    note: "The realm's own faith wins over the people here.",
    hint: 'Pick a land to convert',
  },
  {
    key: 'shrine',
    name: 'Raise a great temple',
    group: 'People',
    target: 'cell',
    cost: 12,
    r: 7,
    note: 'Built overnight. Everyone comes to look. It spreads its faith for as long as it stands.',
    hint: 'Pick a land with a city in it',
  },
  {
    key: 'settle',
    name: 'Great migration',
    group: 'People',
    target: 'cell',
    cost: 3,
    r: 4,
    note: 'Multiplies the people here until they spill over.',
    hint: 'Pick a people to multiply',
  },
  {
    key: 'calm',
    name: 'Calm',
    group: 'People',
    target: 'cell',
    cost: 2,
    r: 6,
    note: 'Anger drains away.',
    hint: 'Pick a land to calm',
  },
  {
    key: 'discord',
    name: 'Sow discord',
    group: 'People',
    target: 'cell',
    cost: 3,
    r: 6,
    note: 'Old slights are remembered.',
    hint: 'Pick a land to trouble',
  },
  {
    key: 'smite',
    name: 'Smite the ruler',
    group: 'Rulers',
    target: 'realm',
    cost: 4,
    note: 'Dead at once. Who inherits is not your choice.',
    pan: 'If some there pray to you, the heir may join them.',
    hint: 'Pick a realm',
  },
  {
    key: 'anoint',
    name: 'Anoint a hero',
    group: 'Rulers',
    target: 'realm',
    cost: 6,
    note: 'The ruler becomes brilliant, brave and hungry.',
    hint: 'Pick a realm',
  },
  {
    key: 'madden',
    name: 'Send madness',
    group: 'Rulers',
    target: 'realm',
    cost: 4,
    note: 'The ruler hears voices. They are yours.',
    hint: 'Pick a realm',
  },
  {
    key: 'heir',
    name: 'Grant heirs',
    group: 'Rulers',
    target: 'realm',
    cost: 1,
    note: 'A full nursery makes a safe succession.',
    hint: 'Pick a realm',
  },
  {
    key: 'marry',
    name: 'Arrange a marriage',
    group: 'Rulers',
    target: 'pair',
    cost: 3,
    note: 'Two houses joined. If one dies out, the other inherits.',
    hint: 'Pick two realms',
  },
  {
    key: 'hatred',
    name: 'Kindle hatred',
    group: 'Realms',
    target: 'pair',
    cost: 5,
    note: 'The first realm goes to war with the second.',
    hint: 'Pick the attacker, then the target',
  },
  {
    key: 'holywar',
    name: 'Call a holy war',
    group: 'Realms',
    target: 'realm',
    cost: 15,
    note: 'Every neighbour of another shared faith marches on this realm, with volunteers behind it. Some of its own people waver, and the land that is taken hears the new faith.',
    hint: 'Pick the realm that must fall',
  },
  {
    key: 'peace',
    name: 'Impose peace',
    group: 'Realms',
    target: 'realm',
    cost: 4,
    note: "Ends the realm's wars. Land taken stays taken.",
    hint: 'Pick a realm at war',
  },
  {
    key: 'gold',
    name: 'Rain gold',
    group: 'Realms',
    target: 'realm',
    cost: 3,
    note: 'A generation of hired swords, and money left for wonders.',
    hint: 'Pick a realm',
  },
  {
    key: 'revolt',
    name: 'Raise the banner',
    group: 'Realms',
    target: 'cell',
    cost: 7,
    note: 'The people here rise and declare their own realm.',
    hint: 'Pick a province to rise',
  },
  {
    key: 'schism',
    name: 'Split the crown',
    group: 'Realms',
    target: 'realm',
    cost: 8,
    note: 'A rival claimant takes half the realm.',
    pan: 'If some there pray to you, the claimant may join them.',
    hint: 'Pick a realm',
  },
  {
    key: 'crown',
    name: 'Found a realm',
    group: 'Realms',
    target: 'cell',
    cost: 5,
    note: 'A new state appears here, on wild or owned land.',
    hint: 'Pick a place for the capital',
  },
  {
    key: 'grant',
    name: 'Redraw borders',
    group: 'Realms',
    target: 'brush',
    cost: 6,
    r: 2.4,
    note: 'Paint land for the realm you started from.',
    hint: 'Press inside a realm and drag outward',
  },
  {
    key: 'unearth',
    name: 'Open a ruin',
    group: 'People',
    target: 'cell',
    cost: 5,
    note: 'The ground gives way over a dead town. What it knew can be learned again, if anyone can read it.',
    hint: 'Pick a place near a ruin',
  },
  {
    key: 'rouse',
    name: 'Wake a monster',
    group: 'Land',
    target: 'cell',
    cost: 9,
    note: 'Something old climbs out of the ground and does not go back. A great ruler may end it, and be loved for it.',
    hint: 'Pick wild country, near someone you dislike',
  },
];
export const PW = Object.fromEntries(POWERS.map(p => [p.key, p])) as Record<PowerKey, Power>;
/**
 * `luck` is not a power: it makes chance fall differently from that year on. `heaven` is an order to the gods, see
 * decrees.ts. `dig` pushes the ground and `lay` lets it settle, see dig.ts.
 */
export interface Act {
  y: number;
  k:
    | PowerKey
    | 'luck'
    | 'law'
    | 'rule'
    | 'cheat'
    | 'pact'
    | 'heaven'
    | 'live'
    | 'turn'
    | 'follow'
    | 'gift'
    | 'move'
    | 'again'
    | 'dig'
    | 'lay';
  c: number;
  a?: number;
  b?: number;
  /** Which god did it, when more than one is played by a person. Absent means the only one. */ g?: number;
  /** A name that was chosen. */ s?: string;
}

/** A new ruler on a shaken throne asks which god did that. If enough of the people already pray there, the crown follows. */
function dread(w: World, p: Polity) {
  const f = w.pan?.by ? w.pan.gods[w.pan.by - 1].rel : 0;
  if (!f || p.rel === f) return;
  let a = 0;
  let tot = 0.01;
  for (const i of cellsOf(p.id)) {
    tot += w.pop[i];
    a += w.pop[i] * (w.rel[i] === f ? 1 - w.rmix[i] : w.rel2[i] === f ? w.rmix[i] : 0);
  }
  const s = a / tot;
  disk(w, p.cap, 4, (j, q) => {
    if (w.own[j] === p.id) addRel(w, j, f, 0.3 * q);
  });
  if (s > 0.03 && chance(w, Math.min(0.85, 0.3 + s * 2))) {
    p.rel = f;
    ev(
      w,
      'god',
      2,
      fresh(w, [
        `${p.ruler.name} of ${P(p)} looks at the sky, and has the temples of ${F(w.religions[f])} opened by evening`,
        `The first law of ${p.ruler.name} makes ${F(w.religions[f])} the faith of ${P(p)}. Nobody asks why`,
        `${P(p)} will pray as ${F(w.religions[f])} prays, says ${p.ruler.name}, who would like to grow old`,
      ]),
      p.cap,
    );
  }
}
/** Do the player's own worshippers live here? With no god of their own, nobody is. */
const heard = (w: World, c: number) => {
  const me = self(w.pan!);
  return me > 0 && c >= 0 && w.pan!.of[w.rel[c]] === me;
};
/** Returns an empty string on success, or the reason it could not be done. */
/** Miracles nobody sees being worked, so nobody tells of them. */
const UNSUNG = new Set<PowerKey>(['grant', 'settle', 'gold', 'crown', 'marry', 'heir', 'hatred', 'discord']);
/** Powers that work through people, and so do nothing on a shore where nobody has ever stood. */
const NEEDS_EARS = new Set([
  'inspire',
  'reveal',
  'prophet',
  'convert',
  'settle',
  'schism',
  'shrine',
  'revolt',
  'crown',
  'anoint',
  'discord',
  'heir',
]);
export function act(w: World, x: Act): string {
  if (x.k === 'dig') return push(w, x.c, x.a ?? 3, x.b === 1);
  // Pushes wait for each other. Anything else needs firm ground to stand on.
  settleGround(w);
  if (x.k === 'lay') return '';
  if (x.k === 'law') return setLaw(w, x.c);
  if (x.k === 'rule') return setRule(w, x.s ?? '', x.c);
  if (x.k === 'cheat') {
    w.cheats = true;
    return '';
  }
  if (x.k === 'live') return beginLife(w, x.c, x.s ?? '', x.b === 1);
  if (x.k === 'follow') return followSomebody(w, x.s ?? '');
  if (x.k === 'again') return goBack(w, x.c, x.a ?? 0, x.s ?? '');
  if (x.k === 'gift') return gift(w, x.c, x.s ?? '');
  if (x.k === 'move') return makeMove(w, x.s ?? '', x.c);
  if (x.k === 'turn') return whisper(w, x.c, x.a === 1);
  if (x.k === 'pact') return reply(w, x.c);
  if (x.k === 'heaven') return decree(w, x);
  if (x.k === 'luck') {
    w.rng = hash(w.rng, x.c) | 0;
    return '';
  }
  index(w);
  const m = w.m;
  const i = x.c;
  const r = PW[x.k].r ?? 0;
  if (i >= 0 && !m.land[i]) return 'That is open sea. Pick a place on land.';
  const p = x.a && x.k !== 'reveal' ? w.pol[x.a] : i >= 0 && w.own[i] ? w.pol[w.own[i]] : null;
  if (PW[x.k].target !== 'cell' && (!p || p.died)) return NO.noRealm;
  // A rival's everyday miracles are only news when they land among the player's own people.
  const say = (t: string | string[], c = i, lv = 2) => {
    const s = typeof t === 'string' ? t : fresh(w, t);
    ev(
      w,
      'god',
      w.pan?.by && w.pan.by !== self(w.pan) ? (heard(w, c) ? Math.min(2, lv) : 1) : lv,
      w.pan?.by ? `${w.pan.gods[w.pan.by - 1]?.name ?? 'A god'}: ${s}` : s,
      c,
    );
  };
  if (NEEDS_EARS.has(x.k) && !w.cultures[w.cul[i]]) return 'Nobody lives there to hear it.';
  const at = i >= 0 ? nearCity(w, i) : '';
  switch (x.k) {
    case 'bless':
      disk(w, i, r, (j, f) => {
        w.boon[j] = Math.max(w.boon[j], 1 + 1.8 * f);
        if (w.soil) w.soil[j] = w.soil[j] >= 2 ? (f > 0.3 ? 0.2 : w.soil[j]) : w.soil[j] * (1 - 0.6 * f);
        w.dev[j] = clamp(w.dev[j] + 0.12 * f);
        w.pop[j] *= 1 + 0.06 * f;
        w.unrest[j] *= 1 - 0.5 * f;
        if (w.city[j]) w.cities[w.city[j]].pop *= 1 + 0.1 * f;
      });
      say(woven(w, ...blessed(at)));
      break;
    case 'drought':
      disk(w, i, r, (j, f) => {
        w.boon[j] *= 1 - 0.8 * f;
      });
      say(woven(w, ...parched(at)));
      break;
    case 'plague':
      w.immu[i] = 0;
      disk(w, i, 2.2, j => {
        w.immu[j] = 0;
        w.plag[j] = 1;
      });
      if (w.pan?.by) {
        const f = w.pan.gods[w.pan.by - 1].rel;
        if (f) disk(w, i, 6, (j, q) => addRel(w, j, f, 0.35 * q));
      }
      plague(w, i);
      say(woven(w, ...shadowed(at)), i, 1);
      break;
    case 'heal':
      disk(w, i, r, j => {
        w.plag[j] = 0;
        w.immu[j] = 1;
      });
      say([
        `The sick of ${at} rise from their beds`,
        `The healers of ${at} run out of patients and take up gardening`,
        `A spring near ${at} tastes of iron, and everyone who drinks from it gets well`,
      ]);
      break;
    case 'quake':
      say(`Heaven strikes the ground at ${at}`, i, 1);
      quake(w, i, false);
      break;
    case 'volcano':
      say(`${SIGN.mountain} near ${at}`, i, 1);
      quake(w, i, true);
      break;
    case 'meteor':
      starfall(w, i);
      disk(w, i, r, (j, f) => {
        w.pop[j] *= 1 - 0.95 * f;
        w.dev[j] *= 1 - f;
        w.boon[j] *= 1 - 0.8 * f;
        w.unrest[j] = clamp(w.unrest[j] + 0.3);
        if (w.city[j]) {
          w.cities[w.city[j]].pop *= 1 - 0.95 * f;
          if (f > 0.1) scar(w, w.cities[w.city[j]], 0.95 * f, 'when the star fell');
        }
      });
      say(`${SIGN.star} ${at}. The sky burns for three days`, i, 3);
      break;
    case 'reveal':
      return reveal(w, i, x.a ?? 0, t => say(t));
    case 'inspire': {
      const cu = w.cultures[w.cul[i]];
      if (cu.still) {
        const y = w.year - cu.still;
        wake(w, cu, '');
        ev(
          w,
          'god',
          3,
          fresh(w, [
            `A child of the ${C(cu)} takes the old plough apart to see why it works. After ${y} still years, the whole people starts asking`,
            `Someone among the ${C(cu)} asks what would happen if they tried it another way. No one had asked in ${y} years`,
          ]),
          i,
        );
      }
      const before = [w.k0[i], w.k1[i]];
      for (let k = 0; k < 40 && w.k0[i] === before[0] && w.k1[i] === before[1]; k++) invent(w, i, 9);
      if (w.k0[i] === before[0] && w.k1[i] === before[1]) {
        const o: number[] = [];
        for (let t = 0; t < NT; t++) {
          if (!has(w.k0[i], w.k1[i], t) && canLearn(w.k0[i], w.k1[i], t)) o.push(t);
        }
        if (!o.length) return 'These people already know everything there is to know.';
        learn(w, i, o[0]);
      }
      for (let t = 0; t < NT; t++) {
        if (know(w, i, t) && !has(before[0], before[1], t)) {
          disk(w, i, 3, j => {
            if (canLearn(w.k0[j], w.k1[j], t)) learn(w, j, t);
          });
          const people = w.cul[i];
          const name = TECHS[t].name.toLowerCase();
          const old = w.cities.some(c => c && !c.dead && w.cul[c.cell] === people && know(w, c.cell, t));
          say(
            old
              ? `A teacher walks into the country near ${at} and stays. The other ${C(w.cultures[people])} have known about ${name} for years, and now this country does too`
              : `A genius is born near ${at}, and gives the ${C(w.cultures[people])} ${name}`,
          );
        }
      }
      break;
    }
    case 'unearth': {
      let c = 0;
      let bd = 50;
      for (const t of w.cities) {
        if (t?.dead && t.peak > 5) {
          const d = apart(m, t.cell, i);
          if (d < bd) {
            bd = d;
            c = t.id;
          }
        }
      }
      if (!c) return 'No dead town lies near here. Look for broken columns on the map.';
      const t = w.cities[c];
      if (w.pop[t.cell] < 0.3) return 'No one lives near enough to find it.';
      if (!dig(w, t, true)) return `There is nothing left under ${t.name} that these people do not have.`;
      break;
    }
    case 'rouse': {
      if (!m.nat?.beasts.some(b => b.monster)) return 'Nothing of that kind sleeps under this world.';
      if (w.city[i]) return 'It will not come up through a town. Pick open country.';
      if (w.lairs?.some(q => !q.gone && apart(m, q.cell, i) < 60)) {
        return 'One of them already lives here, and they do not share.';
      }
      lair(w, i);
      break;
    }
    case 'prophet':
      prophet(w, i, true);
      break;
    case 'convert': {
      const f = w.pan?.by
        ? w.pan.gods[w.pan.by - 1].rel
        : p && !w.religions[p.rel].folk
          ? p.rel
          : w.rel2[i] || (p ? p.rel : 0);
      if (!f) return 'There is no other faith here to turn to.';
      disk(w, i, r, (j, q) => addRel(w, j, f, 0.75 * q + 0.1));
      say([
        `The people of ${at} dream the same dream, and wake believing in ${F(w.religions[f])}`,
        `A voice from an empty well in ${at} speaks for ${F(w.religions[f])}. It knows everyone's name`,
        `The bells of ${at} ring by themselves, and by evening half the streets follow ${F(w.religions[f])}`,
        `A child in ${at} recites every prayer of ${F(w.religions[f])}, having heard none of them`,
        `Bread left out in ${at} is found shaped like the sign of ${F(w.religions[f])}. Some call it the baker. Most do not`,
        `An old doubter in ${at} falls off a roof, stands up unhurt, and is loud about ${F(w.religions[f])} from then on`,
        `Travellers bring ${F(w.religions[f])} to ${at}, and for once the locals let them finish`,
      ]);
      break;
    }
    case 'settle':
      disk(w, i, r, (j, f) => {
        if (w.cul[j] === w.cul[i]) w.pop[j] *= 1 + 1.2 * f;
        else addCul(w, j, w.cul[i], 0.4 * f);
      });
      say([
        `The ${C(w.cultures[w.cul[i]])} multiply and set out from ${at}`,
        `Every cradle near ${at} is full, and the young ${C(w.cultures[w.cul[i]])} pack for the road`,
        `The ${C(w.cultures[w.cul[i]])} of ${at} run out of land and start walking`,
        `A star moves over ${at}, and the ${C(w.cultures[w.cul[i]])} load their carts to follow it`,
      ]);
      break;
    case 'calm':
      disk(w, i, r, (j, f) => {
        w.unrest[j] *= 1 - 0.95 * f;
      });
      say([
        `A strange calm settles over ${at}`,
        `The angry men of ${at} go home and find they have forgotten why`,
        `For a whole season nobody in ${at} raises a voice`,
      ]);
      break;
    case 'discord':
      disk(w, i, r, (j, f) => {
        w.unrest[j] = clamp(w.unrest[j] + 0.75 * f);
        w.asab[j] = clamp(w.asab[j] - 0.2 * f, 0.05, 1);
      });
      if (p) p.legit = clamp(p.legit - 0.2, 0.02, 1);
      say([
        `Whispers spread through ${at}: why should we obey?`,
        `Someone paints the same question on every wall in ${at}: who chose them?`,
        `The tax collector of ${at} finds every door shut, and a crowd behind him`,
        `An old song about freedom is suddenly on every tongue in ${at}`,
      ]);
      break;
    case 'smite':
      say(woven(w, ...struck(`${p!.ruler.name} of ${P(p!)}`)), p!.cap);
      life(w, p!, true);
      if (!p!.died) {
        p!.legit = clamp(p!.legit - 0.2, 0.02, 1);
        dread(w, p!);
      }
      break;
    case 'anoint': {
      const q = p!.ruler;
      q.blessed = true;
      q.great = true;
      q.at = p!.cells;
      q.mad = false;
      q.mart = Math.max(q.mart, 0.95);
      q.stew = Math.max(q.stew, 0.9);
      q.amb = Math.max(q.amb, 0.95);
      // As fresh as at thirty again, but no god does that for ever.
      const pace = paceOf(w, q.cul);
      q.youth = clamp(w.year - q.born - 30 * pace, q.youth ?? 0, 40 * pace);
      q.kids = Math.max(1, q.kids);
      p!.legit = 1;
      p!.rot *= 0.4;
      p!.exhaust = 0;
      for (const j of cellsOf(p!.id)) w.asab[j] = clamp(w.asab[j] + 0.15, 0, 0.95);
      say(
        [
          `Light rests on ${q.name} of ${P(p!)}. Everyone at court saw it`,
          `An eagle lands on the shoulder of ${q.name} of ${P(p!)} and will not leave`,
          `${q.name} of ${P(p!)} draws a sword from a stone that was only holding a door open`,
          `Every candle at the court of ${P(p!)} leans toward ${q.name}`,
        ],
        p!.cap,
      );
      break;
    }
    case 'madden': {
      const q = p!.ruler;
      q.mad = true;
      q.stew = 0.05;
      q.dipl = 0.05;
      q.amb = 0.9;
      p!.legit = clamp(p!.legit - 0.35, 0.02, 1);
      p!.rot = clamp(p!.rot + 0.3);
      say(
        [
          `${q.name} of ${P(p!)} begins talking to someone nobody else can see`,
          `${q.name} of ${P(p!)} makes a horse a judge. Its first rulings are fair`,
          `${q.name} of ${P(p!)} declares war on the sea, and then on the people who laughed`,
        ],
        p!.cap,
      );
      break;
    }
    case 'heir':
      p!.ruler.kids += 3;
      say(`Bells ring in ${P(p!)}. Triplets`, p!.cap, 1);
      break;
    case 'marry': {
      const q = w.pol[x.b!];
      if (!q || q.died || q.id === p!.id) return 'A marriage needs two different realms.';
      for (const [a, b] of [
        [p!, q],
        [q, p!],
      ]) {
        const z = relOf(a, b.id);
        z.tie = true;
        z.gr = 0;
        z.op = Math.max(z.op, 0.4);
      }
      say(`A dream sends ${p!.ruler.name} of ${P(p!)} courting at the gates of ${P(q)}`, p!.cap);
      break;
    }
    case 'hatred': {
      const q = w.pol[x.b!];
      if (!q || q.died || q.id === p!.id) return 'A war needs two different realms.';
      relOf(p!, q.id).truce = 0;
      p!.exhaust = Math.min(p!.exhaust, 0.2);
      if (!war(w, p!, q, 'curse')) return NO.alreadyAtWar;
      break;
    }
    case 'peace': {
      const ws = w.active.filter(q => w.wars[q].a.includes(p!.id) || w.wars[q].d.includes(p!.id));
      if (!ws.length) return `${p!.name} is not at war.`;
      for (const q of ws) {
        const W = w.wars[q];
        peace(w, W, W.takenA > W.takenD ? 'a' : W.takenD > W.takenA ? 'd' : '', '');
      }
      say(
        [
          `Every sword in ${P(p!)} rusts in one night`,
          `The armies of ${P(p!)} wake to find the enemy's soldiers sharing their breakfast`,
          `Snow falls on every battlefield of ${P(p!)} at once, and no one can remember the order to advance`,
        ],
        p!.cap,
      );
      break;
    }
    case 'shrine': {
      let c = 0;
      let bd = 40;
      for (const t of w.cities) {
        if (t && !t.dead) {
          const d = apart(m, t.cell, i);
          if (d < bd) {
            bd = d;
            c = t.id;
          }
        }
      }
      if (!c) return 'A temple needs a city. Pick a place near one.';
      const f = w.pan?.by ? w.pan.gods[w.pan.by - 1].rel : p && !w.religions[p.rel].folk ? p.rel : w.rel[i];
      const t = w.cities[c];
      const nm = raise(w, t, 'temple', f);
      if (!nm) return `${t.name} has no room for another wonder.`;
      disk(w, t.cell, r, (j, q) => addRel(w, j, f, 0.12 + 0.6 * q));
      say(
        `${SIGN.temple} ${nm} rises in ${V(t)}, and every door in it opens for ${F(w.religions[f])}`,
        t.cell,
      );
      break;
    }
    case 'holywar': {
      const near = [...p!.relto]
        .map(([q]) => w.pol[q])
        .filter(
          q => !q.died && q.rel !== p!.rel && !w.religions[q.rel].folk && p!.relto.get(q.id)!.border > 0.5,
        );
      const tally = new Map<number, number>();
      for (const q of near) tally.set(q.rel, (tally.get(q.rel) ?? 0) + q.mil);
      const by = w.pan?.by ?? 0;
      const f = [...tally]
        .filter(([z]) => !by || w.pan!.of[z] === by)
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
      if (!f) {
        return by
          ? `No realm of your faith borders ${p!.name}.`
          : `No neighbour of ${p!.name} follows another great faith.`;
      }
      let n = 0;
      for (const q of near.sort((a, b) => a.id - b.id)) {
        if (q.rel === f) {
          const z = relOf(q, p!.id);
          z.truce = 0;
          z.ally = false;
          q.exhaust = Math.min(q.exhaust, 0.1);
          q.legit = clamp(q.legit + 0.15);
          q.hired = Math.max(q.hired ?? 0, w.year + 15);
          if (war(w, q, p!, 'faith')) n++;
        }
      }
      if (!n) return `They are already at war with ${p!.name}.`;
      w.religions[f].zeal = clamp(w.religions[f].zeal + 0.15);
      p!.legit = clamp(p!.legit - 0.2);
      for (const j of cellsOf(p!.id)) {
        addRel(w, j, f, 0.3);
        w.unrest[j] = clamp(w.unrest[j] + 0.12);
      }
      say(
        `${callsToFall(F(w.religions[f]), P(p!))}. ${n === 1 ? 'One realm answers' : `${n} realms answer`}, and some inside its own walls hope they win`,
        p!.cap,
        3,
      );
      break;
    }
    case 'gold':
      p!.gold += 60 + p!.income * 20;
      p!.hired = w.year + 25;
      p!.legit = clamp(p!.legit + 0.2);
      p!.exhaust *= 0.5;
      say(
        [
          `Gold is found under the palace of ${P(p!)}`,
          `A forgotten door in ${P(p!)} opens on a room full of coins`,
          `It rains in ${P(p!)}, and the puddles shine`,
          `A dead uncle nobody knew leaves everything to the crown of ${P(p!)}`,
        ],
        p!.cap,
        1,
      );
      break;
    case 'revolt':
      if (!p) return 'No one rules here, so there is no one to rise against.';
      if (i === p.cap) return 'The capital will not rise against itself. Pick a province.';
      disk(w, i, 5, (j, f) => {
        if (w.own[j] === p.id && w.cul[j] === w.cul[i]) w.unrest[j] = Math.max(w.unrest[j], 0.45 + 0.4 * f);
      });
      {
        const n = w.pol.length;
        revolt(w, p, cellsOf(p.id), i);
        if (w.pol.length === n) return 'Too few people here to raise a banner. Pick a wider land.';
      }
      break;
    case 'schism': {
      const n = w.pol.length;
      civilWar(w, p!, p!.ruler.name);
      if (w.pol.length === n) return `${p!.name} is too small to split.`;
      dread(w, w.pol[n]);
      break;
    }
    case 'crown': {
      if (p && p.cap === i) return 'That is already a capital.';
      if (!w.city[i]) addCity(w, i, w.pol.length);
      const cu = w.cultures[w.cul[i]];
      const ct = w.cities[w.city[i]];
      const n = blank(w, cu.id, w.rel[i], i, 'kingdom', ct.name, 0, 'Founded by the will of heaven');
      disk(w, i, 3, j => {
        if (!w.own[j] || w.pol[w.own[j]].cap !== j) {
          take(w, n, j, i);
          w.asab[j] = 0.75;
          w.pop[j] = Math.max(w.pop[j], 3);
        }
      });
      w.dist[i] = 0;
      n.cells = 9;
      n.legit = 0.9;
      say(`${n.ruler.name} finds a crown in a riverbed. ${P(n)} is born at ${at}`);
      break;
    }
    case 'grant': {
      let n = 0;
      disk(w, i, r, j => {
        if (w.own[j] !== p!.id && !(w.own[j] && w.pol[w.own[j]].cap === j)) {
          let from: number | undefined;
          for (let d = 0; d < 8; d++) {
            const q = m.nb[j * 8 + d];
            if (q >= 0 && w.own[q] === p!.id) from = q;
          }
          take(w, p!, j, from);
          if (from === undefined) w.dist[j] = 5;
          n++;
        }
      });
      if (n && chance(w, 0.12)) say(`Boundary stones walk in the night, always in favour of ${P(p!)}`, i, 1);
      break;
    }
  }
  if (!UNSUNG.has(x.k)) remember(w, x.k, i >= 0 ? i : (p?.cap ?? -1), w.pan?.by ?? 0);
  index(w);
  void closeReign;
  void crown;
  void newRuler;
  void pick;
  return '';
}
