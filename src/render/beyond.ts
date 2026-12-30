// Worlds that people left for. The kind of world is what the simulation says it is; the coasts and clouds come from its name.
import { Noise } from '../sim/noise';
type G = CanvasRenderingContext2D;
type C = [number, number, number];
/** Deep, shallow, shore, inland, height, cap. By Home.kind: garden, ocean, dust, ice. */
const SKIN: C[][] = [
  [
    [24, 62, 84],
    [58, 116, 134],
    [201, 188, 140],
    [104, 142, 92],
    [132, 122, 96],
    [240, 245, 246],
  ],
  [
    [18, 54, 88],
    [44, 110, 142],
    [214, 202, 160],
    [96, 148, 118],
    [120, 140, 110],
    [236, 244, 248],
  ],
  [
    [92, 58, 44],
    [150, 98, 66],
    [186, 130, 84],
    [206, 156, 104],
    [170, 112, 76],
    [232, 220, 206],
  ],
  [
    [70, 104, 132],
    [142, 178, 196],
    [196, 216, 224],
    [222, 234, 238],
    [178, 200, 212],
    [250, 252, 253],
  ],
];
const SEA = [0.02, 0.2, -0.32, -0.12];
const CAP = [0.86, 0.92, 0.94, 0.55];
/** `n` is people in thousands: enough of them, and the night side has lights. */
export function drawBeyond(
  g: G,
  W: number,
  H: number,
  q: { seed: number; kind: number; n: number; ring: boolean },
) {
  g.fillStyle = '#0f2029';
  g.fillRect(0, 0, W, H);
  const N = new Noise(q.seed);
  const at = (k: number) => ((Math.imul(q.seed ^ (k * 2654435761), 1597334677) >>> 0) % 10007) / 10007;
  for (let k = 0; k < 50; k++) {
    g.fillStyle = `rgba(255,255,255,${0.15 + at(k) * 0.55})`;
    g.fillRect(at(k + 60) * W, at(k + 120) * H, 1.1, 1.1);
  }
  const r = Math.min(W, H) * (q.ring ? 0.31 : 0.38);
  const dpr = g.getTransform().a || 1;
  const D = Math.max(2, Math.round(r * 2 * dpr));
  const cv = document.createElement('canvas');
  cv.width = cv.height = D;
  const c = cv.getContext('2d')!;
  const im = c.createImageData(D, D);
  const S = SKIN[q.kind];
  const sea = SEA[q.kind];
  const cap = CAP[q.kind];
  const lit = Math.max(0, Math.min(1, (Math.log10(Math.max(1, q.n)) - 2) / 3.6));
  const tilt = at(200) * 0.7 - 0.35;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const oct = (x: number, y: number) =>
    N.at(x, y) + 0.5 * N.at(x * 2 + 9, y * 2) + 0.25 * N.at(x * 4, y * 4 + 5) + 0.13 * N.at(x * 8, y * 8);
  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const u = ((x + 0.5) / D) * 2 - 1;
      const v = ((y + 0.5) / D) * 2 - 1;
      const d = u * u + v * v;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d);
      const a = u * ct + v * st;
      const b = v * ct - u * st;
      const h = oct(a * 1.5 + z * 1.1 + 20, b * 1.7 - z * 0.7 + 20);
      const cold = Math.abs(b) + 0.12 * N.at(a * 5, z * 5 + 40);
      let k: C =
        cold > cap
          ? S[5]
          : h < sea - 0.22
            ? S[0]
            : h < sea
              ? S[1]
              : h < sea + 0.07
                ? S[2]
                : h < sea + 0.42
                  ? S[3]
                  : S[4];
      if (q.kind !== 2 && N.at(a * 3 + 70, b * 7 + z * 2) + 0.4 * N.at(a * 8, b * 16) > 0.36) {
        k = [(k[0] + 510) / 3, (k[1] + 510) / 3, (k[2] + 510) / 3];
      }
      const sun = -0.62 * u - 0.42 * v + 0.66 * z;
      const l = Math.max(0.09, Math.min(1.08, 0.12 + sun * 1.05));
      const i = (y * D + x) * 4;
      const town =
        sun < 0.02 &&
        h > sea &&
        cold < cap &&
        N.at(a * 21 + 7, b * 21 + z * 13) > 0.62 - lit * 0.5 &&
        lit > 0;
      im.data[i] = town ? 255 : k[0] * l;
      im.data[i + 1] = town ? 214 : k[1] * l;
      im.data[i + 2] = town ? 130 : k[2] * l + 8;
      im.data[i + 3] = 255 * Math.min(1, ((1 - Math.sqrt(d)) * D) / 2.4);
    }
  }
  c.putImageData(im, 0, 0);
  const X = W / 2;
  const Y = H / 2;
  const glow = g.createRadialGradient(X, Y, r * 0.96, X, Y, r * 1.14);
  const T = S[q.kind === 2 ? 3 : 1];
  glow.addColorStop(0, `rgba(${T},0.5)`);
  glow.addColorStop(1, `rgba(${T},0)`);
  g.fillStyle = glow;
  g.beginPath();
  g.arc(X, Y, r * 1.14, 0, 7);
  g.fill();
  const ring = (from: number, to: number) => {
    g.lineWidth = r * 0.05;
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = `rgba(214,202,176,${[0.55, 0.3, 0.6, 0.25][k]})`;
      g.beginPath();
      g.ellipse(X, Y, r * (1.3 + k * 0.09), r * (0.3 + k * 0.022), tilt, from, to);
      g.stroke();
    }
  };
  if (q.ring) ring(Math.PI, Math.PI * 2);
  g.drawImage(cv, X - r, Y - r, r * 2, r * 2);
  if (q.ring) ring(0, Math.PI);
}
