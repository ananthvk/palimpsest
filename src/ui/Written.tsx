import { useMemo } from 'react';
import { E } from './engine';
import { nature } from '../game/nature';
import { DIR, KIND, drawSign, hand, page, pictured, say, spell, type Hand, type Page } from '../game/glyphs';
import { SHOWS } from '../game/script/pictures';
import { slate } from '../render/slate';
import type { Script } from '../sim/letters';
import type { Surface } from '../sim/surfaces';

export const handOf = (s: Script): Hand => hand(s, nature(E.m!));
/** Changes whenever the letters do. */
export const scriptKey = (s: Script) =>
  `${s.seed}${s.steps.length}${s.steps[s.steps.length - 1].y}${s.chain.length}`;

/** Text in a people's own letters, drawn as one shape in the colour of the text around it. */
export function Written({
  s,
  text,
  size = 24,
  wide = 13,
  tall = 8,
  label,
  maxHigh,
}: {
  s: Script;
  text: string | string[];
  size?: number;
  wide?: number;
  tall?: number;
  label?: string;
  /** The most room the writing may take downward, in pixels. */ maxHigh?: number;
}) {
  const key = Array.isArray(text) ? text.join('\n') : text;
  const p = useMemo(() => page(handOf(s), key.split('\n'), wide, tall), [scriptKey(s), key, wide, tall]);
  const fit = maxHigh ? Math.min(size, maxHigh / (p.h + 0.4)) : size;
  return (
    <svg
      className="written"
      viewBox={`-0.15 ${-p.top - 0.12} ${p.w + 0.3} ${p.h + 0.4}`}
      style={{ width: (p.w + 0.3) * fit, maxWidth: '100%' }}
      role="img"
      aria-label={label ?? `${key.replace(/\n/g, ', ')}, in their own letters`}
    >
      <path d={p.d} />
    </svg>
  );
}
/** A page of letters on the thing it was written on: clay, leaf, slab or scroll. */
export function OnSlate({
  p,
  on,
  down = false,
  seed,
  size = 23,
  label,
}: {
  p: Page;
  on: Surface;
  down?: boolean;
  seed: number;
  size?: number;
  label: string;
}) {
  const t = useMemo(() => slate(on, p, down, seed), [p, on, down, seed]);
  return (
    <svg
      className={`slate ${t.glow ? 'glow' : ''}`}
      viewBox={t.box.map(v => v.toFixed(2)).join(' ')}
      style={{ width: t.box[2] * size, maxWidth: '100%' }}
      role="img"
      aria-label={label}
    >
      {/* Shapes made by render/slate.ts out of numbers. No text from anywhere goes in. */}
      <g dangerouslySetInnerHTML={{ __html: t.under }} />
      {t.lit && <path d={p.d} fill={t.lit} opacity=".7" transform="translate(.035 .045)" />}
      <path d={p.d} fill={t.ink} />
      {t.over && <g dangerouslySetInnerHTML={{ __html: t.over }} />}
    </svg>
  );
}
/** The signs met in some words, each with the sound it stands for. */
export function Letters({ s, words }: { s: Script; words: string[] }) {
  const { h, signs } = useMemo(() => {
    const h = handOf(s);
    const n = new Map<string, number>();
    for (const w of words) for (const t of spell(h, w)) n.set(t, (n.get(t) ?? 0) + 1);
    const most = [...n].sort((a, b) => b[1] - a[1]).slice(0, 24);
    return { h, signs: most.map(x => x[0]).sort() };
  }, [scriptKey(s), words.join()]);
  if (h.kind === 'words') return null;
  return (
    <ul className="letters">
      {signs.map(t => {
        const g = h.of(t);
        const was = pictured(h, t);
        return (
          <li key={t} title={was && !was.like ? `Began as a picture of ${SHOWS[was.what]}` : undefined}>
            <svg
              className="written"
              viewBox={`-0.2 -0.35 ${g.w + 0.4} 1.75`}
              style={{ width: (g.w + 0.4) * 22 }}
              role="img"
              aria-label={say(t)}
            >
              <path d={drawSign(g, h.rules)} />
            </svg>
            <span>{say(t)}</span>
          </li>
        );
      })}
    </ul>
  );
}
export function howWritten(s: Script) {
  const h = handOf(s);
  return { kind: KIND[h.kind], dir: DIR[h.dir], down: h.dir === 'down' };
}
