// A dark power, and the end of the elves. The power is a number that grows while its seat stands and while its realm holds
// land. The stronger it is, the better its armies fight and the harder it pulls at those who lean its way. It hangs on one
// thing it lost, which can be found by it or destroyed by others, and nobody has written down which of these happens.
import { P, ev, fresh, holder } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { chance } from '../rng';
import { num } from '../rules';
import { relOf } from '../realm';
import type { Polity, World } from '../types';
import { packOf } from '.';
import { cellAt } from './land';
import type { Point } from './pack';
import { realmPicks, type Move } from './moves';
import type { Page } from './page';

export interface Ring {
  name: string;
  /** The stem of the realm where it is kept. */ keeper: string;
  kind: 'one' | 'three' | 'seven' | 'nine';
  gives: string;
}
/** What a pack says about its dark power. */
export interface Darkness {
  name: string;
  /** The stem of its realm. */ seat: string;
  /** Strength on the first day, out of 100. */ might: number;
  /** Kinds that follow it by nature, and realms that lean its way. */ kinds: number[];
  leaning: string[];
  /** The one place where the great ring can be undone. */ forge: Point;
  /** The kind that is leaving the world, and where its ships are. */ fading: number;
  haven: Point;
  rings: Ring[];
}
export interface Shadow {
  /** From 0 to 100, and the most it ever was. */ might: number;
  peak: number;
  realm: number;
  /** Where each ring is: a realm by number, 0 when nobody has it. */ rings: {
    name: string;
    kind: Ring['kind'];
    gives: string;
    holder: number;
    gone?: number;
  }[];
  /** The year it ended, and how. */ fell?: number;
  end?: string;
  /** Until when the ships are kept in the harbour. */ held?: number;
  /** How many of the fading kind have sailed, in thousands. */ sailed: number;
  told: [number, string][];
}
const LAW = {
  /** Strength won in a year for standing at all, and for holding the whole world. */ stand: 0.12,
  land: 1.6,
  /** Won with the great ring in hand. */ ring: 5,
  /** What war wears off. */ war: 0.18,
  /** How much better its armies fight at full strength. */ arms: 0.7,
  /** Chance in a year, at full strength, that it finds what it lost. */ find: 0.006,
  /** Chance in a year that somebody carries the ring to the fire, when everybody stands together. */ quest: 0.02,
  /** Share of the fading kind that sails in a year, and how much more once the three are only rings. */ sail: 0.0004,
  after: 0.004,
};
const tell = (s: Shadow, y: number, line: string) => {
  s.told.push([y, line]);
  if (s.told.length > 40) s.told.splice(1, 1);
};
const said = (w: World, s: Shadow, weight: 0 | 1 | 2 | 3, line: string, cell = -1) => {
  tell(s, w.year, line);
  ev(w, 'god', weight, line, cell);
};
/** Thousands of people as a plain number. */
const thousands = (n: number) =>
  n < 1000 ? `${n},000` : `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, '0')},000`;
const kindOf = (w: World, p: Polity) => w.cultures[p.cul].kind ?? 0;

/** Sets the board on the first day. */
export function openShadow(w: World, d: Darkness): Shadow {
  const realm = (stem: string) => w.alive.find(id => w.pol[id].stem === stem) ?? 0;
  return {
    might: d.might,
    peak: d.might,
    realm: realm(d.seat),
    rings: d.rings.map(r => ({ name: r.name, kind: r.kind, gives: r.gives, holder: realm(r.keeper) })),
    sailed: 0,
    told: [],
  };
}
const standing = (w: World, s: Shadow) => !s.fell && !!s.realm && !w.pol[s.realm].died;
/** Whether a realm answers to the dark power: its own, its vassals and its allies. */
export function serves(w: World, s: Shadow, id: number): boolean {
  if (!standing(w, s)) return false;
  return id === s.realm || w.pol[id].over === s.realm || !!w.pol[s.realm].relto.get(id)?.ally;
}
/** While the ring exists and the realm stands, its ruler does not age, die in bed or lose an election. */
export function undying(w: World, p: Polity): boolean {
  const s = w.fiction?.shadow;
  return !!s && p.id === s.realm && standing(w, s);
}
/** What the shadow adds to an army, as a share of it. */
export function darkArms(w: World, p: Polity): number {
  const s = w.fiction?.shadow;
  if (!s || !serves(w, s, p.id)) return 0;
  return (LAW.arms * num(w, 'shadow.arms') * s.might * (p.id === s.realm ? 1 : 0.4)) / 100;
}
/** The one year of it. */
export function shadow(w: World) {
  const s = w.fiction?.shadow;
  const d = packOf(w.cfg)?.shadow;
  if (!s || !d) return;
  ringsMove(w, s);
  if (standing(w, s)) {
    grow(w, s);
    if (w.year % 5 === 0) pull(w, s, d);
    theRing(w, s, d);
  } else if (!s.fell) downfall(w, s, d, 'Its realm is gone, and it has nowhere to be terrible from');
}
/** What was kept in a realm goes to whoever took the realm. */
function ringsMove(w: World, s: Shadow) {
  for (const r of s.rings) {
    if (r.gone || !r.holder || !w.pol[r.holder].died) continue;
    const heir = holder(w, w.pol[r.holder].cap);
    r.holder = heir && !w.pol[heir].died ? heir : 0;
    const line = r.holder
      ? `${r.name} is in other hands now. ${P(w.pol[r.holder])} has it, and has not said so`
      : `${r.name} is lost. Somebody has it, or some river does`;
    said(w, s, 1, line);
  }
}
function grow(w: World, s: Shadow) {
  const p = w.pol[s.realm];
  const was = s.might;
  const land = p.cells / w.m.landCells.length;
  const one = s.rings.find(r => r.kind === 'one' && !r.gone);
  const has = one?.holder === s.realm ? LAW.ring : 0;
  const by = num(w, 'shadow.grows');
  s.might = clamp(s.might + (LAW.stand + LAW.land * land + has) * by - (p.wars ? LAW.war : 0), 1, 100);
  s.peak = Math.max(s.peak, s.might);
  for (const [at, says] of SIGNS) {
    if (was < at && s.might >= at) said(w, s, 2, fresh(w, says(P(p), nearCity(w, p.cap))), p.cap);
  }
}
const SIGNS: [number, (realm: string, at: string) => string[]][] = [
  [
    50,
    (realm, at) => [
      `Smoke stands over ${at} by day and does not move with the wind. ${realm} has begun to send letters, and they are not requests`,
    ],
  ],
  [
    70,
    (realm, at) => [
      `The nights near ${at} start earlier than the calendar says. Birds go round ${realm} rather than over it`,
    ],
  ],
  [
    90,
    (realm, at) => [
      `There is no dawn worth the name within a week's ride of ${at}. Captains in every other country ask how many soldiers ${realm} has, and stop asking`,
    ],
  ],
];
/** Those who lean its way come closer, and some of them bend the knee. */
function pull(w: World, s: Shadow, d: Darkness) {
  const p = w.pol[s.realm];
  for (const id of w.alive) {
    const q = w.pol[id];
    if (id === s.realm || q.over) continue;
    const leans = d.kinds.includes(kindOf(w, q)) || d.leaning.includes(q.stem);
    const a = relOf(p, id);
    const b = relOf(q, s.realm);
    const by = ((leans ? 1 : -0.7) * s.might) / 100;
    a.op = clamp(a.op + 0.3 * by, -1, 1);
    b.op = clamp(b.op + 0.3 * by, -1, 1);
    if (!leans || a.ally || !chance(w, 0.05 * (s.might / 100) * num(w, 'shadow.pull'))) continue;
    a.ally = b.ally = true;
    a.truce = b.truce = Math.max(a.truce, w.year + 30);
    const line = fresh(w, [
      `A rider without a badge visits ${P(q)} at night. In the morning ${P(q)} is a friend of ${P(p)}, and does not say what it was promised`,
      `${P(q)} sends hostages and iron to ${P(p)}. It is called friendship in the letter`,
      `${P(q)} has thought about what ${P(p)} does to its enemies, and has decided not to be one`,
    ]);
    said(w, s, q.cells > 40 ? 2 : 1, line, q.cap);
  }
}
/** Two chances: that it finds the ring, and that somebody gets the ring to the fire first. */
function theRing(w: World, s: Shadow, d: Darkness) {
  const one = s.rings.find(r => r.kind === 'one' && !r.gone);
  if (!one || one.holder === s.realm) return;
  const p = w.pol[s.realm];
  if (chance(w, LAW.find * (s.might / 100) * num(w, 'shadow.find'))) {
    const from = one.holder && !w.pol[one.holder].died ? P(w.pol[one.holder]) : 'a riverbed';
    one.holder = s.realm;
    said(
      w,
      s,
      3,
      `${one.name} has been taken from ${from} and brought to ${P(p)}. ${d.name} has what was missing`,
      p.cap,
    );
    return;
  }
  // The road to the fire is only walked while others keep the armies looking elsewhere.
  const against = p.wars ? 1 : 0.15;
  const friends = w.alive.filter(id => {
    const q = w.pol[id];
    return !serves(w, s, id) && (q.relto.get(s.realm)?.op ?? 0) < -0.3;
  }).length;
  // And nobody walks it before things look bad enough.
  const dread = clamp((s.peak - 30) / 40);
  const hope = against * dread * Math.min(1, friends / 8);
  if (!chance(w, LAW.quest * hope * num(w, 'shadow.quest'))) return;
  const forge = cellAt(w.m, packOf(w.cfg)!.land, d.forge);
  one.gone = w.year;
  one.holder = 0;
  said(
    w,
    s,
    3,
    `${one.name} goes into the fire near ${nearCity(w, forge)}, while the armies of ${P(p)} are looking the other way. It was the only place where that could be done`,
    forge,
  );
  downfall(w, s, d, `${one.name} was unmade, and everything that had been put into it went with it`);
}
/** The end of the dark power. What it built holds together for a while without it, and badly. */
function downfall(w: World, s: Shadow, d: Darkness, how: string) {
  s.fell = w.year;
  s.end = how;
  s.might = 0;
  const p = w.pol[s.realm];
  if (p && !p.died) {
    p.legit = 0.05;
    p.exhaust = 1;
    p.gold = 0;
    for (const id of w.alive) {
      const q = w.pol[id];
      if (q.over === p.id) {
        q.over = 0;
        q.bond = '';
      }
      const r = q.relto.get(p.id);
      if (r) r.ally = false;
      const back = p.relto.get(id);
      if (back) back.ally = false;
    }
    for (const i of w.m.landCells) if (w.own[i] === p.id) w.unrest[i] = clamp(w.unrest[i] + 0.6);
  }
  said(
    w,
    s,
    3,
    `${d.name} is gone. ${how}. In a dozen countries people notice that their shoulders have come down`,
    p?.cap ?? -1,
  );
}
/** Elves take ship. Slowly while the three rings work, faster once they do not. */
export function westward(w: World) {
  const s = w.fiction?.shadow;
  const d = packOf(w.cfg)?.shadow;
  if (!s || !d) return;
  if ((s.held ?? 0) > w.year) return;
  const three = s.rings.some(r => r.kind === 'one' && r.gone);
  const share = (LAW.sail + (three ? LAW.after : 0)) * num(w, 'westward.sails');
  let gone = 0;
  for (const i of w.m.landCells) {
    if (w.cultures[w.cul[i]].kind !== d.fading) continue;
    const go = w.pop[i] * share;
    w.pop[i] -= go;
    gone += go;
  }
  const before = s.sailed;
  s.sailed += gone;
  const haven = cellAt(w.m, packOf(w.cfg)!.land, d.haven);
  for (const mark of [20, 100, 500, 2000]) {
    if (before >= mark || s.sailed < mark) continue;
    said(
      w,
      s,
      mark > 400 ? 2 : 1,
      fresh(w, [
        `${thousands(mark)} elves have sailed from ${nearCity(w, haven)} by now. The houses they leave are swept, and the doors are not locked`,
        `Another ship goes west from ${nearCity(w, haven)}. That makes ${thousands(mark)} passengers, and not one letter back`,
      ]),
      haven,
    );
  }
}
/** Years for which the ships stay when they are asked to. */
const STAY = 60;
/** What a player can do to the shadow, the ring and the elves. */
export function shadowMoves(w: World): Move[] {
  const s = w.fiction?.shadow;
  const d = packOf(w.cfg)?.shadow;
  if (!s || !d) return [];
  const one = s.rings.find(r => r.kind === 'one' && !r.gone);
  const up = standing(w, s);
  const out: Move[] = [];
  if (one) {
    out.push({
      key: 'hide',
      name: `Put ${one.name.replace(/^The /, 'the ')} somewhere else`,
      says: `Whoever has it does not know what it is. ${d.name} looks for it wherever it is, and the realm that keeps it can be conquered`,
      ask: 'Where to',
      picks: [[0, 'In a riverbed'], ...realmPicks(w, one.holder)],
      does: (_, id) => {
        one.holder = id;
        const line = id
          ? `Somebody in ${P(w.pol[id])} picks up a plain gold ring and puts it in a pocket`
          : `A plain gold ring falls into a river, and a fish looks at it`;
        said(w, s, 1, line, id ? w.pol[id].cap : -1);
        return '';
      },
    });
    out.push({
      key: 'unmake',
      name: `Bring ${one.name.replace(/^The /, 'the ')} to the fire`,
      says: up
        ? `Ends ${d.name} at once, and breaks the hold of ${P(w.pol[s.realm])} on everybody it holds. The elven rings fail too, and the ships fill up`
        : 'The elven rings fail with it, and the ships fill up',
      does: () => {
        const forge = cellAt(w.m, packOf(w.cfg)!.land, d.forge);
        one.gone = w.year;
        one.holder = 0;
        said(w, s, 3, `${one.name} goes into the fire near ${nearCity(w, forge)}. Nobody can say afterwards who carried it, only that somebody did`, forge);
        if (up) downfall(w, s, d, `${one.name} was unmade, and everything that had been put into it went with it`);
        return '';
      },
    });
  }
  if (up) {
    const p = w.pol[s.realm];
    out.push(
      {
        key: 'darken',
        name: `Give ${d.name} strength`,
        says: `Twenty parts of a hundred more. The armies of ${P(p)} fight better, and those who lean its way lean further`,
        does: () => {
          s.might = clamp(s.might + 20, 1, 100);
          s.peak = Math.max(s.peak, s.might);
          said(w, s, 2, `The ground hums near ${nearCity(w, p.cap)}, and ${P(p)} is stronger in the morning than it was in the evening`, p.cap);
          return '';
        },
      },
      {
        key: 'lighten',
        name: `Take strength from ${d.name}`,
        says: 'Twenty parts of a hundred less. It grows back, slowly',
        does: () => {
          s.might = clamp(s.might - 20, 1, 100);
          said(w, s, 2, `A clear night over ${nearCity(w, p.cap)}, with stars in it. The captains of ${P(p)} do not like it at all`, p.cap);
          return '';
        },
      },
    );
  } else {
    out.push({
      key: 'again',
      name: 'Let the shadow come back',
      says: `${d.name} finds a new seat. He begins with little, and everything that made him strong the first time still works`,
      ask: 'Which realm does he take',
      picks: realmPicks(w),
      does: (_, id) => {
        s.fell = undefined;
        s.end = undefined;
        s.realm = id;
        s.might = 25;
        const p = w.pol[id];
        p.ruler.name = d.name;
        p.ruler.from = w.year;
        p.legit = clamp(p.legit + 0.3);
        said(w, s, 3, `A stranger offers advice to the court of ${P(p)}. It is very good advice. Within the year he sits on the throne, and somebody old remembers the name ${d.name}`, p.cap);
        return '';
      },
    });
  }
  if ((s.held ?? 0) <= w.year) {
    out.push({
      key: 'stay',
      name: 'Keep the ships in the harbour',
      says: `No elf sails for ${STAY} years`,
      does: () => {
        s.held = w.year + STAY;
        const haven = cellAt(w.m, packOf(w.cfg)!.land, d.haven);
        said(w, s, 1, `The wind at ${nearCity(w, haven)} turns to the west and stays there. The ships cannot leave, and the elves unpack`, haven);
        return '';
      },
    });
  }
  return out;
}
/** What the page of the world says about it. */
export function shadowPage(w: World): Page[] {
  const s = w.fiction?.shadow;
  const d = packOf(w.cfg)?.shadow;
  if (!s || !d) return [];
  const where = (id: number) => (id && !w.pol[id].died ? `Kept in ${P(w.pol[id])}` : 'Nobody knows where');
  const friends = w.alive.filter(id => id !== s.realm && serves(w, s, id)).map(id => P(w.pol[id]));
  return [
    {
      name: 'The shadow',
      bar: s.fell
        ? undefined
        : {
            of: s.might / 100,
            says: `${d.name} has ${Math.round(s.might)} parts of a hundred of his strength`,
          },
      rows: [
        s.fell
          ? [d.name, `Ended in year ${s.fell}. ${s.end}`]
          : [
              d.name,
              `Grows while ${P(w.pol[s.realm])} stands, and faster the more land it holds. War wears him down`,
            ],
        ['Who marches with him', friends.length ? friends.join(', ') : 'Nobody at the moment'],
        ['Elves who have sailed', thousands(Math.round(s.sailed))],
      ],
      log: s.told.slice(-12),
    },
    {
      name: 'The rings of power',
      rows: s.rings.map(r => [
        r.name,
        `${r.gives}. ${r.gone ? `Destroyed in year ${r.gone}` : r.kind === 'three' && s.fell ? 'It is only a ring now' : where(r.holder)}`,
      ]),
    },
  ];
}
