// Draws every living thing of one world on one sheet. Run with: node scripts/plates.mjs <seed> <earth|magic|wild> <out.png> [beasts|plants|rest]
import { buildMap } from '../src/sim/terrain';
import { natureOf } from '../src/sim/nature';
import { beast, globe, matter, person, plant } from '../src/render/life';
(window as unknown as { plates: unknown }).plates = (seed: number, kind: string, what: string) => {
  const cfg = {
    seed,
    shape: 'continents' as const,
    w: 136,
    h: 86,
    land: 0.38,
    ...(kind === 'earth' ? {} : { nature: kind as 'magic' }),
  };
  const m = buildMap(cfg);
  const n = natureOf(cfg, m);
  const W = 230;
  const H = 170;
  const box = (t: string, f: (g: CanvasRenderingContext2D) => void) => {
    const d = document.createElement('figure');
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    c.style.width = W + 'px';
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    f(g);
    d.append(c, t);
    document.body.append(d);
  };
  document.body.style.cssText =
    'display:flex;flex-wrap:wrap;gap:6px;font:13px sans-serif;background:#eef3ef;margin:8px';
  const st = document.createElement('style');
  st.textContent = 'figure{margin:0;background:#e1eae6;text-align:center}canvas{display:block}';
  document.head.append(st);
  if (what === 'beasts') {
    for (const x of n.beasts.filter(x => !x.died)) {
      box(`${x.name} ${x.size.toFixed(1)}m`, g => beast(g, x, W, H));
    }
  }
  if (what === 'plants') {
    for (const p of n.plants) box(`${p.name} ${p.form} ${p.use}`, g => plant(g, p, W, H));
  }
  if (what === 'rest') {
    box(n.world, g => globe(g, m, n, W, H, 0.5));
    for (const q of n.matter) box(`${q.name} ${q.kind}`, g => matter(g, q, W, H));
    for (const f of n.folk) {
      for (let k = 0; k < 3; k++) {
        box(f.name, g => person(g, f, f.beast < 0 ? 4 : n.beasts[f.beast].body.legs, W, H, k));
      }
    }
  }
};
