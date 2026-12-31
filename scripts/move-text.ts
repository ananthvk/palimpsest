// Moves texts out of the code into a file of words: every place that writes the text reads the name instead.
// Usage: npx tsx scripts/move-text.ts moves.json
// moves.json is a list of { "text": "Open this event", "as": "SAY.openEvent", "from": "src/words/screen.ts", "in": ["src/ui"] }.
// "in" is optional and limits the move to paths that start so. Write the words into their file first: this only changes the
// places that use them. Only whole texts are moved. A sentence with a value in the middle has to be done by hand.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import ts from 'typescript';

interface Move {
  text: string;
  as: string;
  from: string;
  in?: string[];
}
const moves: Move[] = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const files = ['src', 'tests', 'scripts'].flatMap(dir =>
  readdirSync(dir, { recursive: true })
    .map(String)
    .filter(f => /\.(ts|tsx|mjs)$/.test(f))
    .map(f => join(dir, f)),
);
const used = new Map<Move, number>();

/** The path one file uses to import another. Plain node needs the ending, the bundler does not want it. */
function route(file: string, target: string) {
  const path = relative(dirname(file), target);
  const dotted = path.startsWith('.') ? path : `./${path}`;
  return file.endsWith('.mjs') ? dotted : dotted.replace(/\.ts$/, '');
}
/** A place where a text can become a name: not a key, not a type, not an import. */
function movable(node: ts.Node) {
  const up = node.parent;
  if (ts.isImportDeclaration(up) || ts.isExportDeclaration(up) || ts.isLiteralTypeNode(up)) return false;
  return !(ts.isPropertyAssignment(up) && up.name === node);
}
/** Adds a name to the imports of a file, unless it is there. */
function imported(code: string, name: string, path: string) {
  const line = new RegExp(`import \\{([^}]*)\\} from '${path.replace(/[.]/g, '\\.')}';`);
  const found = code.match(line);
  if (found) {
    const names = found[1].split(',').map(x => x.trim());
    return names.includes(name)
      ? code
      : code.replace(line, `import { ${[...names.filter(Boolean), name].join(', ')} } from '${path}';`);
  }
  const first = code.search(/^import /m);
  // Without imports it goes below the comment that opens the file.
  const at = first < 0 ? code.match(/^(\/\/[^\n]*\n)*/)![0].length : first;
  return `${code.slice(0, at)}import { ${name} } from '${path}';\n${code.slice(at)}`;
}

for (const file of files) {
  const old = readFileSync(file, 'utf8');
  const mine = moves.filter(
    m =>
      m.from !== file && (!m.in || m.in.some(p => file.startsWith(p))) && old.includes(m.text.split(' ')[0]),
  );
  if (!mine.length) continue;
  const tree = ts.createSourceFile(
    file,
    old,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const swaps: [number, number, string][] = [];
  const needs = new Map<string, string>();
  const swap = (move: Move, from: number, to: number, text: string) => {
    swaps.push([from, to, text]);
    needs.set(move.as.split(/[.([]/)[0], move.from);
    used.set(move, (used.get(move) ?? 0) + 1);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) && movable(node)) {
      const move = mine.find(m => m.text === node.text);
      if (move) {
        swap(move, node.getStart(), node.end, ts.isJsxAttribute(node.parent) ? `{${move.as}}` : move.as);
      }
    } else if (ts.isJsxText(node)) {
      const said = node.text.trim();
      const move = mine.find(m => m.text === said.replace(/\s+/g, ' '));
      const start = node.pos + node.text.indexOf(said);
      if (move) swap(move, start, start + said.length, `{${move.as}}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  if (!swaps.length) continue;
  let code = old;
  for (const [from, to, text] of swaps.sort((a, b) => b[0] - a[0])) {
    code = code.slice(0, from) + text + code.slice(to);
  }
  for (const [name, from] of needs) code = imported(code, name, route(file, from));
  writeFileSync(file, code);
  console.log(`${file}: ${swaps.length}`);
}
for (const move of moves) if (!used.get(move)) console.log(`nobody says: ${move.text}`);
