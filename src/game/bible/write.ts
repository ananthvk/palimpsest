// Small helpers for writing the world bible.
import { PAGE } from '../../words/pages';
/** A sentence with a full stop, whatever it came with. */
export const said = (s: string) => {
  // Parts that came without a capital are put in order here, also after a link tag.
  const t = s.trim().replace(/(^|[.!?] )(\[\[\w+\|)?([a-z])/g, (_, a, link, c) => a + (link ?? '') + c.toUpperCase());
  return t ? t + (/[.!?”"]$/.test(t) ? '' : '.') : '';
};
export const prose = (all: (string | undefined | false | null)[]) =>
  all
    .filter((s): s is string => !!s)
    .map(said)
    .join(' ');
/** A bullet with a bold beginning. */
export const point = (head: string, rest: string) => `- **${head[0].toUpperCase()}${head.slice(1)}.** ${said(rest)}`;
export const and = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const count = (k: number) =>
  k < 1 ? PAGE.aFewHundred : k < 1000 ? `${Math.round(k)} thousand` : `${(k / 1000).toFixed(1)} million`;
