// Which texts are written down in more than one place. Those are the ones that a change forgets, so they belong in a file of
// words that the others read, see handbook/words.md. It looks at whole texts and at templates, where {} stands for a value.
// `tests/words.test.ts` uses the same search and fails when a sentence of four words or more stands in two places.
// Usage: npx tsx scripts/said-twice.ts [least words=3] [books: also look inside the worlds of fiction and our own past]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

/** Worlds from books and our own past. Each is a book of its own, where names of places and faiths come up again and again. */
const BOOKS = /^src\/sim\/(fiction|real)\//;

/** All code in the given folders. */
export const codeIn = (...folders: string[]) =>
  folders.flatMap(dir =>
    readdirSync(dir, { recursive: true })
      .map(String)
      .filter(f => /\.(ts|tsx|mjs)$/.test(f))
      .map(f => join(dir, f)),
  );

/** The code that has to keep every sentence in one place. */
export const kept = () => codeIn('src', 'tests').filter(f => !BOOKS.test(f));

/** Every text in some files, with the places where it stands. */
export function textsIn(files: string[]) {
  const places = new Map<string, string[]>();
  for (const file of files) {
    const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, kind);
    const visit = (n: ts.Node): void => {
      let text = '';
      if (ts.isStringLiteralLike(n) || ts.isJsxText(n)) text = n.text;
      else if (ts.isTemplateExpression(n)) text = [n.head.text, ...n.templateSpans.map(s => s.literal.text)].join('{}');
      text = text.trim().replace(/\s+/g, ' ');
      if (/[a-z]{2}/.test(text)) {
        const at = `${file}:${tree.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
        places.set(text, [...(places.get(text) ?? []), at]);
      }
      ts.forEachChild(n, visit);
    };
    visit(tree);
  }
  return places;
}

/** Things with spaces in them that nobody reads: styles, drawings, types and paths. */
const isCode = (text: string) => /[<>=;#]|\d(px|deg|%)|^M\d|: \{\}|^\(prefers-|^[a-z]+(-[a-z]+)* [a-z]+-/.test(text);
const wordsIn = (text: string) => text.replace(/\{\}/g, ' ').match(/[A-Za-z’']+/g)?.length ?? 0;

/** The texts of at least so many words that stand in more than one place. */
export const saidTwice = (files: string[], least: number) =>
  [...textsIn(files)]
    .filter(([text, at]) => at.length > 1 && !isCode(text) && wordsIn(text) >= least)
    .sort((a, b) => b[1].length - a[1].length);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [least = '3', books] = process.argv.slice(2);
  const rows = saidTwice(
    codeIn('src', 'tests', 'scripts').filter(f => books || !BOOKS.test(f)),
    +least,
  );
  console.log(`${rows.length} texts of ${least} words or more stand in two places or more`);
  for (const [text, at] of rows) console.log(`${String(at.length).padStart(3)} ${text.slice(0, 80)}\n      ${at.slice(0, 6).join(' ')}`);
}
