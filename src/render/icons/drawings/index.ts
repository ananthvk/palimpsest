// Every icon that looks the same in every world. A new one is a line in one of these lists. Then run `npm run icons`.
import type { Drawing } from './brush';
import { CROSSINGS } from './bridges';
import { CAMPS } from './camps';
import { COUNTRY } from './country';
import { HIGH } from './high';
import { SIGNS } from './signs';
import { TOWNS } from './towns';
import { TRAVELLERS } from './travellers';
import { WORKS } from './works';

export const DRAWINGS: Drawing[] = [
  ...TOWNS,
  ...TRAVELLERS,
  ...COUNTRY,
  ...WORKS,
  ...CAMPS,
  ...CROSSINGS,
  ...HIGH,
  ...SIGNS,
];
