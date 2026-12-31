// A fingerprint of everything that decides how the baked icons look. A test compares it with the one written when they were
// baked. Not run by itself.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const HOME = 'src/render/icons';
export function drawingsPrint(): string {
  const files = [
    `${HOME}/bake.ts`,
    `${HOME}/sizes.ts`,
    ...readdirSync(`${HOME}/drawings`)
      .sort()
      .map(f => `${HOME}/drawings/${f}`),
  ];
  const hash = createHash('sha256');
  for (const f of files) hash.update(readFileSync(f, 'utf8').replaceAll('\r', ''));
  return hash.digest('hex').slice(0, 12);
}
