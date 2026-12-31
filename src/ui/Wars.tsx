// The page of a war with its letters, the wars of a realm, and the list of all of them in the encyclopedia.
import type { WarD, WarRow } from '../game/war';
import { css } from '../render/paint';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/wars.css';

const span = (r: { from: number; to: number }) =>
  r.to ? (r.to === r.from ? `${r.from}` : `${r.from} to ${r.to}`) : `since ${r.from}`;

export function WarPage({ s }: { s: Sel }) {
  const d = useAnswer<WarD>('warPage', s.id, 1);
  if (!d) return <p>No such war is on record.</p>;
  return (
    <div className="war">
      <h2>{d.name}</h2>
      <p>
        {span(d)}
        {d.over && `, over ${d.over}`}
      </p>
      <div className="sides">
        <p>
          <b>Began it</b>
          <Rich s={d.attackers.join(', ')} />
        </p>
        <p>
          <b>Were attacked</b>
          <Rich s={d.defenders.join(', ')} />
        </p>
      </div>
      <p>
        <Rich s={`${d.facts.join('. ')}.`} />
      </p>
      {d.omen && (
        <p>
          <Rich s={d.omen} />.
        </p>
      )}
      {d.letters.length > 0 && (
        <section>
          <h3>Letters</h3>
          {d.letters.map((l, k) => (
            <blockquote key={k} className={`letter ${l.side}`} style={{ borderColor: css(l.color) }}>
              <p className="quiet">
                {l.y}, <Rich s={l.head} />
              </p>
              <p>
                <Rich s={l.text} />
              </p>
            </blockquote>
          ))}
        </section>
      )}
    </div>
  );
}
function Rows({ rows, close }: { rows: WarRow[]; close?: () => void }) {
  return (
    <ul className="warlist">
      {rows.map(r => (
        <li key={r.id}>
          <button
            onClick={() => {
              close?.();
              E.select({ kind: 'war', id: r.id });
            }}
          >
            <b>{r.name}</b>
            <span>{span(r)}</span>
            <i style={{ width: `${Math.max(2, r.blood * 100)}%`, marginRight: `${Math.min(98, 100 - r.blood * 100)}%` }} />
          </button>
          <p>
            <Rich s={r.end || `${r.a} against ${r.d}`.replace(/^the /, 'The ')} />.
          </p>
        </li>
      ))}
    </ul>
  );
}
export function RealmWars({ id }: { id: number }) {
  const rows = useAnswer<WarRow[]>('realmWars', id, 5);
  if (!rows?.length) return null;
  return (
    <section>
      <h3>Its wars</h3>
      <Rows rows={rows} />
    </section>
  );
}
export function WarsPage({ close }: { close: () => void }) {
  const d = useAnswer<{ now: WarRow[]; worst: WarRow[]; count: number }>('allWars', 0, 5);
  if (!d) return null;
  if (!d.count) return <p>There has not been a war yet.</p>;
  return (
    <>
      <p>
        {d.count === 1 ? 'There has been one war' : `There have been ${d.count} wars`}. The bar under a name shows how
        many died, beside the worst in the same list. Press one to read about it.
      </p>
      {d.now.length > 0 && (
        <>
          <h3>Being fought</h3>
          <Rows rows={d.now} close={close} />
        </>
      )}
      {d.worst.length > 0 && (
        <>
          <h3>The worst so far</h3>
          <Rows rows={d.worst} close={close} />
        </>
      )}
    </>
  );
}
