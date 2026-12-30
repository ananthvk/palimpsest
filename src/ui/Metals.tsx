// Metals as rows of numbers, and what each people makes of them.
import { useState } from 'react';
import type { MetalD, SmithyD } from '../game/metals';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import { cap } from './text';
import './css/metals.css';

const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const SORTS = {
  who: 'By who knows it',
  hard: 'Hardest',
  tough: 'Toughest',
  heavy: 'Heaviest',
  melt: 'Hottest',
  rare: 'Rarest',
} as const;
export function MetalPage() {
  const d = useAnswer<{ all: MetalD[]; waiting: number }>('metals', 0, 5);
  const [by, setBy] = useState<keyof typeof SORTS>('who');
  if (!d) return null;
  if (!d.all.length) return <p>Nobody has a fire hot enough yet. Tools are stone, bone and patience.</p>;
  const mana = d.all.some(x => x.mana > 0.05);
  const holy = d.all.some(x => x.holy > 0.05);
  return (
    <div className="metals">
      <p>
        What a metal is good for follows from its numbers. Nobody has told the smiths, so they try.
        {d.waiting > 0 &&
          ` ${d.waiting} more ${d.waiting === 1 ? 'metal lies' : 'metals lie'} in the ground, waiting for hotter furnaces.`}
      </p>
      <div className="rowbtn">
        {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map(k => (
          <button key={k} aria-pressed={by === k} onClick={() => setBy(k)}>
            {SORTS[k]}
          </button>
        ))}
      </div>
      <div className="metalgrid">
        {[...d.all]
          .sort((a, b) => b[by] - a[by])
          .map(x => (
            <article key={x.id}>
              <h3>
                <i className="ingot" style={{ background: css(x.color) }} />
                {x.name}
              </h3>
              {x.made && <p>{cap(x.made)}.</p>}
              <Bar n="Hard" v={x.hard / 10} />
              <Bar n="Tough" v={x.tough} />
              <Bar n="Rust" v={x.rust} />
              <Bar n="Rare" v={x.rare} />
              {mana && <Bar n="Holds mana" v={x.mana} />}
              {holy && <Bar n="Holds the divine" v={x.holy} />}
              <p>
                {x.heavy.toFixed(1)} times as heavy as water. Melts at {x.melt} degrees
                {x.smelt ? `, and needs ${x.smelt} to leave its ore` : ''}.
              </p>
              <p>
                {x.for.length
                  ? `Today it is used for ${x.for.join(', ')}.`
                  : 'Nobody uses it for anything today.'}
              </p>
              <p className="quiet">
                <Rich s={x.how} />.
              </p>
            </article>
          ))}
      </div>
    </div>
  );
}
export function SmithyPart({ id }: { id: number }) {
  const d = useAnswer<SmithyD>('smithy', id, 5);
  if (!d) return null;
  const e = Math.round((d.edge - 1) * 100);
  return (
    <section>
      <h3>What their smiths make</h3>
      <ul className="smithy">
        {d.uses.map(u => (
          <li key={u.what}>
            <i className="ingot" style={{ background: css(u.color) }} />
            {cap(u.what)} of {u.of}
          </li>
        ))}
      </ul>
      <p>
        {e > 2
          ? `Their arms are better than most. In the field that is worth ${e}%.`
          : e < -2
            ? `Their arms are worse than most. In the field that costs them ${-e}%.`
            : 'Their arms are as good as those of the neighbours.'}
      </p>
    </section>
  );
}
