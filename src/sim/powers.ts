// What a god can do. Powers bend one law in one place and let the rest of the world react.
import { reply } from './pacts';
import { clamp, sq } from './dmath';
import { chance, hash, pick } from './rng';
import { setLaw } from './laws';
import { raise } from './wonders';
import { C, F, P, V, addCul, addRel, cellsOf, ev, index, know, learn } from './core';
import { disk, invent, nearCity, plague, prophet, quake } from './land';
import { addCity, blank, civilWar, closeReign, crown, life, newRuler, relOf, revolt, take } from './realm';
import { peace, war } from './war';
import { NT, TECHS, canLearn, has } from './tech';
import type { World } from './types';

export type PowerKey = 'bless' | 'drought' | 'plague' | 'heal' | 'quake' | 'volcano' | 'meteor' | 'inspire' | 'prophet' | 'convert' | 'settle' | 'calm' | 'discord' | 'revolt' | 'smite' | 'anoint' | 'madden' | 'heir' | 'hatred' | 'peace' | 'marry' | 'crown' | 'grant' | 'gold' | 'schism' | 'shrine' | 'holywar';
export interface Power { key: PowerKey; name: string; group: 'Land' | 'People' | 'Rulers' | 'Realms'; target: 'cell' | 'realm' | 'pair' | 'brush'; cost: number; r?: number; note: string; hint: string }
export const POWERS: Power[] = [
  { key: 'bless', name: 'Bless harvest', group: 'Land', target: 'cell', cost: 2, r: 6, note: 'Fat years. More food, more people, less anger.', hint: 'Pick a land to bless' },
  { key: 'drought', name: 'Withhold rain', group: 'Land', target: 'cell', cost: 3, r: 7, note: 'Hunger for a decade. The hungry move or revolt.', hint: 'Pick a land to dry out' },
  { key: 'quake', name: 'Earthquake', group: 'Land', target: 'cell', cost: 4, r: 4, note: 'Levels towns and roads.', hint: 'Pick the epicentre' },
  { key: 'volcano', name: 'Volcano', group: 'Land', target: 'cell', cost: 7, r: 6, note: 'Kills the slopes and cools the whole world.', hint: 'Pick a mountain to open' },
  { key: 'meteor', name: 'Falling star', group: 'Land', target: 'cell', cost: 12, r: 4, note: 'Nothing is left. Not a subtle sign.', hint: 'Pick where it falls' },
  { key: 'plague', name: 'Plague', group: 'People', target: 'cell', cost: 6, note: 'Spreads on foot and by ship, wherever people meet.', hint: 'Pick where the first one falls ill' },
  { key: 'heal', name: 'Heal', group: 'People', target: 'cell', cost: 2, r: 8, note: 'Ends sickness here and guards against its return.', hint: 'Pick a land to heal' },
  { key: 'inspire', name: 'Inspire a genius', group: 'People', target: 'cell', cost: 4, note: 'Someone here learns something new.', hint: 'Pick where the genius is born' },
  { key: 'prophet', name: 'Send a prophet', group: 'People', target: 'cell', cost: 6, note: 'A new faith begins here, and it is zealous.', hint: 'Pick where the prophet preaches' },
  { key: 'convert', name: 'Turn hearts', group: 'People', target: 'cell', cost: 3, r: 4, note: "The realm's own faith wins over the people here.", hint: 'Pick a land to convert' },
  { key: 'shrine', name: 'Raise a great temple', group: 'People', target: 'cell', cost: 14, r: 6, note: 'Built overnight. It spreads its faith for as long as it stands.', hint: 'Pick a land with a city in it' },
  { key: 'settle', name: 'Great migration', group: 'People', target: 'cell', cost: 3, r: 4, note: 'Multiplies the people here until they spill over.', hint: 'Pick a people to multiply' },
  { key: 'calm', name: 'Calm', group: 'People', target: 'cell', cost: 2, r: 6, note: 'Anger drains away.', hint: 'Pick a land to calm' },
  { key: 'discord', name: 'Sow discord', group: 'People', target: 'cell', cost: 3, r: 6, note: 'Old slights are remembered.', hint: 'Pick a land to trouble' },
  { key: 'smite', name: 'Smite the ruler', group: 'Rulers', target: 'realm', cost: 4, note: 'Dead at once. Who inherits is not your choice.', hint: 'Pick a realm' },
  { key: 'anoint', name: 'Anoint a hero', group: 'Rulers', target: 'realm', cost: 6, note: 'The ruler becomes brilliant, brave and hungry.', hint: 'Pick a realm' },
  { key: 'madden', name: 'Send madness', group: 'Rulers', target: 'realm', cost: 4, note: 'The ruler hears voices. They are yours.', hint: 'Pick a realm' },
  { key: 'heir', name: 'Grant heirs', group: 'Rulers', target: 'realm', cost: 1, note: 'A full nursery makes a safe succession.', hint: 'Pick a realm' },
  { key: 'marry', name: 'Arrange a marriage', group: 'Rulers', target: 'pair', cost: 3, note: 'Two houses joined. If one dies out, the other inherits.', hint: 'Pick two realms' },
  { key: 'hatred', name: 'Kindle hatred', group: 'Realms', target: 'pair', cost: 5, note: 'The first realm goes to war with the second.', hint: 'Pick the attacker, then the target' },
  { key: 'holywar', name: 'Call a holy war', group: 'Realms', target: 'realm', cost: 18, note: 'Every neighbour of another shared faith marches on this realm.', hint: 'Pick the realm that must fall' },
  { key: 'peace', name: 'Impose peace', group: 'Realms', target: 'realm', cost: 4, note: "Ends the realm's wars. Land taken stays taken.", hint: 'Pick a realm at war' },
  { key: 'gold', name: 'Rain gold', group: 'Realms', target: 'realm', cost: 3, note: 'A generation of hired swords, and money left for wonders.', hint: 'Pick a realm' },
  { key: 'revolt', name: 'Raise the banner', group: 'Realms', target: 'cell', cost: 7, note: 'The people here rise and declare their own realm.', hint: 'Pick a province to rise' },
  { key: 'schism', name: 'Split the crown', group: 'Realms', target: 'realm', cost: 8, note: 'A rival claimant takes half the realm.', hint: 'Pick a realm' },
  { key: 'crown', name: 'Found a realm', group: 'Realms', target: 'cell', cost: 5, note: 'A new state appears here, on wild or owned land.', hint: 'Pick a place for the capital' },
  { key: 'grant', name: 'Redraw borders', group: 'Realms', target: 'brush', cost: 6, r: 2.4, note: 'Paint land for the realm you started from.', hint: 'Press inside a realm and drag outward' },
];
export const PW = Object.fromEntries(POWERS.map(p => [p.key, p])) as Record<PowerKey, Power>;
/** `luck` is not a power: it makes chance fall differently from that year on. */
export interface Act { y: number; k: PowerKey | 'luck' | 'law' | 'pact'; c: number; a?: number; b?: number }

/** Returns an empty string on success, or the reason it could not be done. */
export function act(w: World, x: Act): string {
  if (x.k === 'law') return setLaw(w, x.c); if (x.k === 'pact') return reply(w, x.c);
  if (x.k === 'luck') { w.rng = hash(w.rng, x.c) | 0; return ''; }
  index(w); const m = w.m, i = x.c, r = PW[x.k].r ?? 0; if (i >= 0 && !m.land[i]) return 'That is open sea. Pick a place on land.';
  const p = x.a ? w.pol[x.a] : i >= 0 && w.own[i] ? w.pol[w.own[i]] : null; if (PW[x.k].target !== 'cell' && (!p || p.died)) return 'No realm rules there. Pick land inside a border.';
  const say = (s: string, c = i, lv = 2) => ev(w, 'god', w.pan && w.pan.by > 1 ? Math.min(2, lv) : lv, w.pan?.by ? `${w.pan.gods[w.pan.by - 1]?.name ?? 'A god'}: ${s}` : s, c); const at = i >= 0 ? nearCity(w, i) : '';
  switch (x.k) {
    case 'bless': disk(w, i, r, (j, f) => { w.boon[j] = Math.max(w.boon[j], 1 + 1.8 * f); w.dev[j] = clamp(w.dev[j] + 0.12 * f); w.pop[j] *= 1 + 0.06 * f; w.unrest[j] *= 1 - 0.5 * f; if (w.city[j]) w.cities[w.city[j]].pop *= 1 + 0.1 * f; }); say(`Heaven smiles on ${at}. The granaries overflow`); break;
    case 'drought': disk(w, i, r, (j, f) => { w.boon[j] *= 1 - 0.8 * f; }); say(`The rain stops falling around ${at}`); break;
    case 'plague': w.immu[i] = 0; disk(w, i, 2.2, j => { w.immu[j] = 0; w.plag[j] = 1; }); plague(w, i); say(`A shadow passes over ${at}`, i, 1); break;
    case 'heal': disk(w, i, r, j => { w.plag[j] = 0; w.immu[j] = 1; }); say(`The sick of ${at} rise from their beds`); break;
    case 'quake': say(`Heaven strikes the ground at ${at}`, i, 1); quake(w, i, false); break;
    case 'volcano': say(`A mountain wakes near ${at}`, i, 1); quake(w, i, true); break;
    case 'meteor': disk(w, i, r, (j, f) => { w.pop[j] *= 1 - 0.95 * f; w.dev[j] *= 1 - f; w.boon[j] *= 1 - 0.8 * f; w.unrest[j] = clamp(w.unrest[j] + 0.3); if (w.city[j]) w.cities[w.city[j]].pop *= 1 - 0.95 * f; }); say(`A star falls on ${at}. The sky burns for three days`, i, 3); break;
    case 'inspire': { const before = [w.k0[i], w.k1[i]]; for (let k = 0; k < 40 && w.k0[i] === before[0] && w.k1[i] === before[1]; k++) invent(w, i, 9); if (w.k0[i] === before[0] && w.k1[i] === before[1]) { const o: number[] = []; for (let t = 0; t < NT; t++) if (!has(w.k0[i], w.k1[i], t) && canLearn(w.k0[i], w.k1[i], t)) o.push(t); if (!o.length) return 'These people already know everything there is to know.'; learn(w, i, o[0]); }
      for (let t = 0; t < NT; t++) if (know(w, i, t) && !has(before[0], before[1], t)) { disk(w, i, 3, j => { if (canLearn(w.k0[j], w.k1[j], t)) learn(w, j, t); }); say(`A genius is born near ${at}, and gives the ${C(w.cultures[w.cul[i]])} ${TECHS[t].name.toLowerCase()}`); } break; }
    case 'prophet': prophet(w, i, true); break;
    case 'convert': { const f = w.pan?.by ? w.pan.gods[w.pan.by - 1].rel : p && !w.religions[p.rel].folk ? p.rel : w.rel2[i] || (p ? p.rel : 0); if (!f) return 'There is no other faith here to turn to.'; disk(w, i, r, (j, q) => addRel(w, j, f, 0.75 * q + 0.1)); say(`The people of ${at} dream the same dream, and wake believing in ${F(w.religions[f])}`); break; }
    case 'settle': disk(w, i, r, (j, f) => { if (w.cul[j] === w.cul[i]) w.pop[j] *= 1 + 1.2 * f; else addCul(w, j, w.cul[i], 0.4 * f); }); say(`The ${C(w.cultures[w.cul[i]])} multiply and set out from ${at}`); break;
    case 'calm': disk(w, i, r, (j, f) => { w.unrest[j] *= 1 - 0.95 * f; }); say(`A strange calm settles over ${at}`); break;
    case 'discord': disk(w, i, r, (j, f) => { w.unrest[j] = clamp(w.unrest[j] + 0.75 * f); w.asab[j] = clamp(w.asab[j] - 0.2 * f, 0.05, 1); }); if (p) p.legit = clamp(p.legit - 0.2, 0.02, 1); say(`Whispers spread through ${at}: why should we obey?`); break;
    case 'smite': say(`Lightning finds ${p!.ruler.name} of ${P(p!)} under a clear sky`, p!.cap); life(w, p!, true); if (!p!.died) p!.legit = clamp(p!.legit - 0.2, 0.02, 1); break;
    case 'anoint': { const q = p!.ruler; q.blessed = true; q.great = true; q.at = p!.cells; q.mad = false; q.mart = Math.max(q.mart, 0.95); q.stew = Math.max(q.stew, 0.9); q.amb = Math.max(q.amb, 0.95); q.born = Math.max(q.born, w.year - 30); q.kids = Math.max(1, q.kids); p!.legit = 1; p!.rot *= 0.4; p!.exhaust = 0; for (const j of cellsOf(p!.id)) w.asab[j] = clamp(w.asab[j] + 0.15, 0, 0.95); say(`Light rests on ${q.name} of ${P(p!)}. Everyone at court saw it`, p!.cap); break; }
    case 'madden': { const q = p!.ruler; q.mad = true; q.stew = 0.05; q.dipl = 0.05; q.amb = 0.9; p!.legit = clamp(p!.legit - 0.35, 0.02, 1); p!.rot = clamp(p!.rot + 0.3); say(`${q.name} of ${P(p!)} begins talking to someone nobody else can see`, p!.cap); break; }
    case 'heir': p!.ruler.kids += 3; say(`Bells ring in ${P(p!)}. Triplets`, p!.cap, 1); break;
    case 'marry': { const q = w.pol[x.b!]; if (!q || q.died || q.id === p!.id) return 'A marriage needs two different realms.'; for (const [a, b] of [[p!, q], [q, p!]]) { const z = relOf(a, b.id); z.tie = true; z.gr = 0; z.op = Math.max(z.op, 0.4); } say(`A dream sends ${p!.ruler.name} of ${P(p!)} courting at the gates of ${P(q)}`, p!.cap); break; }
    case 'hatred': { const q = w.pol[x.b!]; if (!q || q.died || q.id === p!.id) return 'A war needs two different realms.'; relOf(p!, q.id).truce = 0; p!.exhaust = Math.min(p!.exhaust, 0.2); if (!war(w, p!, q, 'curse')) return 'They are already at war.'; break; }
    case 'peace': { const ws = w.active.filter(q => w.wars[q].a.includes(p!.id) || w.wars[q].d.includes(p!.id)); if (!ws.length) return `${p!.name} is not at war.`; for (const q of ws) { const W = w.wars[q]; peace(w, W, W.takenA > W.takenD ? 'a' : W.takenD > W.takenA ? 'd' : '', ''); } say(`Every sword in ${P(p!)} rusts in one night`, p!.cap); break; }
    case 'shrine': { let c = 0, bd = 40; for (const t of w.cities) if (t && !t.dead) { const d = sq(m.sx[t.cell] - m.sx[i]) + sq(m.sy[t.cell] - m.sy[i]); if (d < bd) { bd = d; c = t.id; } } if (!c) return 'A temple needs a city. Pick a place near one.'; const f = w.pan?.by ? w.pan.gods[w.pan.by - 1].rel : p && !w.religions[p.rel].folk ? p.rel : w.rel[i], t = w.cities[c], nm = raise(w, t, 'temple', f); if (!nm) return `${t.name} has no room for another wonder.`; disk(w, t.cell, r, (j, q) => addRel(w, j, f, 0.35 * q)); say(`In one night the ${nm} rises in ${V(t)}, and every door in it opens for ${F(w.religions[f])}`, t.cell); break; }
    case 'holywar': { const near = [...p!.relto].map(([q]) => w.pol[q]).filter(q => !q.died && q.rel !== p!.rel && !w.religions[q.rel].folk && p!.relto.get(q.id)!.border > 0.5), tally = new Map<number, number>(); for (const q of near) tally.set(q.rel, (tally.get(q.rel) ?? 0) + q.mil); const by = w.pan?.by ?? 0; const f = [...tally].filter(([z]) => !by || w.pan!.of[z] === by).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0]; if (!f) return by ? `No realm of your faith borders ${p!.name}.` : `No neighbour of ${p!.name} follows another great faith.`;
      let n = 0; for (const q of near.sort((a, b) => a.id - b.id)) if (q.rel === f) { const z = relOf(q, p!.id); z.truce = 0; z.ally = false; q.exhaust = Math.min(q.exhaust, 0.1); q.legit = clamp(q.legit + 0.1); if (war(w, q, p!, 'faith')) n++; } if (!n) return `They are already at war with ${p!.name}.`; w.religions[f].zeal = clamp(w.religions[f].zeal + 0.15); say(`${F(w.religions[f])} calls for ${P(p!)} to fall. ${n === 1 ? 'One realm answers' : `${n} realms answer`}`, p!.cap, 3); break; }
    case 'gold': p!.gold += 60 + p!.income * 20; p!.hired = w.year + 25; p!.legit = clamp(p!.legit + 0.2); p!.exhaust *= 0.5; say(`Gold is found under the palace of ${P(p!)}`, p!.cap, 1); break;
    case 'revolt': if (!p) return 'No one rules here, so there is no one to rise against.'; if (i === p.cap) return 'The capital will not rise against itself. Pick a province.'; disk(w, i, 5, (j, f) => { if (w.own[j] === p.id && w.cul[j] === w.cul[i]) w.unrest[j] = Math.max(w.unrest[j], 0.45 + 0.4 * f); }); { const n = w.pol.length; revolt(w, p, cellsOf(p.id), i); if (w.pol.length === n) return 'Too few people here to raise a banner. Pick a wider land.'; } break;
    case 'schism': { const n = w.pol.length; civilWar(w, p!, p!.ruler.name); if (w.pol.length === n) return `${p!.name} is too small to split.`; break; }
    case 'crown': { if (p && p.cap === i) return 'That is already a capital.'; if (!w.city[i]) addCity(w, i, w.pol.length); const cu = w.cultures[w.cul[i]], ct = w.cities[w.city[i]], n = blank(w, cu.id, w.rel[i], i, 'kingdom', ct.name, 0, 'Founded by the will of heaven'); disk(w, i, 3, j => { if (!w.own[j] || w.pol[w.own[j]].cap !== j) { take(w, n, j, i); w.asab[j] = 0.75; w.pop[j] = Math.max(w.pop[j], 3); } }); w.dist[i] = 0; n.cells = 9; n.legit = 0.9; say(`${n.ruler.name} finds a crown in a riverbed. ${P(n)} is born at ${at}`); break; }
    case 'grant': { let n = 0; disk(w, i, r, j => { if (w.own[j] !== p!.id && !(w.own[j] && w.pol[w.own[j]].cap === j)) { let from: number | undefined; for (let d = 0; d < 8; d++) { const q = m.nb[j * 8 + d]; if (q >= 0 && w.own[q] === p!.id) from = q; } take(w, p!, j, from); if (from === undefined) w.dist[j] = 5; n++; } }); if (n && chance(w, 0.12)) say(`Boundary stones walk in the night, always in favour of ${P(p!)}`, i, 1); break; }
  }
  index(w); void closeReign; void crown; void newRuler; void pick; return '';
}
