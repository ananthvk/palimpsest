import { PAGE } from '../words/pages';
// How fast time runs, in years a second: the limits, the slider's scale and the words for it. No page here, so tests can read it.
export const SLOWEST = 0.1;
export const QUICKEST = 1000;
/** The speed of a first visit. */
export const USUAL = 8;
/** Years that fast time stays eased after a prayer. */
export const PATIENT = 12;
/** Common choices, offered beside the box. */
export const CHOICES = [0.1, 0.2, 0.25, 0.5, 1, 2, 4, 8, 15, 30, 60, 100, 300, 1000];

export const clampSpeed = (s: number) => Math.max(SLOWEST, Math.min(QUICKEST, +s.toPrecision(3)));

const RANGE = Math.log10(QUICKEST / SLOWEST);
/** The slider runs from 0 to 1, and each equal step multiplies the speed by the same amount. */
export const toSlider = (s: number) => Math.log10(clampSpeed(s) / SLOWEST) / RANGE;
export const NOTCH = 0.01;
/** Each common choice owns the notch nearest to it, so the slider can land on 8 and not only on 7.9 or 8.3. */
export const fromSlider = (t: number) =>
  CHOICES.find(c => Math.abs(toSlider(c) - t) < NOTCH / 2) ??
  clampSpeed(+(SLOWEST * 10 ** (t * RANGE)).toPrecision(2));

/** Reads what someone typed: "0.5", "0,5" or "1/4". Null if it is no speed at all. */
export function readSpeed(t: string): number | null {
  const [a, b] = t.replace(',', '.').split('/');
  const v = parseFloat(a) / (b === undefined ? 1 : parseFloat(b));
  return Number.isFinite(v) && v > 0 ? clampSpeed(v) : null;
}
/** Above a hundred a computer may not keep up, so the words promise no more than "up to". */
export function speedWords(s: number): string {
  if (s === 1) return PAGE.yearASecond;
  if (s > 1) return `${s >= 100 ? 'up to ' : ''}${s} years a second`;
  const secs = +(1 / s).toFixed(1);
  return secs === 1 ? PAGE.yearASecond : `one year every ${secs} seconds`;
}
