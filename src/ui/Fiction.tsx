// The page about a world of fiction, drawn from whatever its pack and its laws report.
import { useState } from 'react';
import type { FictionD } from '../game/fiction';
import { UNOFFICIAL } from '../sim/fiction';
import type { Page } from '../sim/fiction/page';
import { Bar, Rich } from './Inspector';
import { E, useEngine } from './engine';
import { useAnswer } from './extra';
import './css/fiction.css';

const Rows = ({ rows }: { rows: Page['rows'] }) => (
  <dl className="tellrows">
    {rows.map(([name, says]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>
          <Rich s={says} />
        </dd>
      </div>
    ))}
  </dl>
);
const Law = ({ page }: { page: Page }) => (
  <section>
    <h4>{page.name}</h4>
    {page.says && <p>{page.says}.</p>}
    {page.bar && (
      <>
        <Bar n={page.name} v={page.bar.of} c="var(--red, #8a3a3a)" />
        <p>{page.bar.says}.</p>
      </>
    )}
    <Rows rows={page.rows} />
    {!!page.log?.length && (
      <ul className="houselog">
        {page.log.map(([y, line], i) => (
          <li key={i}>
            <time>{y}</time>
            <span>
              <Rich s={line} />
            </span>
          </li>
        ))}
      </ul>
    )}
  </section>
);
/** One thing the player can do here. If it needs somebody or something, that is picked first. */
function One({ m }: { m: FictionD['moves'][number] }) {
  const [id, setId] = useState<number | null>(null);
  const known = m.picks?.some(p => p[0] === id);
  return (
    <div className="onemove">
      <p>
        <Rich s={m.says} />.
      </p>
      <div className="rowbtn">
        {m.picks && (
          <select
            aria-label={m.ask}
            value={known ? String(id) : ''}
            onChange={e => setId(e.target.value === '' ? null : +e.target.value)}
          >
            <option value="">{m.ask}</option>
            {m.picks.map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        )}
        <button className="strong" disabled={!!m.picks && !known} onClick={() => E.move(m.key, id ?? 0)}>
          {m.name}
        </button>
      </div>
    </div>
  );
}
function Moves({ all }: { all: FictionD['moves'] }) {
  const e = useEngine();
  if (!all.length || !e.f?.year) return null;
  if (e.save?.mode !== 'sandbox' && e.save?.mode !== 'gods' && !e.f.cheats) return null;
  return (
    <details className="moves">
      <summary>What you can do here</summary>
      {all.map(m => (
        <One key={m.key} m={m} />
      ))}
    </details>
  );
}
export function FictionPage() {
  const d = useAnswer<FictionD>('fiction', 0, 2);
  if (!d) return null;
  return (
    <div className="tellpage">
      <h3>{d.name}</h3>
      <p>
        {d.note} It is {d.today}.
      </p>
      <p className="unofficial">
        From {d.from}. {UNOFFICIAL}
      </p>
      <Moves all={d.moves} />
      {d.laws.map(p => (
        <Law key={p.name} page={p} />
      ))}
      {d.lore.map(p => (
        <details key={p.name}>
          <summary>{p.name}</summary>
          <Rows rows={p.rows} />
        </details>
      ))}
    </div>
  );
}
