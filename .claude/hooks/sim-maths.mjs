// After an edit in src/sim, warn about anything that would make replays differ between browsers.
import { readFileSync } from 'node:fs';
let s = '';
for await (const d of process.stdin) s += d;
const f = JSON.parse(s || '{}').tool_input?.file_path ?? '';
if (!/src\/sim\/[^/]+\.ts$/.test(f)) process.exit(0);
const bad = readFileSync(f, 'utf8')
  .split('\n')
  .flatMap((l, i) => {
    const t = l.replace(/\/\/.*$/, '').replaceAll('2 ** 31', '');
    const m = t.match(
      /Math\.(random|sin|cos|tan|exp|pow|log\d*|hypot|atan2?|cbrt)\b|Date\.now|new Date|performance\.now|[^/*]\*\*[^/*]/,
    );
    return m ? [`${f}:${i + 1} uses ${m[0].trim()}`] : [];
  });
if (bad.length) {
  console.error(
    `The simulation must replay identically in every browser. Use dmath.ts and rng.ts instead.\n${bad.join('\n')}`,
  );
  process.exit(2);
}
