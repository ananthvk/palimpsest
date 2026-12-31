// A whole town seen at an angle. Everything that stands is put in a list and drawn from the back of the picture to the
// front, so that what is near covers what is far.
import { len, type House, type Pt, type Ward } from '../../game/plan';
import type { Look } from '../../game/looks';
import type { Shop } from '../../game/trades';
import { STUFF } from '../../sim/building/stuff';
import { statue } from '../art';
import { empty, facing, flagOf, grand, stands, wells, type Show, type View } from '../plan';
import { block, cone, drum, faces, flag, grow, square, type Pen } from './blocks';
import { crown, type Species } from './crowns';
import { broken, great, halt, seat, shrine, type Site } from './monuments';
import { shapeOf, type G2 } from './roofs';
import { cover, crownOf, dressed, plainRoof } from './roofing';
import { tower } from './towers';
import { stand, up, within } from './tilt';
import { css, grain, hex, mix, rgb, shade, type RGB } from './tint';

type Thing = [number, () => void];
const deep = (p: Pt) => p[0] + p[1];
const AWNING = ['#a8324a', '#d9a322', '#2b6f73', '#efe6cf', '#c9713f', '#5f7f9c'];
/** How high the walls of a house are. */
const storeys = (h: House, w: Ward) => (w.use === 'towers' ? h.tall * 1.15 : 0.45 + h.tall * 0.62);
/** What the tools of a time let people pile up, from huts to six floors with a stair. */
const HIGHER = [0.8, 0.85, 0.95, 1, 1.1, 1.25, 1.4, 1.35];
const higher = (l: Look) => (STUFF[l.stuff].frame ? 1.5 : HIGHER[Math.min(7, l.era)]);
/** Ages in which every house has a fire of its own and a pipe to lead the smoke out. */
const smokes = (l: Look) => l.era >= 4 && l.era <= 7 && !STUFF[l.stuff].frame;

export function paintSolid(g: G2, s: Show, v: View) {
  stand(g, v);
  g.lineJoin = g.lineCap = 'round';
  const q: Pen = { g, z: v.z };
  const all: Thing[] = [];
  for (const w of s.p.wards) {
    if (!within(v, w.p, 20)) continue;
    if (w.i < s.n) {
      if (grand(w)) monument(q, s, w, all);
      else if (w.use === 'market') stalls(q, s, w, all);
      else quarter(q, s, w, all);
    }
    plants(q, s, w, v, all);
  }
  for (const x of s.shops) if (within(v, x.p, 8)) sign(q, x, all);
  ramparts(q, s, all);
  for (const p of wells(s)) {
    all.push([
      deep(p),
      () => {
        drum(q, p, 0.4, 0, 0.35, hex('#cfc6ac'));
        drum(q, p, 0.26, 0.35, 0.36, hex('#3f6d7c'));
      },
    ]);
  }
  statues(q, s, all);
  all.sort((a, b) => a[0] - b[0]);
  for (const [, f] of all) f();
}
const cast = new Map<number, HTMLCanvasElement>();
/** Statues in the squares: the first on the market, the next in front of whatever is grandest. */
function statues(q: Pen, s: Show, all: Thing[]) {
  const spots = s.p.wards.filter(w => w.i < s.n && !empty(s, w) && !s.ash.has(w.i));
  const at = [
    ...spots.filter(w => w.use === 'market'),
    ...spots.filter(w => w.use === 'park'),
    ...spots.filter(grand),
  ];
  (s.p.in.statues ?? [])
    .filter(x => x.y <= s.t.year)
    .slice(0, at.length)
    .forEach((x, k) => {
      const w = at[k];
      const p: Pt = grand(w) ? edge(w) : w.p;
      let c = cast.get(x.shown.id * 1e6 + x.shown.seed);
      if (!c) {
        c = document.createElement('canvas');
        c.width = 240;
        c.height = 300;
        statue(c.getContext('2d')!, x.shown, 240, 300, true);
        if (cast.size > 40) cast.clear();
        cast.set(x.shown.id * 1e6 + x.shown.seed, c);
      }
      const pic = c;
      all.push([
        deep(p) + 0.3,
        () => {
          const [a, b] = up(p);
          q.g.drawImage(pic, a - 1.6, b - 3.8, 3.2, 4);
        },
      ]);
    });
}
/** The corner of a ward that is nearest to whoever is looking. */
const edge = (w: Ward): Pt => {
  const c = w.poly.reduce((a, b) => (deep(b) > deep(a) ? b : a));
  return [c[0] * 0.8 + w.p[0] * 0.2, c[1] * 0.8 + w.p[1] * 0.2];
};
const clayOf = (s: Show): RGB => s.style.tint.tile ?? hex('#c26a49');
function quarter(q: Pen, s: Show, w: Ward, all: Thing[]) {
  const l = s.look(w);
  const f = s.ash.get(w.i);
  const back = f ? (s.t.year - f[0]) / (50 * (0.4 + f[1])) : 1;
  const bare = empty(s, w);
  const roof = cover(l, clayOf(s));
  const trades = new Map(s.shops.filter(x => x.house >= 0 && x.ward === w.i).map(x => [x.house, x]));
  w.houses.forEach((h, k) => {
    if (!stands(s, w, h, k)) return;
    const f2 = shapeOf(h);
    const r = grain(w.i + 9, k);
    const high = storeys(h, w) * higher(l);
    const burnt = f && grain(w.i, k + 31) > back * 1.15;
    if (burnt || bare) {
      if (!burnt || grain(w.i, k + 32) > 0.2) {
        all.push([deep(f2.m), () => broken(q, h.p, high * 0.7, burnt ? hex('#4d4843') : hex('#b9b194'))]);
      }
      return;
    }
    const shop = trades.get(k);
    const wall = shade(rgb(l.wall), (r - 0.5) * 0.16);
    const mine = { ...l, wall: (wall[0] << 16) | (wall[1] << 8) | wall[2] };
    const top = shade(shop?.t.tint ? mix(roof, hex(shop.t.tint), 0.5) : roof, (grain(k, w.i) - 0.5) * 0.18);
    if (w.use === 'towers' && STUFF[l.stuff].frame) {
      all.push([deep(f2.m), () => tower(q, h.p, high, l, roof, r)]);
      return;
    }
    all.push([
      deep(f2.m),
      () => {
        const kind = plainRoof(l, s.p.in.dry, w.use === 'rich' ? 0.9 : r);
        if (kind === 'cone' && f2.size < 6) {
          const rad = Math.min(f2.wide, f2.long) * 0.46;
          drum(q, f2.m, rad, 0, high * 0.7, wall);
          cone(q, f2.m, rad * 1.25, high * 0.66, rad * 1.5, top);
          return;
        }
        const legs = l.genes.plan === 'legs' ? 0.4 : 0;
        if (legs) for (const c of grow(h.p, 0.85)) drum(q, c, 0.07, 0, legs, hex('#6b5138'));
        // Carpenters let the upper floor hang over the street, where the ground costs nothing.
        const hangs = l.stuff === 'wood' && l.era >= 3 && !legs && high > 1.1;
        const upper = hangs ? grow(h.p, 1.1) : h.p;
        if (hangs) block(q, h.p, 0, high * 0.5, shade(wall, -0.12), null);
        block(q, upper, hangs ? high * 0.5 : legs, high + legs, wall, null);
        if (!legs) dressed(q, upper, high, mine, r);
        crownOf(q, upper, high + legs, kind, top, wall);
        if (smokes(l) && kind !== 'flat' && q.z > 4 && r < 0.7) {
          const at: Pt = [f2.m[0] + f2.u[0] * f2.long * 0.22, f2.m[1] + f2.u[1] * f2.long * 0.22];
          block(q, square(at, 0.1), high, high + f2.wide * 0.5 + 0.45, hex('#8c5a48'));
        }
      },
    ]);
  });
}
function monument(q: Pen, s: Show, w: Ward, all: Thing[]) {
  if (w.wonder && w.wonder.y > s.t.year) return;
  if (w.use === 'temple' && !s.t.faith) return;
  const m = w.houses.length ? shapeOf(w.houses[0]).m : w.p;
  if (s.ash.has(w.i) || empty(s, w) || (w.wonder?.gone && w.wonder.gone <= s.t.year)) {
    for (const h of w.houses) all.push([deep(shapeOf(h).m), () => broken(q, h.p, 1.6, hex('#a59f8b'))]);
    return;
  }
  const a = facing(w);
  const l = s.look(w);
  const u: Pt = [Math.cos(a), Math.sin(a)];
  // The front looks at whoever is looking.
  const v: Pt = u[0] - u[1] > 0 ? [-u[1], u[0]] : [u[1], -u[0]];
  const site: Site = { m, u, v, l, roof: cover(l, clayOf(s)) };
  const cloth = css(flagOf(s));
  all.push([
    deep(m),
    () => {
      if (w.use === 'palace') seat(q, site, cloth);
      else if (w.use === 'temple') shrine(q, site, flagOf(s));
      else if (w.use === 'station') {
        if (s.t.has('railways')) halt(q, site);
      } else great(q, site, w.wonder!.name);
    },
  ]);
}
function stalls(q: Pen, s: Show, w: Ward, all: Thing[]) {
  if (empty(s, w) || s.ash.has(w.i)) return;
  w.houses.forEach((h, k) => {
    if (!stands(s, w, h, k)) return;
    const m = shapeOf(h).m;
    const c = hex(AWNING[Math.floor(grain(w.i + 5, k) * AWNING.length)]);
    all.push([
      deep(m),
      () => {
        for (const x of h.p) drum(q, x, 0.04, 0, 0.5, hex('#7a5c3c'));
        faces(
          q,
          h.p.map((x, i) => ({ p: [x, h.p[(i + 1) % h.p.length], m], h: [0.5, 0.5, 0.85] })),
          c,
        );
      },
    ]);
  });
}
/** What shows from far away that a house is a workshop. */
function sign(q: Pen, x: Shop, all: Thing[]) {
  const back = 0.05;
  const at = (f: () => void) => all.push([deep(x.p) + back, f]);
  switch (x.t.look) {
    case 'stack':
      return at(() => {
        drum(q, x.p, 0.42, 0, 5.4, hex('#a3604a'), 0.28);
        drum(q, x.p, 0.34, 5.1, 5.4, hex('#5d4a44'));
      });
    case 'kiln':
    case 'forge':
      return at(() => {
        drum(q, x.p, 0.8, 0, 0.7, hex('#9a6a52'), 0.7);
        cone(q, x.p, 0.7, 0.7, 1.1, hex('#80543f'));
      });
    case 'mast':
      return at(() => {
        cone(q, x.p, 0.5, 0, 6, hex('#8d979b'));
        drum(q, x.p, 0.16, 5.8, 6, hex('#d2543f'));
      });
    case 'arch':
      return at(() => {
        const c = hex('#b9a5ff');
        drum(q, [x.p[0] - 0.9, x.p[1] + 0.9], 0.24, 0, 2.6, c);
        drum(q, [x.p[0] + 0.9, x.p[1] - 0.9], 0.24, 0, 2.6, c);
        block(q, square(x.p, 0.2), 2.6, 3, c);
      });
    case 'ring':
      return at(() => {
        for (const k of [1, 0.82, 0.64]) drum(q, x.p, 2.4 * k, 0, 1.5 * k, hex('#d8cdb0'), 2.4 * k);
        drum(q, x.p, 1.35, 0.96, 0.97, hex('#dcc48c'));
      });
    case 'graves':
      return at(() => {
        for (let k = 0; k < 9; k++) {
          const p: Pt = [x.p[0] + (k % 3) * 0.7 - 0.7, x.p[1] + ((k / 3) | 0) * 0.7 - 0.7];
          block(q, square(p, 0.12), 0, 0.42, hex('#c4c0b0'));
        }
      });
    default:
      return at(() => flag(q, [x.p[0] + 0.7, x.p[1] + 0.7], 0.2, x.t.tint ?? '#d9a322', 0.55));
  }
}
function plants(q: Pen, s: Show, w: Ward, v: View, all: Thing[]) {
  if (w.i >= s.n ? w.use !== 'fields' : w.use === 'fields') return;
  if (s.ash.has(w.i) && w.i % 3) return;
  const ripe = w.wild === 'orchard';
  if (ripe && !s.t.has('farming')) return;
  const one = (p: Pt, t: Species, k: number, size: number) => {
    const r = t.r * size;
    all.push([
      deep(p),
      () => {
        const { g } = q;
        const [x, y] = up(p);
        const stem = t.form === 'bush' || t.form === 'cactus' ? 0.1 : r * 1.1;
        g.fillStyle = 'rgba(38,46,56,.22)';
        g.beginPath();
        g.ellipse(x + r * 0.3, y, r * 0.9, r * 0.42, 0, 0, 7);
        g.fill();
        g.strokeStyle = '#6a4f38';
        g.lineWidth = Math.max(0.08, r * 0.2);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y - stem);
        g.stroke();
        if (t.form === 'fir') return cone(q, p, r * 0.8, stem * 0.3, r * 3, rgb(t.leaf));
        g.drawImage(crown(t, k % 5, r * 2 * v.k * v.z), x - r, y - stem - r * 1.5, r * 2, r * 2);
      },
    ]);
  };
  w.trees.forEach((p, k) => {
    const r = grain(w.i, k + 90);
    const t = ripe ? s.fruit : s.trees[Math.min(s.trees.length - 1, Math.floor(r * r * s.trees.length))];
    one(p, t, k, ripe ? 1 : 0.75 + grain(k, 4) * 0.6);
  });
}
function ramparts(q: Pen, s: Show, all: Thing[]) {
  const { p, t } = s;
  const guns = t.has('rifles') || t.has('steam') || t.era >= 6;
  const c = mix(hex('#b9b3a0'), rgb(s.l.stone), 0.2);
  for (const w of p.walls) {
    if (w.y > t.year) continue;
    const old = t.year >= w.upto || guns || t.dead;
    const high = old ? 0.5 : 1.7;
    for (const l of w.lines) {
      for (let i = 1; i < l.length; i++) {
        const [a, b] = [l[i - 1], l[i]];
        const d = len([b[0] - a[0], b[1] - a[1]]) || 1;
        const n = Math.ceil(d / 1.6);
        const o: Pt = [(-(b[1] - a[1]) / d) * 0.45, ((b[0] - a[0]) / d) * 0.45];
        const at = (k: number): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        for (let k = 0; k < n; k++) {
          if (old && grain(k + i * 13, w.y) < 0.5) continue;
          const [e, f] = [at(k), at(k + 1)];
          const strip: Pt[] = [
            [e[0] + o[0], e[1] + o[1]],
            [f[0] + o[0], f[1] + o[1]],
            [f[0] - o[0], f[1] - o[1]],
            [e[0] - o[0], e[1] - o[1]],
          ];
          all.push([(deep(e) + deep(f)) / 2, () => block(q, strip, 0, high, c)]);
        }
        if (!old) all.push([deep(b) + 0.1, () => drum(q, b, 0.85, 0, 2.5, c)]);
      }
    }
    if (old) continue;
    for (const e of w.gates) {
      for (const k of [-1, 1]) {
        const m: Pt = [e.p[0] - Math.sin(e.a) * 1.6 * k, e.p[1] + Math.cos(e.a) * 1.6 * k];
        all.push([
          deep(m) + 0.2,
          () => {
            block(q, square(m, 0.75), 0, 3, shade(c, 0.08));
            cone(q, m, 0.95, 3, 1.1, clayOf(s));
          },
        ]);
      }
    }
  }
}
