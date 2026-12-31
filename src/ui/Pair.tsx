// The page that sets two peoples side by side, and the row of neighbours on the page of one that leads there.
import { PAGE } from '../words/pages';
import { useState } from 'react';
import type { PairD } from '../game/pair';
import { pairId } from '../game/refs';
import { household } from '../render/household';
import { css } from '../render/paint';
import { useAnswer } from './extra';
import { Go, Rich } from './Inspector';
import { E, useEngine, type Sel } from './engine';
import { Plate } from './Plate';
import './css/pair.css';

const open = (a: number, b: number) => E.select({ kind: 'pair', id: pairId(a, b) });
const tint = (id: number) => css(E.culs.get(id)?.color ?? 0x888888);

export function PairPage({ s }: { s: Sel }) {
  const d = useAnswer<PairD>('pair', s.id, 5);
  const [all, setAll] = useState(false);
  if (!d) return <p>One of these two peoples is no longer there to ask.</p>;
  const alike = d.rows.filter(r => r.a === r.b);
  const apart = d.rows.filter(r => r.a !== r.b);
  return (
    <div className="pair">
      <h2>
        <Go k="culture" id={d.a.id}>
          {d.a.name}
        </Go>{' '}
        and{' '}
        <Go k="culture" id={d.b.id}>
          {d.b.name}
        </Go>
      </h2>
      <button className="swap" onClick={() => open(d.b.id, d.a.id)}>
        Swap sides
      </button>
      <section>
        <h3>Between them</h3>
        {d.between.map(x => (
          <p key={x}>
            <Rich s={x} />.
          </p>
        ))}
      </section>
      <div className="two names">
        {[d.a, d.b].map(x => (
          <b key={x.id} style={{ borderColor: tint(x.id) }}>
            {x.name}
          </b>
        ))}
      </div>
      <div className="two">
        {d.ways.map((x, i) =>
          x ? (
            <Plate
              key={i}
              id={`pair${x.id}-${JSON.stringify(x.wear.man)}${x.home.walls}${x.home.floors}`}
              w={460}
              h={270}
              label={`Two of the ${x.name} in front of a house`}
              draw={g => household(g, x, 460, 270)}
            />
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      {d.traits.length > 0 && (
        <section>
          <h3>Character</h3>
          {d.traits.map(([n, a, b]) => (
            <div className="scale" key={n}>
              <Half v={a} c={tint(d.a.id)} />
              <span>{n}</span>
              <Half v={b} c={tint(d.b.id)} />
            </div>
          ))}
        </section>
      )}
      {apart.map(r => (
        <section key={r.title}>
          <h3>{r.title}</h3>
          <div className="two">
            <p>
              <Rich s={r.a || PAGE.nothingToTell} />
            </p>
            <p>
              <Rich s={r.b || PAGE.nothingToTell} />
            </p>
          </div>
        </section>
      ))}
      {d.words.length > 0 && (
        <section>
          <h3>Words</h3>
          <table className="words">
            <tbody>
              {d.words.slice(0, all ? 8 : 5).map(([q, a, b]) => (
                <tr key={q}>
                  <td lang="art-x-elsewhen">{a}</td>
                  <th>{q}</th>
                  <td lang="art-x-elsewhen">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!all && <button onClick={() => setAll(true)}>More words</button>}
        </section>
      )}
      {alike.length > 0 && (
        <section>
          <h3>The same on both sides</h3>
          {alike.map(r => (
            <p key={r.title}>
              <b>{r.title}.</b> <Rich s={r.a} />
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
function Half({ v, c }: { v: number; c: string }) {
  return (
    <span className="half" role="img" aria-label={`${Math.round(v * 100)} of 100`}>
      <i style={{ width: `${Math.round(v * 100)}%`, background: c }} />
    </span>
  );
}
/** On the page of a people: whom to set it beside. */
export function Beside({ id }: { id: number }) {
  const e = useEngine();
  const near = useAnswer<{ id: number; name: string }[]>('neighbours', id, 10);
  const others = [...e.culs.values()].filter(c => !c.died && c.id !== id).sort((a, b) => b.pop - a.pop);
  if (!near || !others.length) return null;
  return (
    <section className="beside">
      <h3>Next to their neighbours</h3>
      <div className="chips">
        {near.map(c => (
          <button key={c.id} onClick={() => open(id, c.id)}>
            {c.name}
          </button>
        ))}
        <select
          aria-label="Set beside another people"
          value=""
          onChange={x => x.target.value && open(id, +x.target.value)}
        >
          <option value="">Somebody else</option>
          {others.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
