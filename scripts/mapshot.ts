// Draws maps as plain pictures, without a browser: country, rivers and goods. For looking at many settings at once.
// Usage: npx tsx scripts/mapshot.ts out.ppm '{"shape":"earth","w":196,"h":98}' '{"make":{"moons":4}}' ...
import { MAPS } from './setup';
import { writeFileSync } from 'node:fs';
import { buildMap, type MapConfig } from '../src/sim/terrain';
import { ready } from '../src/sim/earth';

const COLOR = [
  0x4a7f92, 0x79aab5, 0xf2f6f7, 0xb9beae, 0x5a7a62, 0x5f8a50, 0xa3b56a, 0xc4b98a, 0xe6cf98, 0xc9b25a,
  0x2f6b3c, 0x8a8074, 0x4f8a7a, 0xa39a5a,
];
const ORE = [0, 0xc07a4a, 0x40464a, 0xf0c020, 0xffffff, 0x7a4a20, 0xeeeeff, 0xd04a20, 0xb040b0, 0xff2060];
const [out, ...specs] = process.argv.slice(2);
const Z = 4;
const tiles: { w: number; h: number; px: Uint8Array }[] = [];
for (const s of specs.length ? specs : ['{}']) {
  const cfg: MapConfig = { seed: 7, ...MAPS.played, ...JSON.parse(s) };
  await ready(cfg);
  const t = performance.now();
  const m = buildMap(cfg);
  const px = new Uint8Array(m.w * Z * m.h * Z * 3);
  for (let y = 0; y < m.h * Z; y++) {
    for (let x = 0; x < m.w * Z; x++) {
      const i = Math.floor(y / Z) * m.w + Math.floor(x / Z);
      const e = m.hm[Math.floor((y / Z) * 6) * m.hw + Math.floor((x / Z) * 6)];
      let c = e > 0 ? COLOR[m.land[i] ? m.biome[i] : 6] : COLOR[e > -0.12 ? 1 : 0];
      if (m.land[i] && m.flux[i] > 12 && x % Z < 1 + m.flux[i] / 30 && y % Z < 1 + m.flux[i] / 30) {
        c = 0x2050a0;
      }
      if (process.env.GOODS && m.res[i] && x % Z > 1 && y % Z > 1) c = ORE[m.res[i]] ?? 0x000000;
      const l = e > 0 ? 1 - 0.35 * e : 1;
      const k = (y * m.w * Z + x) * 3;
      px[k] = ((c >> 16) & 255) * l;
      px[k + 1] = ((c >> 8) & 255) * l;
      px[k + 2] = (c & 255) * l;
    }
  }
  console.log(s, `${m.landCells.length} land cells, ${Math.round(performance.now() - t)} ms`);
  tiles.push({ w: m.w * Z, h: m.h * Z, px });
}
const cols = Math.ceil(Math.sqrt(tiles.length));
const W = Math.max(...tiles.map(t => t.w));
const H = Math.max(...tiles.map(t => t.h));
const all = new Uint8Array(W * cols * H * Math.ceil(tiles.length / cols) * 3);
tiles.forEach((t, n) => {
  for (let y = 0; y < t.h; y++) {
    all.set(
      t.px.subarray(y * t.w * 3, (y + 1) * t.w * 3),
      ((Math.floor(n / cols) * H + y) * W * cols + (n % cols) * W) * 3,
    );
  }
});
writeFileSync(
  out,
  Buffer.concat([Buffer.from(`P6 ${W * cols} ${H * Math.ceil(tiles.length / cols)} 255\n`), all]),
);
