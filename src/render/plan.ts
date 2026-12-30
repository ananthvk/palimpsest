// Draws a plan as a coloured survey map: roofs by trade, long shadows, walls, water.
import type { Plan, Pt, Use } from '../game/plan';

const INK = '#16313b';
const PAPER = '#e9e4d2';
const SEA = '#7fa9b4';
const DEEP = '#5f93a3';
const ROOFS: Record<Use, string[]> = {
  market: ['#d8c9a4', '#d8c9a4', '#cbb98f', '#cbb98f', '#a8324a', '#d9a322', '#2b6f73'],
  palace: [
    '#c9a24b',
    '#c9a24b',
    '#c9a24b',
    '#c9a24b',
    '#c9a24b',
    '#c9a24b',
    '#c9a24b',
    '#c9a24b',
    '#a8324a',
    '#d9a322',
  ],
  temple: ['#e6ddc6', '#e6ddc6', '#e6ddc6', '#e6ddc6', '#e6ddc6', '#e6ddc6', '#e6ddc6', '#2b6f73'],
  wonder: [
    '#f0dfae',
    '#f0dfae',
    '#f0dfae',
    '#f0dfae',
    '#f0dfae',
    '#f0dfae',
    '#f0dfae',
    '#d9a322',
    '#d9a322',
    '#f0dfae',
  ],
  harbour: ['#8fa9ad', '#7f9aa0', '#a3b7b5', '#94a7a0'],
  rich: ['#c4744f', '#b8653f', '#cd8a63', '#a85a45'],
  homes: ['#cf9a72', '#c58a63', '#d8ab82', '#bf8069'],
  crafts: ['#a98a66', '#9b7a58', '#b69a74', '#a17f68'],
  outskirts: ['#c2ad83', '#b7a077', '#cdb98f', '#ab9670'],
  works: ['#7d858a', '#6d767c', '#949b9c', '#87797a'],
  station: ['#5d6b75', '#5d6b75', '#5d6b75', '#3f5563'],
  towers: ['#9fbcc6', '#86a9b6', '#c3d3d6', '#7593a3'],
  park: ['#7d9f78'],
  fields: ['#dcd3a0', '#cfd09a', '#d9c98e', '#c3c98f'],
};
export const USE: Record<Use, string> = {
  market: 'The market',
  palace: 'The seat of the ruler',
  temple: 'A temple and its yard',
  wonder: 'A great work',
  harbour: 'Warehouses and quays',
  rich: 'Large houses near the seat',
  homes: 'Homes',
  crafts: 'Workshops by the water',
  outskirts: 'Huts outside the wall',
  works: 'Factories',
  station: 'The railway station',
  towers: 'Towers',
  park: 'A park',
  fields: 'Fields',
};
/** Which quarters lie burnt this year, and since when. Fire starts somewhere and spreads from there, and people rebuild over fifty years. */
export function burnt(p: Plan, year: number): (i: number) => [number, number, string] | null {
  const live = (p.in.scars ?? []).filter(s => s[0] <= year && year - s[0] < 50 * (0.4 + s[1])).reverse();
  if (!live.length) return () => null;
  const h = (a: number) => {
    const s = Math.sin(a * 12.9898 + (p.in.seed % 997)) * 43758.5453;
    return s - Math.floor(s);
  };
  return i => {
    const v = p.wards[i].p;
    for (const s of live) {
      const a = h(s[0]) * 6.283;
      const d = Math.abs(((Math.atan2(v[1], v[0]) - a + 9.425) % 6.283) - 3.1416) / 3.1416;
      if (d * 0.75 + h(i * 7 + s[0]) * 0.25 < s[1] * (1 - (year - s[0]) / (50 * (0.4 + s[1])))) return s;
    }
    return null;
  };
}
export interface Eye {
  x: number;
  y: number;
  z: number;
}
const mix = (a: string, b: string, t: number) => {
  const f = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map(i => Math.round(f(a, i) * (1 - t) + f(b, i) * t)).join()})`;
};

export function drawPlan(
  g: CanvasRenderingContext2D,
  p: Plan,
  W: number,
  H: number,
  eye: Eye,
  year: number,
  living: number,
  pick = -1,
  under: Plan | null = null,
  ghost = false,
) {
  const q = p.in;
  const z = eye.z;
  const X = (v: Pt): Pt => [(v[0] - eye.x) * z + W / 2, (v[1] - eye.y) * z + H / 2];
  const trace = (s: Pt[], close = true) => {
    s.forEach((v, i) => {
      const [x, y] = X(v);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  };
  const shape = (s: Pt[]) => {
    g.beginPath();
    trace(s);
  };
  const line = (s: Pt[], w: number, c: string, dash: number[] = []) => {
    g.beginPath();
    trace(s, false);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.setLineDash(dash);
    g.stroke();
    g.setLineDash([]);
  };
  const n = p.size(year);
  const ground = q.dry ? '#e8d9b0' : PAPER;
  const dead = q.dead > 0 && year >= q.dead;
  const now = year >= q.now;
  const empty = (i: number) => dead || (now && i >= living);
  g.lineJoin = g.lineCap = 'round';
  const fire = burnt(p, year);
  const ash = new Set(p.wards.filter(w => w.i < n && !w.wonder && !dead && fire(w.i)).map(w => w.i));
  if (!ghost) {
    g.fillStyle = ground;
    g.fillRect(0, 0, W, H);
  }
  if (ghost) {
    g.globalAlpha = 0.5;
    for (const w of p.wards) {
      if (w.i < n) {
        for (const o of w.houses) {
          shape(o.p);
          g.lineWidth = Math.max(0.5, z * 0.09);
          g.strokeStyle = '#8a6d3b';
          g.stroke();
        }
      }
    }
    for (const w of p.walls) for (const l of w.lines) line(l, Math.max(1, z * 0.5), '#8a6d3b', [z, z * 0.8]);
    g.globalAlpha = 1;
    return;
  }
  // Fields and lanes
  for (const w of p.wards) {
    if (w.i >= n) {
      for (const o of w.houses) {
        if (w.use !== 'fields') continue;
        shape(o.p);
        g.fillStyle = dead ? mix(ground, '#8fa07a', 0.35) : mix(ROOFS.fields[o.c % 4], ground, 0.25);
        g.fill();
        if (z > 2.4) {
          g.lineWidth = 0.6;
          g.strokeStyle = 'rgba(94,86,48,.35)';
          g.stroke();
        }
      }
    }
  }
  for (const w of p.wards) {
    if (w.i < n) {
      shape(w.poly);
      g.fillStyle = ash.has(w.i)
        ? '#a59d8d'
        : w.use === 'park' || (w.use === 'wonder' && w.wonder?.kind === 'garden')
          ? '#a9c295'
          : empty(w.i)
            ? mix(ground, '#9db087', 0.45)
            : w.use === 'works'
              ? '#d3cdbf'
              : w.era >= 7
                ? '#dedbd0'
                : '#ded2b4';
      g.fill();
      if (w.i === pick) {
        g.fillStyle = 'rgba(217,163,34,.38)';
        g.fill();
      }
    }
  }
  if (p.river) {
    line(p.river, p.rw * z + 2.4, mix(DEEP, INK, 0.35));
    line(p.river, p.rw * z, SEA);
  }
  if (p.shore) {
    const s = q.sea!;
    const far = (v: Pt): Pt => [v[0] + Math.cos(s) * 900, v[1] + Math.sin(s) * 900];
    const body = [...p.shore, far(p.shore[p.shore.length - 1]), far(p.shore[0])];
    shape(body);
    g.fillStyle = SEA;
    g.fill();
    for (let k = 1; k < 4; k++) {
      line(
        p.shore.map(v => [v[0] + Math.cos(s) * k * k * 1.7, v[1] + Math.sin(s) * k * k * 1.7] as Pt),
        1,
        `rgba(233,244,242,${0.5 - k * 0.12})`,
      );
    }
    line(p.shore, 1.8, mix(DEEP, INK, 0.45));
  }
  // Main streets
  const streets = p.streets.map(s => s.p);
  for (const s of streets) line(s, Math.max(1.6, 2.5 * z * 0.8), '#c9b98f');
  for (const s of streets) line(s, Math.max(1, 1.7 * z * 0.8), '#f1e8cf');
  for (const b of p.bridges) {
    if (b.n > n) continue;
    const [x, y] = X(b.p);
    g.save();
    g.translate(x, y);
    g.rotate(b.a);
    const l = (p.rw + 2.2) * z;
    const w = 2.1 * z;
    g.fillStyle = '#d9cba6';
    g.strokeStyle = INK;
    g.lineWidth = Math.max(0.7, z * 0.12);
    g.beginPath();
    g.rect(-l / 2, -w / 2, l, w);
    g.fill();
    g.stroke();
    g.restore();
  }
  if (under && !ghost) drawPlan(g, under, W, H, eye, under.in.now, 0, -1, null, true);
  for (const e of p.piers) {
    if (e.n >= n) continue;
    const [x, y] = X(e.p);
    g.save();
    g.translate(x, y);
    g.rotate(e.a);
    g.fillStyle = dead ? '#9aa79a' : '#b99b6b';
    g.strokeStyle = INK;
    g.lineWidth = Math.max(0.6, z * 0.1);
    g.beginPath();
    g.rect(0, -0.5 * z, e.l * z, z);
    g.fill();
    g.stroke();
    if (!dead && z > 2 && e.n < living) {
      for (const k of [-1, 1]) {
        g.beginPath();
        g.ellipse(e.l * z * 0.62, k * 1.7 * z, 1.9 * z, 0.62 * z, 0, 0, 7);
        g.fillStyle = '#7a5a3b';
        g.fill();
        g.stroke();
        g.beginPath();
        g.ellipse(e.l * z * 0.62, k * 1.7 * z, 0.5 * z, 1.1 * z, 0, 0, 7);
        g.fillStyle = '#f3ecd8';
        g.fill();
        g.stroke();
      }
    }
    g.restore();
  }
  // Houses: shadows first, so that no shadow falls on a roof beside it.
  const on = (w: Plan['wards'][0]) => {
    if (w.i >= n || w.houses.length === 0) return false;
    const [x, y] = X(w.p);
    return x > -40 * z && y > -40 * z && x < W + 40 * z && y < H + 40 * z;
  };
  const gone = (w: Plan['wards'][0], k: number) => empty(w.i) && (w.i * 31 + k * 17) % 10 < 5;
  g.fillStyle = 'rgba(44,49,52,.3)';
  for (const w of p.wards) {
    if (
      on(w) &&
      !empty(w.i) &&
      !ash.has(w.i) &&
      (!w.wonder || (w.wonder.y <= year && !(w.wonder.gone && w.wonder.gone <= year)))
    ) {
      for (const o of w.houses) {
        const t = o.tall * 0.42;
        const m = o.p.map(v => [v[0] + t, v[1] + t * 0.75] as Pt);
        g.beginPath();
        trace(m);
        g.fill();
      }
    }
  }
  const raised = (w: Plan['wards'][0]) => !w.wonder || w.wonder.y <= year;
  const fallen = (w: Plan['wards'][0]) => !!w.wonder?.gone && w.wonder.gone <= year;
  const thinLine = Math.max(0.2, Math.min(1.3, z * 0.11));
  for (const w of p.wards) {
    if (on(w) && raised(w)) {
      w.houses.forEach((o, k) => {
        if (gone(w, k)) return;
        if (ash.has(w.i)) {
          const m = (w.i * 13 + k * 7) % 10;
          if (m < 3) return;
          shape(o.p);
          g.fillStyle = m < 8 ? '#4a4742' : '#8b8376';
          g.fill();
          g.lineWidth = Math.max(0.6, z * 0.12);
          g.strokeStyle = '#2c2a28';
          g.setLineDash([z * 0.8, z * 0.5]);
          g.stroke();
          g.setLineDash([]);
          return;
        }
        if (fallen(w)) {
          shape(o.p);
          g.fillStyle = '#cfc6a8';
          g.fill();
          g.lineWidth = Math.max(0.8, z * 0.16);
          g.strokeStyle = '#85805f';
          g.setLineDash([z * 0.9, z * 0.6]);
          g.stroke();
          g.setLineDash([]);
          return;
        }
        const f =
          w.use === 'temple' && o.c === 7 && q.faith >= 0
            ? `#${q.faith.toString(16).padStart(6, '0')}`
            : ROOFS[w.use][o.c % ROOFS[w.use].length];
        shape(o.p);
        g.fillStyle = empty(w.i) ? '#b9b8a4' : f;
        g.fill();
        g.lineWidth = thinLine;
        g.strokeStyle = empty(w.i) ? '#7b7d6c' : INK;
        g.stroke();
        if (
          z > 3.4 &&
          o.p.length >= 4 &&
          !empty(w.i) &&
          !['works', 'towers', 'market', 'station'].includes(w.use)
        ) {
          let a = 0;
          let l = 0;
          for (let j = 0; j < o.p.length; j++) {
            const u = o.p[j];
            const v = o.p[(j + 1) % o.p.length];
            const d = Math.hypot(u[0] - v[0], u[1] - v[1]);
            if (d > l) {
              l = d;
              a = j;
            }
          }
          const c = o.p.length;
          const u = o.p[a];
          const v = o.p[(a + 1) % c];
          const s = o.p[(a + 2) % c];
          const t = o.p[(a + c - 1) % c];
          g.beginPath();
          const e1 = X([(u[0] + t[0]) / 2, (u[1] + t[1]) / 2]);
          const e2 = X([(v[0] + s[0]) / 2, (v[1] + s[1]) / 2]);
          g.moveTo(e1[0] * 0.85 + e2[0] * 0.15, e1[1] * 0.85 + e2[1] * 0.15);
          g.lineTo(e2[0] * 0.85 + e1[0] * 0.15, e2[1] * 0.85 + e1[1] * 0.15);
          g.strokeStyle = 'rgba(22,49,59,.45)';
          g.stroke();
        }
        if (w.use === 'works' && k % 4 === 0 && z > 1.4) {
          const [x, y] = X([
            o.p.reduce((s, v) => s + v[0], 0) / o.p.length,
            o.p.reduce((s, v) => s + v[1], 0) / o.p.length,
          ]);
          g.beginPath();
          g.arc(x, y, 0.6 * z, 0, 7);
          g.fillStyle = '#3a3f44';
          g.fill();
        }
      });
    }
  }
  for (const w of p.wards) {
    if (w.i >= n && w.use !== 'fields') continue;
    if (w.i < n && w.use === 'fields') continue;
    const [cx, cy] = X(w.p);
    if (cx < -90 || cy < -90 || cx > W + 90 || cy > H + 90) continue;
    for (const t of empty(w.i) && w.i < n
      ? [...w.trees, ...w.houses.filter((_, k) => gone(w, k) && k % 3 === 0).map(o => o.p[0])]
      : w.trees) {
      const [x, y] = X(t);
      g.beginPath();
      g.arc(x, y, Math.max(1, 0.62 * z), 0, 7);
      g.fillStyle = '#6f9560';
      g.fill();
      if (z > 2.2) {
        g.lineWidth = 0.7;
        g.strokeStyle = '#3f6140';
        g.stroke();
      }
    }
  }
  // Rails run out along the first road, once there is somewhere for them to stop.
  const st = p.wards.find(w => w.use === 'station' && w.i < n && year >= w.y);
  if (st && streets[0] && p.in.rings.some(r => r[2] >= 6 && r[0] <= year)) {
    const road = streets[0];
    const end = road[road.length - 1];
    const l: Pt[] = [
      st.p,
      [(st.p[0] + end[0]) / 2 + 8, (st.p[1] + end[1]) / 2 + 8],
      [end[0] + 9, end[1] + 9],
    ];
    line(l, Math.max(1.6, z * 0.75), INK);
    line(l, Math.max(0.8, z * 0.4), '#f1e8cf', [z * 1.1, z * 1.1]);
  }
  const guns = p.in.rings.some(r => r[2] >= 6 && r[0] <= year);
  for (const w of p.walls) {
    if (w.y > year) continue;
    const old = year >= w.upto || guns || dead;
    for (const l of w.lines) {
      if (old) {
        line(l, Math.max(1.2, z * 0.55), '#8f8a78', [z * 2.4, z * 1.5]);
        continue;
      }
      line(l, Math.max(2.6, z * 1.25), INK);
      line(l, Math.max(1.5, z * 0.8), '#b9b3a0');
      if (z > 1.3) {
        for (const v of l) {
          const [x, y] = X(v);
          g.beginPath();
          g.arc(x, y, z * 0.95, 0, 7);
          g.fillStyle = '#cfc9b5';
          g.fill();
          g.lineWidth = Math.max(0.7, z * 0.14);
          g.strokeStyle = INK;
          g.stroke();
        }
      }
    }
    if (!old) {
      for (const t of w.gates) {
        const [x, y] = X(t.p);
        g.save();
        g.translate(x, y);
        g.rotate(t.a);
        g.fillStyle = '#f1e8cf';
        g.fillRect(-1.5 * z, -0.8 * z, 3 * z, 1.6 * z);
        g.fillStyle = '#cfc9b5';
        g.strokeStyle = INK;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.rect(-1.1 * z, s * 1.45 * z - 0.7 * z, 2.2 * z, 1.4 * z);
          g.fill();
          g.stroke();
        }
        g.restore();
      }
    }
  }
}
/** Names of roads and great works, drawn last and always upright. */
export function namePlan(
  g: CanvasRenderingContext2D,
  p: Plan,
  W: number,
  H: number,
  eye: Eye,
  year: number,
  font: string,
) {
  const z = eye.z;
  const put: number[][] = [];
  const say = (t: string, x: number, y: number, ink: string, size = 13.5) => {
    g.font = `600 ${size}px ${font}`;
    const w = g.measureText(t).width / 2 + 5;
    x = Math.max(w + 4, Math.min(W - w - 4, x));
    y = Math.max(12, Math.min(H - 12, y));
    if (put.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < 17)) return;
    put.push([x, y, w]);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(241,236,220,.92)';
    g.strokeText(t, x, y);
    g.fillStyle = ink;
    g.fillText(t, x, y);
  };
  const n = p.size(year);
  for (const w of p.wards) {
    if (w.wonder && w.i < n && w.wonder.y <= year) {
      say(
        w.wonder.name,
        (w.p[0] - eye.x) * z + W / 2,
        (w.p[1] - eye.y) * z + H / 2 - 5 * z - 8,
        w.wonder.gone && w.wonder.gone <= year ? '#6b6f68' : '#7a4a10',
        14,
      );
    }
  }
  for (const s of p.streets) {
    if (s.to) {
      let e: Pt | null = null;
      for (const v of s.p) {
        const x = (v[0] - eye.x) * z + W / 2;
        const y = (v[1] - eye.y) * z + H / 2;
        if (x > 0 && y > 0 && x < W && y < H) e = [x, y];
      }
      const a = s.p[s.p.length - 1];
      const b = s.p[s.p.length - 3];
      for (let k = 0; k <= 40; k++) {
        const x = (b[0] + ((a[0] - b[0]) * k) / 40 - eye.x) * z + W / 2;
        const y = (b[1] + ((a[1] - b[1]) * k) / 40 - eye.y) * z + H / 2;
        if (x > 30 && y > 16 && x < W - 30 && y < H - 16) e = [x, y];
      }
      if (e) say(`To ${s.to}`, e[0], e[1], '#16313b');
    }
  }
}
