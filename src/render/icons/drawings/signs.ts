// Signs that mark something going on: the banner of an army, crossed swords, the ring round a lair.
import { LAIRS, WAVES } from '../sizes';
import { INK, type Drawing, type G } from './brush';

/** `wave` runs from -1.3 to 1.3 as the cloth swings. */
function banner(g: G, wave: number, tint: string) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -19);
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(246,247,238,.85)';
  g.stroke();
  g.lineWidth = 1.7;
  g.strokeStyle = INK;
  g.stroke();
  g.beginPath();
  g.moveTo(0, -19);
  g.quadraticCurveTo(6, -20 + wave, 14, -17.5 - wave);
  g.lineTo(10.5, -13.5 - wave * 0.6);
  g.lineTo(14, -9.5 - wave);
  g.quadraticCurveTo(6, -11 + wave, 0, -9.5);
  g.closePath();
  g.lineWidth = 3.6;
  g.strokeStyle = 'rgba(246,247,238,.85)';
  g.stroke();
  g.fillStyle = tint;
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = INK;
  g.stroke();
}
/** Two crossed swords, ten units from the middle to each point. */
function swords(g: G, color: string, wide: number) {
  g.lineCap = 'round';
  g.beginPath();
  for (const d of [-10, 10]) {
    g.moveTo(-d, -10);
    g.lineTo(d, 10);
    g.moveTo(d * 0.95, 3.5);
    g.lineTo(d * 0.35, 9.5);
  }
  g.strokeStyle = color;
  g.lineWidth = wide;
  g.stroke();
}
function lair(g: G, r: number) {
  g.fillStyle = '#eef3ef';
  g.strokeStyle = '#a8324a';
  g.lineWidth = 2.4;
  g.beginPath();
  g.arc(0, 0, r, 0, 6.3);
  g.fill();
  g.stroke();
}
export const SIGNS: Drawing[] = [
  ...Array.from({ length: WAVES }, (_, k) => ({
    name: `banner ${k}`,
    scale: 3.4,
    reach: 26,
    draw: (g: G, tint: string) => banner(g, ((k / (WAVES - 1)) * 2 - 1) * 1.3, tint),
  })),
  { name: 'swords', scale: 3, reach: 14, draw: g => swords(g, 'rgb(150,24,44)', 2.6) },
  { name: 'swords edge', scale: 3, reach: 17, draw: g => swords(g, 'rgb(247,244,236)', 6) },
  ...LAIRS.map(r => ({ name: `lair @${r}`, scale: 2.2, reach: r + 3, draw: (g: G) => lair(g, r) })),
];
