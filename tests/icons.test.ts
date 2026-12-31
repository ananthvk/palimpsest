// The baked icons are the ones that the drawings make, and every icon that the map can ask for is among them.
import { expect, test } from 'vitest';
import { drawingsPrint } from '../scripts/icons-print';
import { STUMPS } from '../src/game/crossings';
import { CALLED, soldier } from '../src/render/folk';
import { LAIRS, nearestSize, SIZES, WAVES } from '../src/render/icons/sizes';
import { PRINT, TABLE } from '../src/render/icons/table';
import { SPOILED } from '../src/sim/accidents/marks';

const upTo = (n: number) => Array.from({ length: n }, (_, k) => k);

test('the sheet was baked after the last change to a drawing', () => {
  expect(PRINT, 'A drawing has changed. Run `npm run icons` and commit what it writes').toBe(drawingsPrint());
});

test('every icon the map asks for is on the sheet', () => {
  const soldiers = upTo(50).flatMap(tech => upTo(4).map(k => soldier(tech, k)));
  const figures = [...Object.keys(CALLED), 'walker', 'satellite', 'station', ...soldiers];
  const kinds = ['temple', 'learning', 'garden', 'harbour', 'glory'];
  const high = ['air', 'under', 'back', 'tree', 'ice', 'sea'];
  const signs = [
    ...upTo(4).map(k => `camp ${k}`),
    ...upTo(5).map(k => `fort ${k}`),
    ...[1, 2, 3, 5, 6].map(k => `half ${k}`),
    ...['haunt', 'den', 'door', 'traveller', 'ring'].flatMap(q => [`${q} 0`, `${q} 1`]),
    ...upTo(Object.keys(SPOILED).length).map(k => `spoiled ${k}`),
    ...upTo(STUMPS + 1).map(k => `bridge ${k}`),
    ...['lock', 'notice', 'crowd', 'hired', 'spirit'],
  ];
  const wanted = [
    ...upTo(6).flatMap(age => upTo(4).flatMap(t => [`town ${age} ${t}`, `town ${age} ${t} flag`])),
    ...figures.flatMap(k => [`${k} 0`, `${k} 1`]),
    ...kinds.flatMap(k => [`work ${k}`, `work ${k} gone`]),
    ...upTo(5).flatMap(k => [`ruin ${k}`, `ruin ${k} sunk`]),
    ...high.flatMap(k => [`high ${k}`, `high ${k} dark`]),
    ...upTo(WAVES).map(k => `banner ${k}`),
    ...signs.flatMap(k => SIZES.map(size => `${k} @${size}`)),
    ...LAIRS.map(size => `lair @${size}`),
    ...['fir', 'oak', 'jungle', 'olive', 'acacia', 'hut', 'house', 'hall', 'tower'],
    ...upTo(3).map(k => `field ${k}`),
    ...['swords', 'swords edge'],
  ];
  expect(wanted.filter(name => !TABLE[name])).toEqual([]);
});

test('the nearest baked size is used', () => {
  expect(nearestSize([4, 7, 13], 2)).toBe(4);
  expect(nearestSize([4, 7, 13], 8)).toBe(7);
  expect(nearestSize([4, 7, 13], 40)).toBe(13);
});
