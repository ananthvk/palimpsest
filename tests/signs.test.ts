// Each map shows only the icons that belong to it, and the player's choice for one map leaves the others alone.
import { afterEach, describe, expect, it, vi } from 'vitest';

// The engine needs a page around it, and the table of icons only asks it which map is open.
vi.mock('../src/ui/engine', () => ({ E: { screen: 'play', mode: 'live' } }));
const signs = await import('../src/ui/map/signs');
const { MODES } = await import('../src/render/paint');
const { hidden, hideAll, offered, shownOn, SIGNS, tick, asItWas, altered } = signs;

describe('the icons of each map', () => {
  afterEach(() => MODES.forEach(m => asItWas(m.key)));

  it('leaves the maps of the land itself plain, but for names', () => {
    for (const map of ['land', 'climate', 'winds', 'goods'] as const) {
      const shown = SIGNS.filter(s => shownOn(map, s.key)).map(s => s.key);
      expect(shown, map).toEqual(['names']);
    }
  });
  it('shows temples on the map of faiths, and roads without carts on the map of trade', () => {
    expect(shownOn('faiths', 'temples')).toBe(true);
    expect(shownOn('trade', 'roads')).toBe(true);
    expect(shownOn('trade', 'carts')).toBe(false);
  });
  it('keeps a choice to the map it was made on', () => {
    tick('trade', 'carts', true);
    expect(shownOn('trade', 'carts')).toBe(true);
    expect(shownOn('climate', 'carts')).toBe(false);
    asItWas('trade');
    expect(shownOn('trade', 'carts')).toBe(false);
    expect(altered('trade')).toBe(false);
  });
  it('hides all icons of one map, keeps the names, and remembers what was chosen', () => {
    tick('live', 'ruins', false);
    hideAll('live', true);
    expect(SIGNS.filter(s => shownOn('live', s.key)).map(s => s.key)).toEqual(['names']);
    expect(hidden('faiths')).toBe(false);
    hideAll('live', false);
    expect(shownOn('live', 'towns')).toBe(true);
    expect(shownOn('live', 'ruins')).toBe(false);
  });
  it('offers what fits a map first', () => {
    expect(offered('faiths')[0].key).toBe('temples');
    expect(offered('night').every(s => s.night)).toBe(true);
  });
});
