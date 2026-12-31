// Says whether the baked icons are the ones that the drawings make now. Part of `npm run check` and of the commit hook.
// Usage: npx tsx scripts/icons-fresh.ts [--quiet]
import { PRINT } from '../src/render/icons/table';
import { drawingsPrint } from './icons-print';

if (PRINT !== drawingsPrint()) {
  if (!process.argv.includes('--quiet')) {
    console.error(
      'A drawing in src/render/icons has changed since the icons were baked. Run `npm run icons`.',
    );
  }
  process.exit(1);
}
