// Writing systems. A sign begins as a picture of something the inventors had a word for, and every surface it was ever
// written on has bent it since (script/bend.ts). A script that passes to another people carries all of that with it, so
// cousins can be seen to be cousins.
import { hash } from '../sim/rng';
import { CONCEPTS } from '../sim/language';
import { sounds, type Kind, type Script, type Step } from '../sim/letters';
import { rulesOf, surfaces, type Rules, type Surface } from '../sim/surfaces';
import type { Nature } from '../sim/nature';
import { bend, closed, fit, lengthOf, mishear, onGrid, type Luck } from './script/bend';
import { ink } from './script/ink';
import { PICTURES, ring, type Pt, type Stroke } from './script/pictures';

export { sounds };
export type { Kind };
export type Dir = 'right' | 'left' | 'down' | 'turning';
export interface Sign {
  a: Stroke[];
  w: number;
}
export interface Hand {
  kind: Kind;
  on: Surface;
  rules: Rules;
  dir: Dir;
  gap: 'space' | 'dot' | 'none';
  /** Whether letters of a word hold hands. */ joined: boolean;
  of: (t: string) => Sign;
  /** What a sign began as a picture of, as an index into CONCEPTS, or the sound whose sign it was made from. */
  root: (t: string) => { pic?: number; like?: string };
  /** What it was written on at each step of its life, and what that did to it. */ steps: Surface[];
  rulesAt: Rules[];
  /** The sign after the first `n` steps of the script's life. 0 is the picture. */
  then: (t: string, n: number) => Sign;
}
export const KIND: Record<Kind, string> = {
  alphabet: 'One sign for each sound',
  consonants: 'Only the hard sounds are written. The reader is expected to know the rest',
  marks: 'Each hard sound is a sign, and the vowel is a mark hung on it',
  syllables: 'One sign for each syllable',
  blocks: 'The sounds of a syllable are packed into one square',
  words: 'One sign for each word. It takes years to learn and nobody admits this',
};
export const DIR: Record<Dir, string> = {
  right: 'Read from left to right',
  left: 'Read from right to left',
  down: 'Read from top to bottom, starting on the right',
  turning: 'Every second line runs backwards, letters and all, so the eye never has to jump',
};
const VOW = ['a', 'e', 'i', 'o', 'u', 'y'];
const isV = (x: string) => VOW.includes(x);
/** Sounds near enough to share a sign, with a stroke added to tell them apart. */
const LIKE: Record<string, string> = {
  b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', v: 'f', f: 'v', z: 's', s: 'z', gh: 'g', kh: 'k', ph: 'p', th: 't',
  sh: 's', ch: 'sh', j: 'ch', q: 'k', c: 'k', x: 'kh', ts: 's', tz: 's', tl: 'l', l: 'r', r: 'l', m: 'n', n: 'm',
  ng: 'n', w: 'v', h: 'kh', Y: 'i', y: 'i', i: 'e', e: 'i', o: 'u', u: 'o', a: 'e',
}; // prettier-ignore
const key = (t: string) => {
  let h = 17;
  for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i);
  return h | 0;
};
const luckOf =
  (a: number, b: number): Luck =>
  q =>
    hash(a, b, q) / 4294967296;

/** Which way the lines run. The tool has an opinion, and later hands seldom change what they were taught. */
function direction(s: Script, steps: Step[], all: Map<string, Surface>): Dir {
  let dir: Dir = 'right';
  steps.forEach((q, i) => {
    const on = all.get(q.on)!;
    const r = hash(s.seed, q.c, 3 + i) / 4294967296;
    if (!i) {
      const some: Dir[] =
        on.kind === 'slips' || on.kind === 'cloth'
          ? ['down', 'down', 'down', 'right']
          : on.tool === 'chisel'
            ? ['left', 'turning', 'turning', 'right']
            : on.tool === 'press' || on.kind === 'leaf'
              ? ['right']
              : on.tool === 'blade'
                ? ['right', 'left', 'turning', 'down']
                : ['right', 'left', 'left', 'down'];
      dir = some[Math.floor(r * some.length)];
    } else if (dir === 'turning' && on.tool !== 'chisel' && on.tool !== 'blade') {
      dir = r < 0.6 ? 'right' : 'left';
    }
    // A leaf or a stave has no room for columns.
    else if (dir === 'down' && (on.kind === 'leaf' || on.kind === 'wood' || on.tool === 'dots')) {
      dir = 'right';
    } else if (q.why === 'taught' && r < 0.08) dir = dir === 'right' ? 'left' : 'right';
  });
  return dir;
}
const made = new WeakMap<Nature, Map<string, Hand>>();
/** The hand a people writes with. Worked out once for each script. */
export function hand(s: Script, n: Nature): Hand {
  const id = `${s.seed}|${s.steps.map(q => `${q.c},${q.on},${q.kind}`).join('|')}`;
  let m = made.get(n);
  if (!m) made.set(n, (m = new Map()));
  let h = m.get(id);
  if (!h) {
    if (m.size > 160) m.clear();
    m.set(id, (h = build(s, n)));
  }
  return h;
}
function build(s: Script, n: Nature): Hand {
  const all = surfaces(n);
  const steps = s.steps;
  const last = steps[steps.length - 1];
  const kind = last.kind;
  const on = all.get(last.on)!;
  const rules: Rules[] = [];
  for (const q of steps) rules.push(rulesOf(all.get(q.on)!, rules[rules.length - 1]?.tool));
  const now = { ...rules[rules.length - 1] };
  // Signs for whole words are crowded, so they are written with a finer point.
  if (kind === 'words' || kind === 'blocks') now.weight *= 0.78;
  const own = luckOf(s.seed, 11);
  const mine = luckOf(s.seed ^ Math.imul(last.c, 7919), 13);
  // Some founders of type keep the feet of the old stone letters, and some leave them off.
  if (now.tool === 'type' && mine(1) < 0.45) Object.assign(now, { serif: 0, contrast: 0.1 });
  const slim = 0.62 + own(6) * 0.32;
  const grid: [number, number] = [2 + Math.floor(own(7) * 2), 3 + Math.floor(own(8) * 2)];
  const pics = new Map(
    s.pics
      .split(',')
      .filter(Boolean)
      .map(q => {
        const at = q.search(/\d/);
        return [q.slice(0, at), +q.slice(at)] as const;
      }),
  );
  /** Follows sounds that share a sign back to one that was a picture. */
  const root = (t: string): { pic?: number; like?: string } => {
    if (pics.has(t)) return { pic: pics.get(t) };
    let q = LIKE[t];
    for (let i = 0; q && i < 6; i++) {
      if (pics.has(q)) return { pic: pics.get(q), like: q };
      q = LIKE[q];
    }
    return {};
  };
  const life = new Map<string, Stroke[][]>();
  /** Every shape a sign has had: the picture, then one for each step. */
  const shapes = (t: string): Stroke[][] => {
    const old = life.get(t);
    if (old) return old;
    const k = key(t);
    const r = luckOf(s.seed ^ k, 23);
    const from = root(t);
    const pic = PICTURES[from.pic ?? Math.floor(r(1) * PICTURES.length)];
    let a =
      own(9) < 0.4 && r(2) < 0.5 ? pic.map(q => ({ ...q, p: q.p.map(([x, y]) => [1 - x, y] as Pt) })) : pic;
    const whole = a;
    if (!('pic' in from) || from.like) a = [...a, tick(r, now.curve > 0.6)];
    if (t.length > 3 && kind === 'words') a = pair(a, PICTURES[Math.floor(r(3) * PICTURES.length)], r(4));
    // Nobody draws a whole horse four times a day.
    const most = steps[0].kind === 'words' ? 5 : 3;
    a = [...a].sort((x, y) => lengthOf(y) - lengthOf(x)).slice(0, most);
    a = onGrid(a, ...grid).filter(q => lengthOf(q) > 0.05);
    const o: Stroke[][] = [fit(whole, 0.95)];
    steps.forEach((q, i) => {
      const luck = luckOf(q.c ^ k, 31 + i);
      if (q.why === 'taught') a = mishear(a, luck);
      const fresh = !i || steps[i - 1].on !== q.on;
      if (fresh) a = bend(fit(a, slim), rules[i], own, luck, q.kind === 'words' ? 2 : 0);
      a = fit(a, slim);
      o.push(a);
    });
    life.set(t, o);
    return o;
  };
  const seen = new Set<string>();
  const last1 = new Map<string, Stroke[]>();
  /** The sign as it is now. Two signs that have worn down to the same shape are told apart by a mark, as clerks do. */
  const base = (t: string): Stroke[] => {
    let a = last1.get(t);
    if (a) return a;
    const l = shapes(t);
    a = l[l.length - 1];
    for (let i = 0; i < 6 && seen.has(look(a)); i++) a = fit([...a, apart(i, now)], slim);
    seen.add(look(a));
    last1.set(t, a);
    return a;
  };
  // The commonest sounds choose first, whatever is drawn first on screen.
  for (const t of [...VOW, ...Object.keys(LIKE)]) base(t);
  const head =
    !['press', 'knot', 'blade', 'dots'].includes(now.tool) && now.level === 'keep' && own(5) < 0.24;
  const bar = (a: Stroke[], w: number): Stroke[] =>
    head && kind !== 'words'
      ? [
          {
            p: [
              [-0.13, 0],
              [w + 0.13, 0],
            ],
            soft: false,
          },
          ...a.map(q => ({ ...q, p: q.p.map(([x, y]) => [x, 0.1 + y * 0.9] as Pt) })),
        ]
      : a;
  const put = (a: Stroke[], x: number, y: number, sx: number, sy: number) =>
    a.map(q => ({ ...q, p: q.p.map(([u, v]) => [x + u * sx, y + v * sy] as Pt) }));
  const sign = (t: string, get: (t: string) => Stroke[]): Sign => {
    if (kind === 'blocks') {
      const q = t.split('.').map(get);
      const k = 0.42 / slim;
      if (q.length === 1) return { a: put(q[0], 0, 0, 0.92 / slim, 1), w: 0.92 };
      if (q.length === 2) return { a: [...put(q[0], 0, 0, k, 1), ...put(q[1], 0.54, 0, k, 1)], w: 0.96 };
      return {
        a: [
          ...put(q[0], 0, 0, k, 0.46),
          ...put(q[1], 0.54, 0, k, 0.46),
          ...put(q[2], 0.05, 0.58, 0.86 / slim, 0.42),
        ],
        w: 0.96,
      };
    }
    if (kind === 'marks' && t.includes('.')) {
      const [c, v] = t.split('.');
      return {
        a: [...bar(get(c), slim), ...vowel(VOW.indexOf(v), slim, Math.floor(own(8) * 6), now)],
        w: slim,
      };
    }
    return { a: bar(get(t), slim), w: slim };
  };
  return {
    kind,
    on,
    rules: now,
    dir: direction(s, steps, all),
    gap:
      last.on === 'print' || last.on === 'screen'
        ? 'space'
        : (['space', 'space', 'dot', 'none'] as const)[Math.floor(own(4) * 4)],
    joined:
      now.run > 0.5 && now.curve > 0.9 && !head && kind !== 'words' && kind !== 'blocks' && mine(2) < 0.45,
    of: t => sign(t, base),
    root,
    steps: steps.map(q => all.get(q.on)!),
    rulesAt: rules,
    then: (t, k) => {
      const l = shapes(t);
      return k >= l.length - 1 ? { a: base(t), w: slim } : { a: l[k], w: k ? slim : 0.95 };
    },
  };
}
/** The extra stroke that makes one sign out of another. */
const tick = (r: Luck, round: boolean): Stroke => {
  const x = r(11) < 0.5 ? 0.1 : 0.9;
  const y = 0.15 + r(12) * 0.7;
  if (round && r(13) < 0.5) return ring(x, y, 0.13);
  return r(14) < 0.5
    ? {
        p: [
          [x - 0.25, y],
          [x + 0.25, y],
        ],
        soft: false,
      }
    : {
        p: [
          [x, y - 0.2],
          [x, y + 0.2],
        ],
        soft: false,
      };
};
/** A sign for a word is two pictures: one for what it means and one for how it sounds. */
function pair(a: Stroke[], b: Stroke[], q: number): Stroke[] {
  const put = (l: Stroke[], x: number, y: number, sx: number, sy: number) =>
    l.slice(0, 3).map(s => ({ ...s, p: s.p.map(([u, v]) => [x + u * sx, y + v * sy] as Pt) }));
  return q < 0.6
    ? [...put(b, 0, 0, 0.42, 1), ...put(a, 0.54, 0, 0.46, 1)]
    : [...put(b, 0, 0, 1, 0.42), ...put(a, 0, 0.54, 1, 0.46)];
}
/** Roughly what a sign looks like, to find two that a tired reader would mix up. */
const look = (a: Stroke[]) =>
  a
    .map(s => {
      const [p, q] = [s.p[0], s.p[s.p.length - 1]].map(v => `${Math.round(v[0] * 3)}${Math.round(v[1] * 3)}`);
      return `${closed(s) ? 'o' : ''}${p < q ? p + q : q + p}${Math.round(lengthOf(s) * 1.5)}`;
    })
    .sort()
    .join();
function apart(i: number, r: Rules): Stroke {
  const [x, y] = (
    [
      [0.5, -0.24],
      [0.95, 0.5],
      [0.5, 1.2],
      [0, 0.5],
      [0.2, -0.24],
      [0.8, 1.2],
    ] as Pt[]
  )[i];
  if (r.ring || r.tool === 'knot') {
    return ring(r.tool === 'knot' ? 0.31 : x, r.tool === 'knot' ? 0.2 + i * 0.13 : y, 0.07);
  }
  return {
    p:
      r.level === 'slant'
        ? [
            [x - 0.09, y - 0.07],
            [x + 0.09, y + 0.07],
          ]
        : [
            [x - 0.09, y],
            [x + 0.09, y],
          ],
    soft: false,
  };
}
/** The vowel marks: above for some, below for others. */
function vowel(i: number, w: number, turn: number, r: Rules): Stroke[] {
  const y = i % 2 ? 1.12 : -0.26;
  const [c, z] = [w / 2, 0.15];
  const all: Stroke[][] = [
    [],
    [
      {
        p: [
          [c - z, y + 0.07],
          [c + z, y + 0.07],
        ],
        soft: false,
      },
    ],
    [
      {
        p: [
          [c, y],
          [c, y + z],
        ],
        soft: false,
      },
    ],
    [
      {
        p: [
          [c - z, y],
          [c, y + z],
          [c + z, y],
        ],
        soft: r.curve > 0.5,
      },
    ],
    [
      {
        p: [
          [c - z, y + z],
          [c + z, y],
        ],
        soft: false,
      },
    ],
    [
      {
        p: [
          [c - z, y],
          [c - z, y + z],
        ],
        soft: false,
      },
      {
        p: [
          [c + z, y],
          [c + z, y + z],
        ],
        soft: false,
      },
    ],
  ];
  const m = all[(i + turn) % 6];
  // Straight marks are dents or cuts. On a leaf they become loops.
  return r.level === 'bend' && m.length
    ? [
        ring(c - (m.length - 1) * z, y + 0.08, 0.07 + 0.015 * (i % 3)),
        ...m.slice(1).map(() => ring(c + z, y + 0.08, 0.07)),
      ]
    : m;
}

/** The signs a word is written with. */
export function spell(h: Hand, word: string): string[] {
  const a = sounds(word);
  if (!a.length) return [];
  if (h.kind === 'alphabet') return a;
  if (h.kind === 'consonants') return a.filter((x, i) => !isV(x) || i === 0);
  if (h.kind === 'words') return [a.join('')];
  const o: string[] = [];
  for (let i = 0; i < a.length; i++) {
    const [x, y, z, zz] = [a[i], a[i + 1], a[i + 2], a[i + 3]];
    if (isV(x) || !y || !isV(y)) {
      o.push(x);
    } else if (h.kind === 'syllables') {
      o.push(x + y);
      i++;
    } else if (h.kind === 'blocks' && z && !isV(z) && !(zz && isV(zz))) {
      o.push(`${x}.${y}.${z}`);
      i += 2;
    } else {
      o.push(`${x}.${y}`);
      i++;
    }
  }
  return o;
}
/** A sound as a reader would say it, for the chart. */
export const say = (t: string) => t.replace(/\./g, '').replace('Y', 'y');
export const pictured = (h: Hand, t: string) => {
  const r = h.root(t);
  return r.pic === undefined ? null : { what: CONCEPTS[r.pic], like: r.like };
};
/** One sign on its own, as an outline in a box as high as a line. */
export const drawSign = (g: Sign, r: Rules) => ink(g.a, r);

export interface Page {
  d: string;
  w: number;
  h: number;
  top: number;
  /** Where each line begins and how thick it is, across for columns and down for lines. */ rows: number[];
  step: number;
}
/** Sets lines of text on a page `wide` letters across, or `tall` letters down when the script runs downwards. */
export function page(h: Hand, text: string[], wide = 14, tall = 9): Page {
  const over = h.kind === 'marks' ? 0.34 : 0.1;
  const step = h.rules.tool === 'knot' ? 1.75 : 1.42 + over;
  const between = h.joined ? 0.16 : 0.24;
  const gapW = h.gap === 'none' ? 0.04 : 0.42;
  const down = h.dir === 'down';
  const lim = down ? tall : wide;
  const move = (a: Stroke[], f: (p: Pt) => Pt) => a.map(s => ({ ...s, p: s.p.map(f) }));
  const rows: { a: Stroke[]; n: number }[] = [];
  let cur: Stroke[] = [];
  let at = 0;
  const end = () => {
    if (at > 0) rows.push({ a: cur, n: at });
    cur = [];
    at = 0;
  };
  for (const t of text) {
    for (const w of t.split(/\s+/)) {
      const g = spell(h, w).map(h.of);
      if (!g.length) continue;
      const n = g.reduce((s, q) => s + (down ? 1.24 + over : q.w + between), 0);
      if (at > 0 && at + gapW + n > lim) end();
      if (at > 0) {
        if (h.gap === 'dot') {
          const [x, y] = down ? [0.45, at + 0.08] : [at + 0.1, 0.55];
          cur.push(
            h.rules.ring
              ? ring(x, y, 0.05)
              : {
                  p: [
                    [x - 0.03, y],
                    [x + 0.03, y + 0.03],
                  ],
                  soft: false,
                },
          );
        }
        at += gapW;
      }
      g.forEach((q, i) => {
        cur.push(...move(q.a, ([x, y]) => (down ? [x + (0.95 - q.w) / 2, y + at] : [x + at, y])));
        // The pen stays down between one letter and the next.
        if (h.joined && !down && i < g.length - 1) {
          const x = at + q.w;
          cur.push({
            p: [
              [x - 0.2, 0.93],
              [x + between / 2, 1],
              [x + between + 0.2, 0.9],
            ],
            soft: true,
          });
        }
        at += down ? 1.24 + over : q.w + between;
      });
    }
    end();
  }
  const far = Math.max(0, ...rows.map(r => r.n));
  const across = (i: number) => (rows.length - 1 - i) * 1.45;
  const all = rows.flatMap((r, i) => {
    const o = move(r.a, ([x, y]) =>
      down
        ? [x + across(i), y]
        : [h.dir === 'left' ? x + far - r.n : h.dir === 'turning' && i % 2 ? far - x : x, y + i * step],
    );
    // Knotted strings hang from a thicker one.
    if (h.rules.tool === 'knot' && !down) {
      o.push({
        p: [
          [-0.2, i * step],
          [far / 3, i * step + 0.05],
          [(far * 2) / 3, i * step - 0.03],
          [far, i * step],
        ],
        soft: true,
      });
      o.push({
        p: [
          [-0.2, i * step - 0.05],
          [far / 3, i * step],
          [(far * 2) / 3, i * step - 0.08],
          [far, i * step - 0.05],
        ],
        soft: true,
      });
    }
    return o;
  });
  return {
    d: ink(all, h.rules),
    w: down ? rows.length * 1.45 - 0.5 : far - between,
    h: down ? far : rows.length * step - (step - 1) + over,
    top: over,
    rows: rows.map((_, i) => (down ? across(i) : i * step)),
    step: down ? 1.45 : step,
  };
}

/** Some signs in a row as they were after `n` steps, set out like a page so that they can be put on their material. */
export function specimen(h: Hand, signs: string[], n: number): Page {
  let at = 0;
  const all = signs.flatMap(t => {
    const g = h.then(t, n);
    const a = g.a.map(s => ({ ...s, p: s.p.map(([x, y]) => [x + at + (1 - g.w) / 2, y] as Pt) }));
    at += 1.3;
    return a;
  });
  const w = at - 0.3;
  const r = n ? h.rulesAt[n - 1] : SKETCH;
  if (r.tool === 'knot') {
    all.push({
      p: [
        [-0.3, 0],
        [w / 2, 0.04],
        [w + 0.3, 0],
      ],
      soft: true,
    });
  }
  return { d: ink(all, r), w, h: 1.2, top: 0.1, rows: [0], step: 1.52 };
}
/** How the first pictures are shown: a plain line that belongs to no tool. */
const SKETCH: Rules = {
  tool: 'stylus', curve: 0.5, level: 'keep', upright: 'keep', ways: 0, most: 9, weight: 0.03, contrast: 0, serif: 0, run: 0, ring: false,
}; // prettier-ignore
/** The signs best worth following: those that began as a picture and are used most in these words. */
export function telling(h: Hand, words: string[], most = 5): string[] {
  const n = new Map<string, number>();
  for (const w of words) {
    const a = h.kind === 'words' ? sounds(w).slice(0, 1) : spell(h, w).map(t => t.split('.')[0]);
    for (const t of a) if (h.root(t).pic !== undefined && !h.root(t).like) n.set(t, (n.get(t) ?? 0) + 1);
  }
  const out: string[] = [];
  const pics = new Set<number>();
  for (const [t] of [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) {
    const k = h.root(t).pic!;
    if (out.length < most && !pics.has(k)) {
      pics.add(k);
      out.push(t);
    }
  }
  return out;
}
