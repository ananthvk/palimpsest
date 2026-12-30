// The sign of a faith and the figures of its god, drawn from what game/sacred.ts worked out.
import type { Idol, SacredD } from '../game/sacred';

type G = CanvasRenderingContext2D;
const INK = '#16313b';
const css = (c: number) => `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
const shade = (c: number, k: number) => {
  const q = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k)));
  return `rgb(${q(16)},${q(8)},${q(0)})`;
};
export function sign(g: G, d: SacredD['sign'], color: number, size: number) {
  const r = size / 2;
  g.save();
  g.translate(r, r);
  g.fillStyle = css(color);
  g.beginPath();
  g.arc(0, 0, r - 2, 0, 7);
  g.fill();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#fffdf2';
  g.lineWidth = size * 0.045;
  if (d.ring) {
    g.beginPath();
    g.arc(0, 0, r * 0.82, 0, 7);
    g.stroke();
  }
  // One picture stands in the middle. Several are smaller, and go round it.
  const k = d.fold === 1 ? r * 1.05 : r * (d.fold > 3 ? 0.5 : 0.62);
  for (let i = 0; i < d.fold; i++) {
    g.save();
    g.rotate((i * Math.PI * 2) / d.fold);
    g.translate(-k / 2, d.fold === 1 ? -k / 2 : -r * 0.12 - k);
    for (const s of d.strokes) {
      g.beginPath();
      s.p.forEach(([x, y], n) => {
        const q = s.p[n + 1];
        if (!n) g.moveTo(x * k, y * k);
        else if (s.soft && q) g.quadraticCurveTo(x * k, y * k, ((x + q[0]) / 2) * k, ((y + q[1]) / 2) * k);
        else g.lineTo(x * k, y * k);
      });
      g.stroke();
    }
    g.restore();
  }
  g.restore();
}
/** One small figure standing on its block, in a box of W by H. */
export function idol(g: G, d: Idol, W: number, H: number) {
  const base = H - 14;
  const h = (H - 34) * Math.min(1, 0.72 * d.tall + 0.2);
  const x = W / 2;
  const [body, dark, lit] = [css(d.color), shade(d.color, 0.72), shade(d.color, 1.18)];
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  const shape = (fill: string, f: () => void) => {
    g.beginPath();
    f();
    g.fillStyle = fill;
    g.fill();
    g.stroke();
  };
  shape(dark, () => g.rect(x - h * 0.3, base - h * 0.1, h * 0.6, h * 0.1 + 4));
  const [foot, neck] = [base - h * 0.1, base - h * 0.66];
  if (d.wings) {
    for (const s of [-1, 1]) {
      shape(dark, () => {
        g.moveTo(x + s * h * 0.08, neck + h * 0.06);
        g.quadraticCurveTo(x + s * h * 0.5, neck - h * 0.2, x + s * h * 0.46, neck + h * 0.34);
        g.quadraticCurveTo(x + s * h * 0.28, neck + h * 0.22, x + s * h * 0.1, neck + h * 0.34);
        g.closePath();
      });
    }
  }
  // Body: a robe, or a tail for a god of people who fish.
  shape(body, () => {
    g.moveTo(x - h * 0.13, neck);
    g.lineTo(x + h * 0.13, neck);
    if (d.fish) {
      g.quadraticCurveTo(x + h * 0.2, foot - h * 0.25, x + h * 0.03, foot - h * 0.08);
      g.lineTo(x + h * 0.18, foot);
      g.lineTo(x - h * 0.18, foot);
      g.lineTo(x - h * 0.03, foot - h * 0.08);
      g.quadraticCurveTo(x - h * 0.2, foot - h * 0.25, x - h * 0.13, neck);
    } else {
      g.lineTo(x + h * 0.21, foot);
      g.lineTo(x - h * 0.21, foot);
    }
    g.closePath();
  });
  const pairs = d.arms / 2;
  for (let i = 0; i < pairs; i++) {
    for (const s of [-1, 1]) {
      const [ey, hy] = [neck + h * (0.16 + i * 0.05), neck + h * (0.3 - i * 0.2)];
      for (const [w, c] of [
        [h * 0.075 + 3, INK],
        [h * 0.075, lit],
      ] as [number, string][]) {
        g.beginPath();
        g.moveTo(x + s * h * 0.12, neck + h * 0.05);
        g.quadraticCurveTo(x + s * h * (0.3 + i * 0.03), ey, x + s * h * (0.2 + i * 0.09), hy);
        g.lineWidth = w;
        g.strokeStyle = c;
        g.stroke();
      }
      g.lineWidth = 1.6;
      g.strokeStyle = INK;
    }
  }
  const [r, y] = [h * 0.14, neck - h * 0.11];
  for (const s of [-1, 1]) {
    if (d.ears > 0.12) {
      shape(dark, () =>
        g.ellipse(x + s * r * 0.95, y - r * 0.5, r * 0.26, r * (0.35 + d.ears), s * 0.5, 0, 7),
      );
    }
    if (d.horn !== 'none' && d.horn !== 'single') {
      g.beginPath();
      const down = d.horn === 'tusk';
      g.moveTo(x + s * r * 0.5, y + (down ? r * 0.5 : -r * 0.7));
      if (d.horn === 'curl') {
        g.bezierCurveTo(x + s * r * 2.2, y - r * 1.8, x + s * r * 2.3, y + r * 0.3, x + s * r * 1.5, y);
      } else {
        g.quadraticCurveTo(
          x + s * r * 1.5,
          y + (down ? r : -r * 1),
          x + s * r * 1.3,
          y + (down ? r * 0.1 : -r * 2.1),
        );
      }
      if (d.horn === 'branch') {
        g.moveTo(x + s * r * 1.18, y - r * 1.1);
        g.lineTo(x + s * r * 2, y - r * 1.6);
      }
      g.lineWidth = 3.4;
      g.stroke();
      g.lineWidth = 1.6;
    }
  }
  if (d.horn === 'single') {
    shape(lit, () => {
      g.moveTo(x - r * 0.2, y - r * 0.8);
      g.lineTo(x, y - r * 2.3);
      g.lineTo(x + r * 0.2, y - r * 0.8);
    });
  }
  shape(lit, () => g.ellipse(x, y, r, r * 1.12, 0, 0, 7));
  if (d.snout > 0.25) shape(body, () => g.ellipse(x, y + r * 0.45, r * 0.45, r * 0.4, 0, 0, 7));
  const eyes = Math.max(1, Math.min(6, d.eyes));
  g.fillStyle = INK;
  for (let i = 0; i < eyes; i++) {
    const row = Math.floor(i / 2);
    const s = eyes === 1 ? 0 : i % 2 ? 1 : -1;
    g.beginPath();
    g.ellipse(x + s * r * 0.4, y - r * 0.15 - row * r * 0.34, r * 0.13, r * 0.2, 0, 0, 7);
    g.fill();
  }
  if (d.snout <= 0.25) {
    g.beginPath();
    g.moveTo(x - r * 0.3, y + r * 0.55);
    g.lineTo(x + r * 0.3, y + r * 0.55);
    g.stroke();
  }
  g.restore();
}
