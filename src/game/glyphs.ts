// Writing systems. Every script has one hand: a pen, a few favourite strokes, and a way of putting sounds on the page.
// Letters are built from those, so they look like they belong together. A script that passes to another people keeps
// most of its shapes and loses some, so cousins can be seen to be cousins.
import { hash } from '../sim/rng';
import type { Script } from '../sim/letters';

type Pt = [number, number];
type Line = Pt[];
export type Kind = 'alphabet' | 'consonants' | 'marks' | 'syllables' | 'blocks' | 'words';
export type Pen = 'cut' | 'reed' | 'brush' | 'wedge' | 'round';
export type Dir = 'right' | 'left' | 'down' | 'turning';
export interface Hand {
  kind: Kind;
  pen: Pen;
  dir: Dir;
  gap: 'space' | 'dot' | 'none';
  of: (t: string) => { a: Line[]; w: number };
}
export const KIND: Record<Kind, string> = {
  alphabet: 'One sign for each sound',
  consonants: 'Only the hard sounds are written. The reader is expected to know the rest',
  marks: 'Each hard sound is a sign, and the vowel is a mark hung on it',
  syllables: 'One sign for each syllable',
  blocks: 'The sounds of a syllable are packed into one square',
  words: 'One sign for each word. It takes years to learn and nobody admits this',
};
export const PEN: Record<Pen, string> = {
  cut: 'cut into stone and wood, so there are no curves',
  reed: 'written with a split reed',
  brush: 'painted with a soft brush',
  wedge: 'pressed into wet clay with a stick',
  round: 'scratched on leaves, where straight lines would tear',
};
export const DIR: Record<Dir, string> = {
  right: 'Read from left to right',
  left: 'Read from right to left',
  down: 'Read from top to bottom, starting on the right',
  turning: 'Every second line runs backwards, letters and all, so the eye never has to jump',
};
const T = Math.PI * 2;
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 14): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry] as Pt;
  });
/** Strokes drawn in a unit square. The first set has no curves. */
const STRAIGHT: Line[][] = [
  [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  [
    [
      [0, 0.5],
      [1, 0.5],
    ],
  ],
  [
    [
      [0, 0],
      [1, 1],
    ],
  ],
  [
    [
      [1, 0],
      [0, 1],
    ],
  ],
  [
    [
      [0, 0],
      [1, 0.5],
      [0, 1],
    ],
  ],
  [
    [
      [1, 0],
      [0, 0.5],
      [1, 1],
    ],
  ],
  [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
  ],
  [
    [
      [0, 0],
      [1, 1],
    ],
    [
      [1, 0],
      [0, 1],
    ],
  ],
  [
    [
      [0, 0.28],
      [1, 0.28],
    ],
    [
      [0, 0.72],
      [1, 0.72],
    ],
  ],
  [
    [
      [0, 0],
      [0.5, 0.5],
      [1, 0],
    ],
    [
      [0.5, 0.5],
      [0.5, 1],
    ],
  ],
  [
    [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  ],
  [
    [
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  ],
  [
    [
      [0.5, 0],
      [1, 0.5],
      [0.5, 1],
      [0, 0.5],
      [0.5, 0],
    ],
  ],
  [
    [
      [0, 0.3],
      [0.33, 0.7],
      [0.66, 0.3],
      [1, 0.7],
    ],
  ],
  [
    [
      [0.12, 0],
      [0.12, 1],
    ],
    [
      [0.88, 0],
      [0.88, 1],
    ],
  ],
  [
    [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  ],
];
const CURVED: Line[][] = [
  [arc(0.5, 0.5, 0.5, 0.5, 0, T, 22)],
  [arc(0, 0.5, 1, 0.5, -T / 4, T / 4)],
  [arc(1, 0.5, 1, 0.5, T / 4, (T * 3) / 4)],
  [arc(0.5, 0, 0.5, 1, 0, T / 2)],
  [arc(0.5, 1, 0.5, 1, T / 2, T)],
  [[...arc(0.5, 0.3, 0.45, 0.3, -T / 2, T / 4, 12), [0.35, 1] as Pt]],
  [[...arc(0.25, 0.5, 0.25, 0.4, -T / 2, 0, 9), ...arc(0.75, 0.5, 0.25, 0.4, T / 2, 0, 9)]],
  [arc(0.5, 0.5, 0.5, 0.5, 0.35, T - 0.6, 20)],
  [
    Array.from({ length: 24 }, (_, i) => {
      const t = (i / 23) * T * 1.4;
      const r = 0.5 * (1 - i / 30);
      return [0.5 + Math.cos(t) * r, 0.5 + Math.sin(t) * r] as Pt;
    }),
  ],
  [[[0.4, 0], [0.4, 0.7], ...arc(0.65, 0.7, 0.25, 0.3, T / 2, 0, 9)]],
  [[...arc(0.6, 0.25, 0.3, 0.25, 0, -T * 0.6, 12), [0.4, 1] as Pt]],
  [
    arc(0.3, 0.7, 0.3, 0.3, 0, T, 18),
    [
      [0.6, 0],
      [0.6, 0.7],
    ],
  ],
  [
    arc(0.7, 0.3, 0.3, 0.3, 0, T, 18),
    [
      [0.4, 0.3],
      [0.4, 1],
    ],
  ],
];
const BOX: [number, number, number, number][] = [
  [0, 0, 1, 1],
  [0, 0, 1, 0.5],
  [0, 0.5, 1, 0.5],
  [0.08, 0.1, 0.84, 0.44],
  [0.08, 0.46, 0.84, 0.44],
  [0, 0.22, 1, 0.56],
];
interface Part {
  m: number;
  b: number;
}
const CONS = [
  'b',
  'c',
  'ch',
  'd',
  'f',
  'g',
  'gh',
  'h',
  'j',
  'k',
  'kh',
  'l',
  'm',
  'n',
  'ng',
  'p',
  'ph',
  'q',
  'r',
  's',
  'sh',
  't',
  'th',
  'tl',
  'ts',
  'tz',
  'v',
  'w',
  'x',
  'Y',
  'z',
];
const VOW = ['a', 'e', 'i', 'o', 'u', 'y'];
/** Splits a word into sounds. Letters that make one sound together stay together. */
export const sounds = (s: string) =>
  (s.toLowerCase().match(/ch|sh|th|kh|ph|gh|ng|ts|tz|tl|y(?=[aeiou])|[a-z]/g) ?? []).map((x, i, a) =>
    x === 'y' && a[i + 1] && /[aeiou]/.test(a[i + 1]) ? 'Y' : x,
  );
const isV = (x: string) => VOW.includes(x);
export function hand(s: Script): Hand {
  const R = (k: number, t = 0) => (hash(s.seed, k, t) >>> 0) / 4294967296;
  const pk = <X>(a: readonly X[], k: number) => a[Math.floor(R(k) * a.length)];
  let kind = pk(
    [
      'alphabet',
      'alphabet',
      'alphabet',
      'consonants',
      'marks',
      'marks',
      'syllables',
      'syllables',
      'blocks',
      'words',
    ] as Kind[],
    1,
  );
  let pen = pk(['cut', 'cut', 'reed', 'reed', 'brush', 'brush', 'wedge', 'round', 'round'] as Pen[], 2);
  let dir = pk(
    pen === 'wedge'
      ? (['right', 'right', 'left', 'down'] as Dir[])
      : pen === 'cut'
        ? (['right', 'left', 'turning', 'turning', 'down'] as Dir[])
        : (['right', 'right', 'left', 'down', 'down'] as Dir[]),
    3,
  );
  let gap = pk(['space', 'space', 'dot', 'none'] as const, 4);
  let frame = Math.floor(R(5) * 6);
  // A borrower may simplify the idea, change the tool, or turn the page round.
  for (const c of s.chain) {
    const q = (k: number) => (hash(c, k, 9) >>> 0) / 4294967296;
    if (q(1) < 0.3) {
      kind =
        kind === 'words'
          ? 'syllables'
          : kind === 'syllables'
            ? 'alphabet'
            : kind === 'consonants'
              ? 'alphabet'
              : kind === 'marks'
                ? 'syllables'
                : kind;
    }
    if (q(2) < 0.35) pen = (['cut', 'reed', 'brush', 'round'] as Pen[])[Math.floor(q(3) * 4)];
    if (q(4) < 0.2) dir = dir === 'right' ? 'left' : 'right';
    if (q(5) < 0.25) gap = 'space';
    if (q(6) < 0.2) frame = Math.floor(q(7) * 6);
    if (dir === 'turning' && pen !== 'cut') dir = 'right';
  }
  const lib =
    pen === 'cut' || pen === 'wedge'
      ? STRAIGHT
      : [...CURVED, ...CURVED, ...STRAIGHT.slice(0, 6), STRAIGHT[9], STRAIGHT[10]];
  const fav = Array.from({ length: 8 }, (_, i) => Math.floor(R(10 + i) * lib.length));
  const slim = 0.52 + R(6) * 0.4;
  const busy = kind === 'words' ? 3 : kind === 'syllables' ? 2 : 1 + Math.floor(R(7) * 1.7);
  const key = (t: string) => {
    let h = 17;
    for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i);
    return h | 0;
  };
  const make = (t: string, salt: number): Part[] => {
    const k = key(t);
    const r = (i: number) => (hash(s.seed ^ k, i, salt) >>> 0) / 4294967296;
    const n = busy + (r(0) < 0.35 ? 1 : 0);
    const p: Part[] = [];
    for (let i = 0; i < n; i++) {
      p.push({
        m: fav[Math.floor(r(2 + i) * fav.length)],
        b: n === 1 ? 0 : i === 0 ? Math.floor(r(9) * 3) : 1 + Math.floor(r(12 + i) * (BOX.length - 1)),
      });
    }
    for (const c of s.chain) {
      const q = (i: number) => (hash(c ^ k, i, 5) >>> 0) / 4294967296;
      if (q(1) < 0.4) p[Math.floor(q(2) * p.length)].m = fav[Math.floor(q(3) * fav.length)];
      if (q(4) < 0.15 && p.length > 1) p.pop();
    }
    return p;
  };
  const bars = (x: number): Line[] =>
    frame === 0
      ? [
          [
            [0, 0],
            [x, 0],
          ],
        ]
      : frame === 1
        ? [
            [
              [0, 0],
              [0, 1],
            ],
          ]
        : frame === 2
          ? [
              [
                [x, 0],
                [x, 1],
              ],
            ]
          : frame === 3
            ? [
                [
                  [x / 2, 0],
                  [x / 2, 1],
                ],
              ]
            : [];
  const seen = new Set<string>();
  const shape = new Map<string, Part[]>();
  const put = (t: string) => {
    let p = make(t, 0);
    for (let i = 1; i < 12; i++) {
      const sig = p
        .map(q => `${q.m % 30}.${q.b}`)
        .sort()
        .join();
      if (!seen.has(sig)) {
        seen.add(sig);
        break;
      }
      p = make(t, i);
    }
    shape.set(t, p);
  };
  for (const t of [...VOW, ...CONS]) put(t);
  if (kind === 'syllables') for (const c of CONS) for (const v of VOW) put(c + v);
  const base = (t: string, x: number): Line[] => {
    let p = shape.get(t);
    if (!p) shape.set(t, (p = make(t, 0)));
    return [
      ...(kind === 'words' ? [] : bars(x)),
      ...p.flatMap(q => {
        const [bx, by, bw, bh] = BOX[q.b];
        const y0 = frame === 0 ? 0.08 : 0;
        return lib[q.m % lib.length].map(l =>
          l.map(([a, b]) => [(bx + a * bw) * x, y0 + (by + b * bh) * (1 - y0)] as Pt),
        );
      }),
    ];
  };
  const fit = (a: Line[], x: number, y: number, sx: number, sy: number) =>
    a.map(l => l.map(([p, q]) => [x + p * sx, y + q * sy] as Pt));
  const mark = (v: string, x: number): Line[] => {
    const i = VOW.indexOf(v);
    const up = i % 2 === 0;
    const y = up ? -0.26 : 1.12;
    const z = 0.15;
    const c = x / 2;
    const m: Line[][] = [
      [],
      [
        [
          [c - z, y + 0.07],
          [c + z, y + 0.07],
        ],
      ],
      [
        [
          [c, y],
          [c, y + z],
        ],
      ],
      [
        [
          [c - z, y],
          [c, y + z],
          [c + z, y],
        ],
      ],
      [
        [
          [c - z, y + z],
          [c + z, y],
        ],
      ],
      [
        [
          [c - z, y],
          [c - z, y + z],
        ],
        [
          [c + z, y],
          [c + z, y + z],
        ],
      ],
    ];
    return m[(i + Math.floor(R(8) * 6)) % 6];
  };
  const of = (t: string): { a: Line[]; w: number } => {
    if (kind === 'words') return { a: base(t, 0.95), w: 0.95 };
    if (kind === 'blocks') {
      const q = t.split('.');
      const n = q.length;
      if (n === 1) return { a: fit(base(q[0], 0.9), 0, 0, 1, 1), w: 0.9 };
      if (n === 2) {
        return {
          a: [...fit(base(q[0], 1), 0, 0, 0.42, 1), ...fit(base(q[1], 1), 0.54, 0, 0.42, 1)],
          w: 0.96,
        };
      }
      return {
        a: [
          ...fit(base(q[0], 1), 0, 0, 0.42, 0.46),
          ...fit(base(q[1], 1), 0.54, 0, 0.42, 0.46),
          ...fit(base(q[2], 1), 0.05, 0.58, 0.86, 0.42),
        ],
        w: 0.96,
      };
    }
    if (kind === 'marks' && t.includes('.')) {
      const [c, v] = t.split('.');
      return { a: [...base(c, slim), ...mark(v, slim)], w: slim };
    }
    return { a: base(t, slim), w: slim };
  };
  return { kind, pen, dir, gap, of };
}
/** The signs a word is written with. */
export function spell(h: Hand, word: string): string[] {
  const a = sounds(word);
  if (!a.length) return [];
  if (h.kind === 'alphabet') return a;
  if (h.kind === 'consonants') {
    const c = a.filter((x, i) => !isV(x) || i === 0);
    return c;
  }
  if (h.kind === 'words') return [a.join('')];
  const o: string[] = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = a[i + 1];
    const z = a[i + 2];
    const zz = a[i + 3];
    if (isV(x)) {
      o.push(x);
      continue;
    }
    if (h.kind === 'syllables') {
      if (y && isV(y)) {
        o.push(x + y);
        i++;
      } else o.push(x);
    } else if (h.kind === 'marks') {
      if (y && isV(y)) {
        o.push(`${x}.${y}`);
        i++;
      } else o.push(x);
    } else if (y && isV(y)) {
      if (z && !isV(z) && !(zz && isV(zz))) {
        o.push(`${x}.${y}.${z}`);
        i += 2;
      } else {
        o.push(`${x}.${y}`);
        i++;
      }
    } else o.push(x);
  }
  return o;
}
/** A sound as a reader would say it, for the chart. */
export const say = (t: string) => t.replace(/\./g, '').replace('Y', 'y');
/** Turns strokes into one filled outline, as the pen would. Every piece winds the same way, or they would cut holes in each other. */
function ink(a: Line[], pen: Pen): string {
  let d = '';
  const poly = (p: Pt[]) => {
    let s = 0;
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      const [u, v] = p[(i + 1) % p.length];
      s += x * v - u * y;
    }
    if (s < 0) p.reverse();
    d += `M${p.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')}Z`;
  };
  const dot = (x: number, y: number, r: number) =>
    poly(
      Array.from(
        { length: 10 },
        (_, i) => [x + Math.cos((i / 10) * T) * r, y + Math.sin((i / 10) * T) * r] as Pt,
      ),
    );
  for (const l of a) {
    let len = 0;
    for (let i = 1; i < l.length; i++) len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    let at = 0;
    for (let i = 1; i < l.length; i++) {
      const [x, y] = l[i - 1];
      const [u, v] = l[i];
      const n = Math.hypot(u - x, v - y) || 1e-6;
      const nx = -(v - y) / n;
      const ny = (u - x) / n;
      if (pen === 'reed') {
        const k = 0.058;
        poly([
          [x - k, y + k * 0.75],
          [x + k, y - k * 0.75],
          [u + k, v - k * 0.75],
          [u - k, v + k * 0.75],
        ]);
      } else if (pen === 'wedge') {
        const k = Math.min(0.13, 0.07 + n * 0.07);
        poly([
          [x + nx * k - (u - x) * 0.04, y + ny * k - (v - y) * 0.04],
          [x - nx * k, y - ny * k],
          [u, v],
        ]);
        poly([
          [x + nx * 0.03, y + ny * 0.03],
          [x - nx * 0.03, y - ny * 0.03],
          [u - nx * 0.022, v - ny * 0.022],
          [u + nx * 0.022, v + ny * 0.022],
        ]);
      } else {
        const W = (t: number) =>
          pen === 'brush'
            ? 0.03 + 0.062 * Math.pow(1 - t, 0.7) * (0.55 + 0.45 * Math.min(1, t * 9 + 0.4))
            : pen === 'cut'
              ? 0.038 + 0.03 * Math.abs(t - 0.5)
              : 0.042;
        const p = W(at / (len || 1));
        const q = W((at + n) / (len || 1));
        poly([
          [x + nx * p, y + ny * p],
          [x - nx * p, y - ny * p],
          [u - nx * q, v - ny * q],
          [u + nx * q, v + ny * q],
        ]);
        if (pen !== 'cut') {
          dot(x, y, p);
          if (i === l.length - 1) dot(u, v, q);
        } else if (i > 1) dot(x, y, p);
      }
      at += n;
    }
  }
  return d;
}
export interface Page {
  d: string;
  w: number;
  h: number;
  top: number;
}
/** Sets lines of text on a page `wide` letters across, or `tall` letters down when the script runs downwards. */
export function page(h: Hand, text: string[], wide = 14, tall = 9): Page {
  const all: Line[] = [];
  const over = h.kind === 'marks' ? 0.34 : 0.1;
  const step = 1.42 + over;
  const gapW = h.gap === 'none' ? 0.02 : 0.42;
  let row = 0;
  let far = 0;
  const down = h.dir === 'down';
  const lim = down ? tall : wide;
  const rows: { a: Line[]; n: number }[] = [];
  let cur: Line[] = [];
  let at = 0;
  const end = () => {
    if (at > 0) rows.push({ a: cur, n: at });
    far = Math.max(far, at);
    cur = [];
    at = 0;
  };
  for (const t of text) {
    for (const w of t.split(/\s+/)) {
      const g = spell(h, w).map(h.of);
      if (!g.length) continue;
      const n = g.reduce((s, q) => s + (down ? 1.24 + over : q.w + 0.24), 0);
      if (at > 0 && at + gapW + n > lim) end();
      if (at > 0) {
        if (h.gap === 'dot') {
          const [x, y] = down ? [0.42, at + 0.08] : [at + 0.1, 0.55];
          cur.push([
            [x - 0.03, y],
            [x + 0.03, y + 0.01],
          ]);
        }
        at += gapW;
      }
      for (const q of g) {
        for (const l of q.a) {
          cur.push(l.map(([x, y]) => (down ? [x + (0.95 - q.w) / 2, y + at] : [x + at, y]) as Pt));
        }
        at += down ? 1.24 + over : q.w + 0.24;
      }
    }
    end();
  }
  rows.forEach((r, i) => {
    for (const l of r.a) {
      all.push(
        l.map(
          ([x, y]) =>
            (down
              ? [x + (rows.length - 1 - i) * 1.45, y]
              : [
                  h.dir === 'left' ? x + far - r.n : h.dir === 'turning' && i % 2 ? far - x : x,
                  y + i * step,
                ]) as Pt,
        ),
      );
    }
    row++;
  });
  return down
    ? { d: ink(all, h.pen), w: row * 1.45 - 0.3, h: far, top: over }
    : { d: ink(all, h.pen), w: far, h: row * step - (step - 1) + over, top: over };
}
