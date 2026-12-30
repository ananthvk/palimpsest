// Poisoned ground, as a sickly bloom over the map. It fades as the ground does.
import { shorter } from '../sim/around';
import { E } from '../ui/engine';
import type { Scene } from '../ui/layers';

export function stains(s: Scene) {
  const all = E.f?.foul;
  if (!s.now2 || !all?.length || E.screen === 'title') return;
  if (!['live', 'realms', 'land', 'people'].includes(E.mode)) return;
  const { g, m, cam, W, H, X, Y } = s;
  const r = cam.z * 1.25;
  g.save();
  g.globalCompositeOperation = 'multiply';
  for (let k = 0; k < all.length; k += 2) {
    const i = all[k];
    const x = X(cam.x + shorter(m, m.sx[i] - cam.x));
    const y = Y(m.sy[i]);
    if (x < -r || y < -r || x > W + r || y > H + r) continue;
    const a = Math.min(0.75, (all[k + 1] / 100) * 0.9);
    const c = g.createRadialGradient(x, y, 0, x, y, r);
    c.addColorStop(0, `rgba(190,186,40,${a})`);
    c.addColorStop(1, 'rgba(190,186,40,0)');
    g.fillStyle = c;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.restore();
}
