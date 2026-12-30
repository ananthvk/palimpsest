// What calamities a world suffers. Usage: tsx scripts/woes.ts <seed> <years> [magic|wild]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { plain } from '../src/sim/nobles';
import { woesOf } from '../src/sim/calamity';
import { logOf } from '../src/sim/calamity/log';
const nature = process.argv[4] as 'magic' | 'wild' | undefined;
const w = createWorld({
  seed: +(process.argv[2] ?? 7),
  w: 176,
  h: 110,
  shape: 'continents',
  land: 0.38,
  ...(nature ? { nature } : {}),
});
const seen: Record<string, string> = {};
const all = woesOf(w);
for (let y = 0; y < +(process.argv[3] ?? 1500); y++) {
  step(w);
  for (const e of w.out) {
    if (/ships|sailors|The last|for ten years|has had enough/.test(e.s) && w.year % 9 === 0) {
      seen[plain(e.s).slice(0, 14)] = `${e.y} ${plain(e.s)}`;
    }
  }
  w.out.length = 0;
}
const l = logOf(w);
console.log(
  Object.entries(l.count)
    .map(([k, n]) => `${all[k].name} ${n}`)
    .join(', '),
);
console.log('ships', l.ships, 'dead kinds', l.gone.length, 'people', Math.round(w.stats.pop));
for (const b of [...l.worst].sort((a, b) => b.dead - a.dead).slice(0, 12)) {
  console.log(b.y, all[b.k].name, plain(b.at), Math.round(b.dead));
}
console.log(Object.values(seen).slice(0, 24).join('\n'));
