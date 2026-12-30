// Forms of rule and laws, read and counted. Usage: tsx scripts/law.ts <seed> <years> [magic|wild]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { formOf } from '../src/sim/forms';
import { SUBJECTS } from '../src/sim/subjects';
import { codeAt, painOf } from '../src/sim/statutes';
const [seed, years] = [+(process.argv[2] ?? 1), +(process.argv[3] ?? 1800)];
const nature = process.argv[4] as 'magic' | undefined;
const w = createWorld({
  seed,
  w: 176,
  h: 110,
  shape: 'continents',
  land: 0.38,
  ...(nature ? { nature } : {}),
});
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const lines: string[] = [];
let revolts = 0;
for (let y = 0; y < years; y++) {
  step(w);
  for (const e of w.out) {
    if (/Revolution in/.test(e.s)) revolts++;
    if (
      e.i > 0 &&
      /reason:|law on|laws|Code|writes the|which means|or “|federation|cross from|have reached|translated|take over|wakes up as|says the banner|Judges|Revolution/.test(
        e.s,
      )
    ) {
      lines.push(`${e.y} (${e.i}) ${plain(e.s)}`);
    }
  }
  w.out.length = 0;
  if (w.year % 300 === 0) {
    const c = new Map<string, number>();
    for (const id of w.alive) {
      const n = formOf(w, w.pol[id], w.pol[id].rule!).name;
      c.set(n, (c.get(n) ?? 0) + 1);
    }
    console.log(
      w.year,
      `books ${w.codes!.filter(Boolean).length}`,
      [...c]
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${v} ${k}`)
        .join(', '),
    );
  }
}
console.log(`\n${lines.length} lines, ${revolts} revolutions`);
const every = Math.max(1, Math.floor(lines.length / +(process.env.SHOW ?? 70)));
console.log(lines.filter((_, i) => i % every === 0).join('\n'));
console.log('\nIdeas');
for (const q of w.ideas!) {
  if (q) {
    console.log(
      q.y,
      q.name,
      'by',
      q.by,
      q.book,
      `“${q.gloss}”`,
      plain(q.why),
      'won',
      q.won.length,
      'gone',
      q.gone,
    );
  }
}
const big = [...w.alive].map(i => w.pol[i]).sort((a, b) => b.cells - a.cells);
for (const p of big.slice(0, 2)) {
  const f = formOf(w, p, p.rule!);
  const c = w.codes![p.law!]!;
  console.log(
    `\n${p.name}, ${p.cells} provinces. ${f.name}. ${f.mean} Since ${p.rule!.y}: ${plain(p.rule!.why)}`,
  );
  console.log('before:', p.rule!.past.map(x => `${x.from}-${x.to} ${x.name}`).join('; '));
  console.log(
    'fx',
    JSON.stringify(c.fx),
    'great',
    JSON.stringify(c.great),
    'regions',
    w
      .codes!.filter(x => x && x.pol === p.id)
      .map(x => `${x!.n}${x!.kept ? ` kept ${x!.kept}` : ''}`)
      .join(', '),
  );
  SUBJECTS.forEach((s, k) => {
    const l = c.laws[k];
    if (l) {
      console.log(
        `  ${s.name}: ${s.stances[l[0]].say}.${l[1] ? ` Punished with ${painOf(w, l[1])}.` : ''} ${l[2]}, ${l[4]}, because ${plain(l[3])}`,
      );
    }
  });
  for (const o of c.odd) {
    console.log(`  * ${plain(o.say)}. (${painOf(w, o.punish)}) ${o.y}, because ${plain(o.why)}`);
  }
}
void codeAt;
