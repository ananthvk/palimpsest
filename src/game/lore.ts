// What a people says and sings. Proverbs come only from things that happened to them or their ancestors. The song is
// written in their own language, with that language's own word order, and is about one real thing they remember.
import { hash, hash01 } from '../sim/rng';
import { P } from '../sim/core';
import { cap, word, wordFor, type Concept } from '../sim/language';
import type { World } from '../sim/types';

export interface Lore {
  sayings: { s: string; m: string }[];
  song: { about: string; order: string; lines: [string, string][] } | null;
}
const tag = (k: string, id: number, n: string) => `[[${k}${id}|${n}]]`;
/** A people and everyone it descends from, with how far back each one is. */
function line(w: World, c: number): Map<number, number> {
  const o = new Map([[c, 0]]);
  const q = [c];
  while (q.length) {
    const i = q.shift()!;
    const d = o.get(i)!;
    if (d < 5) {
      for (const p of w.cultures[i]?.parents ?? []) {
        if (!o.has(p)) {
          o.set(p, d + 1);
          q.push(p);
        }
      }
    }
  }
  return o;
}
interface Said {
  key: number;
  v: number;
  kind: string;
  s: string;
  m: string;
}
function sayings(w: World, c: number, kin: Map<number, number>): Said[] {
  const o: Said[] = [];
  const add = (kind: string, id: number, v: number, s: string, m: string) => {
    const h = hash01(c * 31 + kind.length, id, 77);
    o.push({ key: h, v: v * (0.35 + h), kind, s, m });
  };
  const one = <T>(id: number, a: T[]) => a[hash(id, c, 5) % a.length];
  const far = (cu: number) => 1 / (1 + 0.5 * (kin.get(cu) ?? 9));
  const born = w.cultures[c].born;
  for (const p of w.pol) {
    if (!p || !kin.has(p.cul) || (kin.get(p.cul)! && p.born > born)) continue;
    const f = far(p.cul);
    const age = (p.died || w.year) - p.born;
    if (p.died && age <= 6 && p.peak > 8) {
      add(
        'brief',
        p.id,
        2 * f,
        one(p.id, [
          `${p.stem} was also founded forever`,
          `First plant, then crown, not like ${p.stem}`,
          `Loud as the first day of ${p.stem}`,
          `Do not carve it in stone, ${p.stem} did`,
          `Even ${p.stem} had a flag`,
        ]),
        `Do not celebrate early. ${P(p)} lasted ${age || 'less than one'} ${age === 1 || !age ? 'year' : 'years'}`,
      );
    }
    if (p.died && p.peak > 200) {
      add(
        'back',
        p.id,
        3.4 * f,
        one(p.id, [
          `When ${p.stem} comes back`,
          `I will pay you in ${p.stem} silver`,
          `Tell it to the gates of ${p.stem}`,
          `My uncle still has a job in ${p.stem}`,
          `Keep the receipt, ${p.stem} may refund you`,
          `The day the soldiers of ${p.stem} get paid`,
        ]),
        `Never. ${P(p)} fell in year ${p.died}`,
      );
    }
    if (p.died && age > 380) {
      add(
        'long',
        p.id,
        2.6 * f,
        one(p.id, [
          `${p.stem} was young once too`,
          `${p.stem} was not built before lunch`,
          `Even ${p.stem} began with one goat`,
        ]),
        `Said to the impatient. ${P(p)} stood for ${age} years`,
      );
    }
    if (p.capY && p.died && p.end.length && p.peak > 60 && age > 60) {
      add(
        'sat',
        p.id,
        0.9 * f,
        `He eats like a tax collector of ${p.stem}`,
        `Quickly, and from other people's plates. ${P(p)} is gone, but the memory is fresh`,
      );
    }
    for (const r of p.reigns) {
      const n = `${r.name}${r.ep ? ` ${r.ep}` : ''}`;
      const L = r.to - r.from;
      const k = p.id * 997 + r.from;
      if (r.how === 'choked at a feast') {
        add(
          'eat',
          k,
          1.5 * f,
          one(k, [
            `Chew, and remember ${r.name}`,
            `Hungry as ${r.name}, wise as ${r.name}`,
            `${r.name} also said one more bite`,
          ]),
          `Slow down. ${n} of ${P(p)} choked at a feast in year ${r.to}`,
        );
      }
      if (r.how === 'poisoned by a mushroom, or a cousin') {
        add(
          'mush',
          k,
          1.6 * f,
          one(k, [
            `Smile at your cousin and smell the mushrooms`,
            `${r.name}'s cousin was a very good cook`,
            `Let ${r.name} taste it first`,
          ]),
          `How ${n} of ${P(p)} died in year ${r.to}, no one ever agreed`,
        );
      }
      if (r.how === 'struck down by heaven') {
        add(
          'sky',
          k,
          3 * f,
          `Clear sky, said ${r.name}`,
          `Luck runs out. Lightning found ${n} of ${P(p)} in year ${r.to}`,
        );
      }
      if (r.how === 'drowned crossing a river') {
        add(
          'ford',
          k,
          2 * f,
          `${r.name} also knew how deep it was`,
          `Ask before you cross. ${n} drowned in year ${r.to}`,
        );
      }
      if (L >= 52) {
        add(
          'old',
          k,
          1.8 * f,
          one(k, [`Older than ${r.name}'s chair`, `Wait for it, like ${r.name}'s heir`]),
          `Said of anything that will not end. ${n} ruled ${P(p)} for ${L} years`,
        );
      }
      if (L < 1 && r.crown) {
        add('short', k, 1.4 * f, `A reign like ${r.name}'s`, `Something over before the soup is served`);
      }
      if (/Great/.test(r.ep) && L > 15) {
        add(
          'great',
          k,
          1.1 * f,
          `Not every ${r.name} is great`,
          `A name is not a promise. ${n} ruled ${P(p)} until year ${r.to}`,
        );
      }
    }
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.cul !== c) continue;
    for (const [q, r] of p.relto) {
      const x = w.pol[q];
      if (x.died || x.cul === c || r.gr < 0.45) continue;
      add(
        'foe',
        q,
        2.6 * r.gr,
        one(q, [
          `A ${x.stem} handshake`,
          `Friendly as a dog from ${x.stem}`,
          `Count your fingers, he is from ${x.stem}`,
        ]),
        `Trust no one who smiles that much. ${P(p)} and ${P(x)} have not forgiven each other`,
      );
    }
  }
  for (const t of w.cities) {
    if (!t || (!kin.has(w.pol[t.by]?.cul ?? -1) && !(w.cul[t.cell] === c))) continue;
    const n = tag('t', t.id, t.name);
    if (t.dead && t.peak > 12) {
      add(
        'ruin',
        t.id,
        3,
        one(t.id, [`The market in ${n} is quiet today`, `Meet me in ${n}`]),
        `Said to someone who is not wanted. No one has lived there since year ${t.dead}`,
      );
    }
    if (!t.dead && t.past.length > 1) {
      add(
        'names',
        t.id,
        1.8,
        `Call it ${t.past[t.past.length - 1].name}, call it ${t.name}, the rent is the same`,
        `Rulers change. ${n} has had ${t.past.length + 1} names`,
      );
    }
    for (const q of t.wonders) {
      if (q.gone) {
        add(
          'fell',
          t.id * 7 + q.y,
          3,
          one(t.id, [
            `As solid as the ${q.name}`,
            `Built to last, like the ${q.name}`,
            `I would bet the ${q.name} on it`,
          ]),
          `Not solid at all. It was ${q.fate} in year ${q.gone}`,
        );
      }
    }
  }
  for (const x of w.wars) {
    if (!x || !x.to) continue;
    const L = x.to - x.from;
    if (
      L < 25 ||
      ![...x.a, ...x.d].some(i => kin.has(w.pol[i]?.cul) && (kin.get(w.pol[i].cul) === 0 || x.from < born))
    ) {
      continue;
    }
    add(
      'war',
      x.id,
      1.6 + L / 60,
      one(x.id, [
        `We will settle this by the end of the ${x.name}`,
        `Shorter than the ${x.name}, longer than I wanted`,
      ]),
      `Said of weddings and lawsuits. That war went on for ${L} years`,
    );
  }
  return o;
}
const ADJ: Concept[] = ['old', 'great', 'white', 'red', 'black', 'new'];
const NOUN: Concept[] = [
  'river',
  'hill',
  'stone',
  'forest',
  'sea',
  'sun',
  'moon',
  'fire',
  'mother',
  'horse',
  'wolf',
  'star',
  'wind',
  'winter',
  'oak',
  'eagle',
  'temple',
  'bridge',
];
const VERB: [string, string][] = [
  ['remembers', 'remembered'],
  ['waits for', 'waited for'],
  ['carries', 'carried'],
  ['sings to', 'sang to'],
  ['does not forget', 'did not forget'],
  ['sleeps beside', 'slept beside'],
  ['follows', 'followed'],
  ['calls to', 'called to'],
];
const ORDER = ['The verb comes last', 'The verb comes in the middle', 'The verb comes first'];
function song(w: World, c: number, kin: Map<number, number>): Lore['song'] {
  const L = w.cultures[c].lang;
  const born = w.cultures[c].born;
  const R = (k: number) => hash01(c, k, 404);
  const pk = <T>(a: readonly T[], k: number) => a[Math.floor(R(k) * a.length)];
  let best: { n: string; about: string; v: number; what: 'ruler' | 'city' | 'realm' } | null = null;
  const offer = (v: number, n: string, what: 'ruler' | 'city' | 'realm', about: string) => {
    if (!best || v > best.v) best = { n, about, v, what };
  };
  for (const p of w.pol) {
    if (!p || !kin.has(p.cul) || (kin.get(p.cul)! && p.born > born)) continue;
    const f = 1 / (1 + 0.3 * kin.get(p.cul)!);
    if (p.died && p.peak > 120) {
      offer(f * Math.sqrt(p.peak) * 1.1, p.stem, 'realm', `${P(p)}, which fell in year ${p.died}`);
    }
    for (const r of p.reigns) {
      if (/^fell in battle/.test(r.how) || /Great/.test(r.ep)) {
        offer(
          f *
            (/^fell in battle/.test(r.how) ? 13 : 10) *
            Math.sqrt(1 + (r.to - r.from) / 20) *
            (p.peak > 60 ? 1 : 0.5),
          r.name,
          'ruler',
          `${r.name}${r.ep ? ` ${r.ep}` : ''} of ${P(p)}, who ${/^fell in battle/.test(r.how) ? 'fell in battle' : 'died'} in year ${r.to}`,
        );
      }
    }
  }
  for (const t of w.cities) {
    if (t?.dead && t.peak > 10 && kin.has(w.pol[t.by]?.cul ?? -1)) {
      offer(Math.sqrt(t.peak) * 3, t.name, 'city', `${tag('t', t.id, t.name)}, empty since year ${t.dead}`);
    }
  }
  if (!best) {
    for (const t of w.cities) {
      if (t && !t.dead && w.cul[t.cell] === c) {
        offer(t.pop, t.name, 'city', `${tag('t', t.id, t.name)}, sung by those who left it`);
      }
    }
  }
  if (!best) return null;
  const b = best as { n: string; about: string; what: 'ruler' | 'city' | 'realm' };
  const who = b.n;
  const W = (k: Concept) => wordFor(w.langs, L, k);
  const fn = (k: number) => word(w.langs, L, 1200 + k, 1);
  const vb = (k: number) => word(w.langs, L, 1300 + k);
  const after = hash01(w.langs[L].seed, 1) < 0.5;
  const ord = Math.floor(hash01(w.langs[L].seed, 2) * 3);
  const art = hash01(w.langs[L].seed, 3) < 0.45 ? fn(1) : '';
  const np = (a: Concept | null, n: Concept) =>
    [art, ...(a ? (after ? [W(n), W(a)] : [W(a), W(n)]) : [W(n)])].filter(Boolean).join(' ');
  const clause = (s: string, v: string, o: string) =>
    (ord === 0 ? [s, o, v] : ord === 1 ? [s, v, o] : [v, s, o]).join(' ');
  const up = (s: string) => s[0].toUpperCase() + s.slice(1);
  const n: Concept[] = [];
  for (let k = 0; n.length < 5 && k < 60; k++) {
    const q = pk(NOUN, 10 + k);
    if (!n.includes(q)) n.push(q);
  }
  const v = [0, 1, 2].map(k => Math.floor(hash01(c, 90, k) * VERB.length));
  if (v[1] === v[0]) v[1] = (v[1] + 3) % VERB.length;
  const a = pk(ADJ, 80);
  const verse: [string, string][] = [
    [up(clause(np(a, n[0]), vb(v[0]), who)), `The ${a} ${n[0]} ${VERB[v[0]][0]} ${who}`],
    [up(clause(np(null, n[1]), vb(v[1]), np(null, n[2]))), `The ${n[1]} ${VERB[v[1]][0]} the ${n[2]}`],
  ];
  const refrain: [string, string] = [
    `${cap(fn(4))} ${who}, ${fn(4)} ${who}? ${up(clause(np(null, n[3]), vb(20), fn(6)))}`,
    `Where is ${who}, where is ${who}? The ${n[3]} knows it`,
  ];
  const last: [string, string] =
    b.what === 'ruler'
      ? [`${up(np(null, 'king'))} ${fn(7)}, ${np(null, n[4])} ${fn(8)}`, `Kings go, the ${n[4]} stays`]
      : [`${up(np(null, 'stone'))} ${fn(7)}, ${np(null, 'wind')} ${fn(8)}`, 'Stones go, the wind stays'];
  return {
    about: b.about,
    order: `${ORDER[ord]}, and ${after ? `"${a} ${n[0]}" is said "${n[0]} ${a}"` : 'describing words go before the thing they describe'}`,
    lines: [...verse, refrain, last],
  };
}
export function lore(w: World, c: number): Lore {
  const kin = line(w, c);
  const all = sayings(w, c, kin).sort((a, b) => b.v - a.v || b.key - a.key);
  const out: Said[] = [];
  for (const x of all) if (out.length < 4 && !out.some(y => y.kind === x.kind)) out.push(x);
  return {
    sayings: out.map(({ s, m }) => ({ s, m: m.replace(/\. the /g, '. The ') })),
    song: song(w, c, kin),
  };
}
