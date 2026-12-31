// The timeline's sums and the speed control's, which have no page in them.
import { PAGE } from '../src/words/pages';
import { describe, expect, it } from 'vitest';
import { CHOICES, fromSlider, readSpeed, speedWords, toSlider } from '../src/ui/pace';
import { follow, panTo, tickStep, wholeSpan, zoomAt, type Zoom } from '../src/ui/timeline/span';

describe('timeline zoom', () => {
  const year = 3000;
  const whole = wholeSpan(year);
  it('keeps the year under the cursor where it is', () => {
    let z: Zoom = null;
    const at = 0.4;
    const under = whole * at;
    for (let i = 0; i < 12; i++) {
      z = zoomAt(z, 0.8, at, whole, year);
      expect(z!.from + z!.wide * at).toBeCloseTo(under, 6);
    }
    for (let i = 0; i < 20; i++) z = zoomAt(z, 1.25, at, whole, year);
    expect(z).toBeNull();
  });
  it('never leaves history', () => {
    const z = zoomAt(null, 0.05, 0.5, whole, year)!;
    expect(panTo(z, -500, whole, year)!.from).toBe(0);
    const end = panTo(z, 1e6, whole, year)!;
    expect(end.from).toBeLessThan(year);
    expect(end.from + end.wide).toBeGreaterThan(year);
  });
  it('goes along with the playhead only if it was in sight', () => {
    const z = { from: 2900, wide: 110 };
    const on = follow(z, 3000, 3040)!;
    expect(on.from + on.wide).toBeGreaterThan(3040);
    const away = { from: 100, wide: 110 };
    expect(follow(away, 3000, 3040)).toBe(away);
  });
  it('spaces its labels', () => {
    expect(tickStep(3100, 1280)).toBe(200);
    expect(tickStep(20, 1280)).toBe(1);
  });
});
describe('speed', () => {
  it('survives a trip along the slider', () => {
    for (const s of CHOICES) expect(fromSlider(toSlider(s))).toBeCloseTo(s, 6);
  });
  it('moves with every notch', () => {
    for (let i = 0; i < 100; i++) expect(fromSlider((i + 1) / 100)).toBeGreaterThan(fromSlider(i / 100));
  });
  it('reads what people type', () => {
    expect(readSpeed('0.5')).toBe(0.5);
    expect(readSpeed('0,5')).toBe(0.5);
    expect(readSpeed('1/4')).toBe(0.25);
    expect(readSpeed('99999')).toBe(1000);
    for (const t of ['', 'fast', '0', '-3', '1/0']) expect(readSpeed(t)).toBeNull();
  });
  it('is said in words', () => {
    expect(speedWords(0.25)).toBe('one year every 4 seconds');
    expect(speedWords(1)).toBe(PAGE.yearASecond);
    expect(speedWords(8)).toBe('8 years a second');
  });
});
