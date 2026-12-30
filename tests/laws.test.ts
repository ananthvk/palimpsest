import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { lawsPage } from '../src/game/lawspage';

it('has every law on its handbook page (npx tsx scripts/laws-page.ts writes it)', () => {
  expect(readFileSync('handbook/laws.md', 'utf8')).toBe(lawsPage());
});
