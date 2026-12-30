import { useMemo } from 'react';
import { DIR, KIND, PEN, hand, page, say, spell } from '../game/glyphs';
import type { Script } from '../sim/letters';

/** Text in a people's own letters, drawn as one shape in the colour of the text around it. */
export function Written({
  s,
  text,
  size = 24,
  wide = 13,
  tall = 8,
  label,
}: {
  s: Script;
  text: string | string[];
  size?: number;
  wide?: number;
  tall?: number;
  label?: string;
}) {
  const key = Array.isArray(text) ? text.join('\n') : text;
  const p = useMemo(
    () => page(hand(s), key.split('\n'), wide, tall),
    [s.seed, s.chain.join(), key, wide, tall],
  );
  return (
    <svg
      className="written"
      viewBox={`-0.15 ${-p.top - 0.12} ${p.w + 0.3} ${p.h + 0.4}`}
      style={{ width: (p.w + 0.3) * size, maxWidth: '100%' }}
      role="img"
      aria-label={label ?? `${key.replace(/\n/g, ', ')}, in their own letters`}
    >
      <path d={p.d} />
    </svg>
  );
}
/** The signs met in some words, each with the sound it stands for. */
export function Letters({ s, words }: { s: Script; words: string[] }) {
  const { h, signs } = useMemo(() => {
    const h = hand(s);
    const n = new Map<string, number>();
    for (const w of words) for (const t of spell(h, w)) n.set(t, (n.get(t) ?? 0) + 1);
    return {
      h,
      signs: [...n]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 24)
        .map(x => x[0])
        .sort(),
    };
  }, [s.seed, s.chain.join(), words.join()]);
  if (h.kind === 'words') return null;
  return (
    <ul className="letters">
      {signs.map(t => (
        <li key={t}>
          <Sign s={s} t={t} />
          <span>{say(t)}</span>
        </li>
      ))}
    </ul>
  );
}
function Sign({ s, t }: { s: Script; t: string }) {
  return <Written s={s} text={t.replace(/\./g, '').replace('Y', 'y')} size={22} label={say(t)} />;
}
export function howWritten(s: Script) {
  const h = hand(s);
  return { kind: KIND[h.kind], dir: DIR[h.dir], pen: PEN[h.pen], down: h.dir === 'down' };
}
