// Bakes the standard icons of the map (src/render/icons/drawings) into one picture and a table of where each lies on it.
// Run it after changing or adding a drawing, and commit what it writes. Usage: npm run icons
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser, tellErrors } from './browser.mjs';
import { drawingsPrint } from './icons-print.ts';

const OUT = 'src/render/icons';
const vite = await createServer({ server: { port: 4199 }, logLevel: 'error' });
await vite.listen();
const root = vite.resolvedUrls.local[0];
const browser = await openBrowser(false);
try {
  const page = await browser.newPage();
  tellErrors(page);
  // An empty page of the same site, so that nothing of the game runs beside the baking.
  await page.route('**/empty', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(`${root}empty`);
  const { sheet, table } = await page.evaluate(() => import('/src/render/icons/bake.ts').then(m => m.bake()));
  const bytes = Buffer.from(sheet.split(',')[1], 'base64');
  writeFileSync(`${OUT}/sheet.webp`, bytes);
  const lines = Object.entries(table).map(([name, q]) => {
    const parts = [`at: [${q.at.join(', ')}]`, ...(q.tint ? [`tint: [${q.tint.join(', ')}]`] : [])];
    return `  '${name}': { ${parts.join(', ')} },`;
  });
  writeFileSync(
    `${OUT}/table.ts`,
    `// Written by scripts/bake-icons.mjs. Do not edit: change a drawing and run \`npm run icons\`.
import type { Entry } from './bake';

/** Tells whether the drawings have changed since. */
export const PRINT = '${drawingsPrint()}';
// prettier-ignore
export const TABLE: Record<string, Entry> = {
${lines.join('\n')}
};
`,
  );
  console.log(`${lines.length} icons on one sheet of ${Math.round(bytes.length / 1024)} kB`);
} finally {
  await browser.close();
  await vite.close();
}
