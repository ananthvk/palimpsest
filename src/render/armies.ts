// A banner for every host in the field. Each walks to the nearest of its realm's fights, so fronts seem to move as wars do.
import type { StaticMap } from '../sim/terrain';
import type { Cam } from './overlay';
import { css } from './paint';
import { fig, soldier } from './folk';

export interface Host {
  x: number;
  y: number;
  tx: number;
  ty: number;
  yr: number;
  seen: number;
  born: number;
  color: number;
  big: number;
  side: number;
  tech: number;
  foe: number;
}
const hosts = new Map<number, Host>();
let stamp = -1;
/** `clash` is triples of attacker, defender and place. */
export function musters(
  m: StaticMap,
  year: number,
  clash: number[],
  realm: (id: number) => { color: number; cells: number } | undefined,
  now: number,
  know: Uint8Array,
) {
  if (year === stamp) return;
  if (year < stamp) hosts.clear();
  stamp = year;
  const near = new Map<number, [number, number, number, number]>();
  for (let k = 0; k < clash.length; k += 3) {
    for (let s = 0; s < 2; s++) {
      const id = clash[k + s];
      const c = clash[k + 2];
      const h = hosts.get(id);
      const d = h ? Math.abs(m.sx[c] - h.tx) + Math.abs(m.sy[c] - h.ty) : k;
      const n = near.get(id);
      if (!n || d < n[0]) near.set(id, [d, c, s ? 1 : -1, clash[k + 1 - s]]);
    }
  }
  for (const [id, [d, c, side, foe]] of near) {
    const p = realm(id);
    if (!p) continue;
    const h = hosts.get(id);
    const x = m.sx[c];
    const y = m.sy[c];
    const tech = know[(p as { cap?: number }).cap ?? c];
    if (!h || d > 34) {
      hosts.set(id, {
        x,
        y,
        tx: x,
        ty: y,
        yr: year,
        seen: now,
        born: now,
        color: p.color,
        big: p.cells,
        side,
        tech,
        foe,
      });
    } else {
      h.tx = x;
      h.ty = y;
      h.yr = year;
      h.seen = now;
      h.big = p.cells;
      h.side = side;
      h.color = p.color;
      h.tech = tech;
      h.foe = foe;
    }
  }
}
export function drawHosts(
  g: CanvasRenderingContext2D,
  cam: Cam,
  W: number,
  H: number,
  now: number,
  paused: boolean,
  calm: boolean,
  mark: (id: number, h: Host, x: number, y: number) => void,
) {
  for (const [id, h] of hosts) if (stamp - h.yr > (paused ? 1 : 14)) hosts.delete(id);
  const all = [...hosts].sort((a, b) => b[1].big - a[1].big).slice(0, cam.z < 9 ? 14 : 40);
  const put: number[] = [];
  for (const [id, h] of hosts) {
    if (paused) h.seen = Math.max(h.seen, now - 700);
    if (now - h.seen > 1600) hosts.delete(id);
  }
  for (const [id, h] of all) {
    if (cam.z < 9 && h.big < 30) continue;
    h.x += Math.abs(h.tx - h.x) > 80 ? h.tx - h.x : (h.tx - h.x) * 0.06;
    h.y += (h.ty - h.y) * 0.06;
    let x = (h.x - cam.x) * cam.z + W / 2 + h.side * 9;
    const y = (h.y - cam.y) * cam.z + H / 2;
    if (x < -20 || y < -30 || x > W + 20 || y > H + 30) continue;
    for (let i = 0; i < put.length; i += 2) {
      if (Math.abs(put[i] - x) < 15 && Math.abs(put[i + 1] - y) < 18) x = put[i] + 17;
    }
    put.push(x, y);
    mark(id, h, x, y);
    const k = Math.min(1.7, 0.75 + cam.z * 0.04 + Math.sqrt(h.big) * 0.012);
    const a = Math.min(1, (now - h.born) / 350, (1600 - (now - h.seen)) / 500);
    const wave = calm ? 0 : Math.sin(now / 210 + h.big) * 1.3;
    const f = -h.side;
    g.save();
    g.globalAlpha = Math.max(0, a);
    if (cam.z > 6.5) {
      const s = Math.min(34, 13 + cam.z);
      const n = h.big > 90 ? 4 : h.big > 30 ? 3 : 2;
      const st = calm ? 0 : Math.floor(now / 240);
      for (let i = 0; i < n; i++) {
        fig(
          g,
          soldier(h.tech, i),
          (st + i) & 1,
          css(h.color),
          x + h.side * (4 + i * s * 0.42),
          y + (i % 2 ? 3 : 0) + 2,
          s,
          h.side > 0,
        );
      }
    }
    g.translate(x, y);
    g.scale(k, k);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -19);
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(246,247,238,.85)';
    g.stroke();
    g.lineWidth = 1.7;
    g.strokeStyle = '#16313b';
    g.stroke();
    g.beginPath();
    g.moveTo(0, -19);
    g.quadraticCurveTo(f * 6, -20 + wave, f * 14, -17.5 - wave);
    g.lineTo(f * 10.5, -13.5 - wave * 0.6);
    g.lineTo(f * 14, -9.5 - wave);
    g.quadraticCurveTo(f * 6, -11 + wave, 0, -9.5);
    g.closePath();
    g.lineWidth = 3.6;
    g.strokeStyle = 'rgba(246,247,238,.85)';
    g.stroke();
    g.fillStyle = css(h.color);
    g.fill();
    g.lineWidth = 1.2;
    g.strokeStyle = '#16313b';
    g.stroke();
    g.restore();
  }
}
export const marching = () => hosts.size > 0;
