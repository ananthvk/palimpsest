// Which texts are written down in more than one place. Those are the ones that a change forgets, so they belong in one file
// that the others read. Looks at whole string literals with at least one space, or one capital letter, in src, tests and scripts.
// Usage: npx tsx scripts/said-twice.ts [least places=2] [only: tests|all]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const [least = '2', only = 'all'] = process.argv.slice(2);
const files = ['src', 'tests', 'scripts'].flatMap(dir =>
  readdirSync(dir, { recursive: true })
    .map(String)
    .filter(f => /\.(ts|tsx|mjs)$/.test(f))
    .map(f => join(dir, f)),
);
/** Where each text stands. */
const places = new Map<string, string[]>();
const isText = (s: string) => s.length > 3 && /[a-z]/.test(s) && (/^[A-Z][a-z]/.test(s) || /[a-z] [a-z]/.test(s)) && !/[{}<>;=]|^M\d/.test(s);
for (const file of files) {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (n: ts.Node) => {
    const text = ts.isStringLiteralLike(n) ? n.text : ts.isJsxText(n) ? n.text.trim().replace(/\s+/g, ' ') : '';
    if (isText(text)) {
      const at = `${file}:${tree.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
      places.set(text, [...(places.get(text) ?? []), at]);
    }
    ts.forEachChild(n, visit);
  };
  visit(tree);
}
const outside = (at: string) => /^(tests|scripts)/.test(at);
const rows = [...places]
  .filter(([, at]) => new Set(at.map(x => x.split(':')[0])).size >= +least)
  .filter(([, at]) => only === 'all' || at.some(outside))
  .sort((a, b) => b[1].length - a[1].length);
console.log(`${places.size} texts in ${files.length} files, ${rows.length} of them in ${least} files or more`);
for (const [text, at] of rows) console.log(`${String(at.length).padStart(3)} ${text.slice(0, 70).padEnd(70)} ${at.slice(0, 5).join(' ')}`);
