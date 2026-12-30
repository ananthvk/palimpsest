// Writes handbook/laws.md from the table of laws itself, so that the page cannot fall behind.
// npx tsx scripts/laws-page.ts
import { writeFileSync } from 'node:fs';
import { lawsPage } from '../src/game/lawspage';

writeFileSync('handbook/laws.md', lawsPage());
