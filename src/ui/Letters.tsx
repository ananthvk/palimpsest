// The writing of a people: a page of it on what they write on, why the letters look so, and how each came to its shape.
import { useMemo } from 'react';
import './css/letters.css';
import { E } from './engine';
import { nature } from '../game/nature';
import { DIR, KIND, page, pictured, say, specimen, telling, type Hand as Pen } from '../game/glyphs';
import { SHOWS } from '../game/script/pictures';
import { because, came } from '../game/script/why';
import { local } from '../sim/nature';
import { surfaces } from '../sim/surfaces';
import type { Script, Step } from '../sim/letters';
import { Letters, OnSlate, handOf, scriptKey } from './Written';
import { Go } from './Inspector';
import type { CulV, CultureD } from '../protocol';

const nameOf = (c: number) => E.culs.get(c)?.name ?? 'first writers';
const People = ({ id }: { id: number }) => (
  <Go k="culture" id={id}>
    {nameOf(id)}
  </Go>
);
export function Hand({ v, d }: { v: CulV; d: CultureD }) {
  const s = v.scr;
  if (!s) {
    return (
      <p>
        {v.died
          ? 'They never wrote anything down. The words above were heard by others.'
          : 'They have no letters yet. What they know, someone has to remember.'}
      </p>
    );
  }
  const text = d.lore.song
    ? d.lore.song.lines.map(x => x[0].replace(/[?.,]/g, ''))
    : d.words.slice(0, 6).map(x => x[1]);
  const words = [...d.words.map(x => x[1]), ...text.flatMap(x => x.split(' ')), ...d.names];
  return (
    <>
      <Sheet s={s} text={text} id={v.id} />
      <p className="under">
        {d.lore.song ? 'The song above, as they write it' : 'Six of the words above, as they write them'}
      </p>
      <Reasons s={s} />
      <p>
        <Origin v={v} d={d} />
      </p>
      <Letters s={s} words={words} />
      <Life s={s} words={words} id={v.id} />
    </>
  );
}
function Sheet({ s, text, id }: { s: Script; text: string[]; id: number }) {
  const h = handOf(s);
  const p = useMemo(() => page(h, text, 13, 10), [h, text.join()]);
  return (
    <figure className="sheet">
      <OnSlate
        p={p}
        on={h.on}
        down={h.dir === 'down'}
        seed={s.seed ^ id}
        label="Their own words, in their own letters"
      />
    </figure>
  );
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
function Reasons({ s }: { s: Script }) {
  const h = handOf(s);
  const all = surfaces(nature(E.m!));
  const past = s.steps.slice(0, -1).map(q => all.get(q.on)!);
  return (
    <p>
      {cap(h.on.name)}, written on with {h.on.by}. {because(h.on, h.rules, past)}. {KIND[h.kind]}.{' '}
      {DIR[h.dir]}.
    </p>
  );
}
function Origin({ v, d }: { v: CulV; d: CultureD }) {
  const s = v.scr!;
  const by = d.script?.by ? <People id={d.script.by} /> : null;
  return (
    <>
      {s.how === 'own' ? (
        `They thought of it themselves, around year ${s.y}`
      ) : s.how === 'parent' ? (
        <>Handed down from the {by}</>
      ) : s.how === 'faith' ? (
        <>
          Taught by priests in year {s.y}, in the letters of the {by}
        </>
      ) : (
        <>
          Learned from the {by} around year {s.y}
        </>
      )}
      .{s.lost ? ` None of them has been able to read since year ${s.lost}.` : ''}
      {v.died
        ? d.script?.kept
          ? ' Others still use it.'
          : d.script?.readers.length
            ? ' No one uses it now, but its cousins might be made out.'
            : ' No one alive can read it.'
        : ''}
    </>
  );
}
/** The steps worth a picture: the first, the last, and every change of what was written on. */
function milestones(steps: Step[], most: number): number[] {
  const all = steps.map((_, i) => i);
  const big = all.filter(i => !i || i === steps.length - 1 || steps[i].on !== steps[i - 1].on);
  const rest = all.filter(i => !big.includes(i));
  return [...big, ...rest].slice(0, Math.max(most, 2)).sort((a, b) => a - b);
}
/** The family history of a few letters, from the picture they began as to what is written today. */
function Life({ s, words, id }: { s: Script; words: string[]; id: number }) {
  const h = handOf(s);
  const n = nature(E.m!);
  const all = surfaces(n);
  const signs = useMemo(() => telling(h, words), [scriptKey(s), words.join()]);
  if (!signs.length) return null;
  const shown = milestones(s.steps, 6);
  const cousins = [...E.culs.values()].filter(
    c => c.id !== id && !c.died && c.scr && !c.scr.lost && c.scr.seed === s.seed,
  );
  return (
    <div className="penlife">
      <h4>How the letters came to look like this</h4>
      <ol>
        <li>
          <Specimen h={h} signs={signs} n={0} seed={1} />
          <p>
            {signs
              .map(
                (t, i) =>
                  `${i ? '' : 'The sign for '}${say(t)}${i ? ' as' : ' began as a picture of'} ${local(E.m!, SHOWS[pictured(h, t)!.what])}`,
              )
              .join(', ')}
            . Each is the first sound of the word the {nameOf(s.steps[0].c)} had for it.
          </p>
        </li>
        {shown.map(i => {
          const q = s.steps[i];
          const on = all.get(q.on)!;
          const same = i > 0 && s.steps[i - 1].on === q.on;
          return (
            <li key={i}>
              <Specimen h={h} signs={signs} n={i + 1} seed={s.seed + i} />
              <p>
                <b>Year {q.y}.</b> {came(q, on, nameOf, same)}.
                {!same &&
                  ` ${because(
                    on,
                    h.rulesAt[i],
                    s.steps.slice(0, i).map(x => all.get(x.on)!),
                  )}.`}
                {i > 0 && s.steps[i - 1].kind !== q.kind && ` ${KIND[q.kind]}, from now on.`}
              </p>
            </li>
          );
        })}
      </ol>
      {cousins.length > 0 && (
        <>
          <h4>The same letters in other hands</h4>
          <ul className="cousins">
            {cousins.slice(0, 6).map(c => {
              const k = handOf(c.scr!);
              return (
                <li key={c.id}>
                  <Specimen h={k} signs={signs} n={c.scr!.steps.length} seed={c.id} />
                  <span>
                    <People id={c.id} />, on {k.on.name}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
/** A few signs as they looked after `n` steps, on what they were written on then. */
export function Specimen({
  h,
  signs,
  n,
  seed,
  size = 24,
}: {
  h: Pen;
  signs: string[];
  n: number;
  seed: number;
  size?: number;
}) {
  const p = useMemo(() => specimen(h, signs, n), [h, signs.join(), n]);
  const label = `The signs for ${signs.map(say).join(', ')}`;
  if (!n) {
    return (
      <svg
        className="slate sketch"
        viewBox={`-1.4 -0.3 ${p.w + 2.8} 1.6`}
        style={{ width: (p.w + 2.8) * size }}
        role="img"
        aria-label={label}
      >
        <path d={p.d} />
      </svg>
    );
  }
  return <OnSlate p={p} on={h.steps[n - 1]} seed={seed} size={size} label={label} />;
}
