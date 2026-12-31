// The book of ages, deeds, the epitaph, and the chronicle.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { useEffect, useRef, useState } from 'react';
import { E, useEngine, type Sel } from './engine';
import { openEvent } from './Event';
import { Rich } from './Inspector';
import { DEEDS, done } from './deeds';
import { Houses, Lineage } from './Lineage';
import type { RecordD } from '../protocol';
import type { EvKind } from '../sim/types';

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function Deeds() {
  const have = done();
  return (
    <>
      <p>
        {have.length} of {DEEDS.length} done, in any world and any mode.
      </p>
      <ul className="deeds">
        {DEEDS.map(d => {
          const h = have.find(x => x.key === d.key);
          return (
            <li key={d.key} className={h ? 'got' : ''}>
              <b>{d.name}</b>
              <span>{d.note}</span>
              <small>{h ? `Year ${h.year}: ${h.who}` : d.hint}</small>
            </li>
          );
        })}
      </ul>
    </>
  );
}
export function Epitaph() {
  const e = useEngine();
  const x = e.epitaph!;
  const y = x.died - x.born;
  const kind = x.s.kind;
  const past = e.evs.filter(v => v.s.includes(E.tag(x.s)) && v.i >= 2);
  const best = [...past]
    .sort((a, b) => b.i - a.i || a.y - b.y)
    .slice(0, 5)
    .sort((a, b) => a.y - b.y);
  const next = (id: number) => {
    const s: Sel = { kind, id };
    E.setFollow(s);
    E.select(s);
    if (kind === 'polity') {
      const p = E.pols.get(id);
      if (p) E.go(p.cap);
    }
    E.run(8);
  };
  return (
    <div className="veil">
      <div className="menu epitaph" role="dialog" aria-label="Epitaph">
        <h2>{upper(x.name)}</h2>
        <p className="dates">
          {x.born} to {x.died}
        </p>
        <p>
          {kind === 'polity'
            ? `It stood for ${y} years and held ${x.peak} provinces at its height. ${x.why}${/[.!?]$/.test(x.why) ? '' : '.'}`
            : kind === 'culture'
              ? `For ${y} years someone somewhere spoke their language. Now no one does.`
              : `People prayed this way for ${y} years.`}
        </p>
        {best.length > 0 && (
          <ol className="ev">
            {best.map((v, i) => (
              <li key={i}>
                <time>{v.y}</time>
                <span>
                  <Rich s={v.s} />
                </span>
              </li>
            ))}
          </ol>
        )}
        {x.heirs.length > 0 && (
          <>
            <p>Whose story next?</p>
            <div className="rowbtn">
              {x.heirs.map(h => (
                <button key={h.id} className="strong" onClick={() => next(h.id)}>
                  {h.name}
                </button>
              ))}
            </div>
          </>
        )}
        <button
          onClick={() => {
            E.setFollow(null);
          }}
        >
          Let it rest
        </button>
      </div>
    </div>
  );
}
export function Books({ close }: { close: () => void }) {
  const [tab, setTab] = useState<'records' | 'faiths' | 'tongues' | 'houses' | 'deeds'>('records');
  const [r, setR] = useState<RecordD[] | null>(null);
  useEffect(() => {
    E.run(0);
    E.ask<RecordD[]>('records', 0).then(setR);
  }, []);
  return (
    <div className="veil" onClick={close}>
      <div
        className="menu book"
        role="dialog"
        aria-label={SAY.bookOfAges}
        onClickCapture={x => {
          if ((x.target as HTMLElement).closest('.ref, .twig, .seat')) setTimeout(close, 0);
        }}
        onClick={x => x.stopPropagation()}
      >
        <header>
          <h2>{SAY.bookOfAges}</h2>
          <button onClick={close}>{SAY.close}</button>
        </header>
        <div className="rowbtn">
          <button aria-pressed={tab === 'records'} onClick={() => setTab('records')}>
            Records
          </button>
          <button aria-pressed={tab === 'faiths'} onClick={() => setTab('faiths')}>
            Tree of faiths
          </button>
          <button aria-pressed={tab === 'tongues'} onClick={() => setTab('tongues')}>
            Tree of peoples
          </button>
          <button aria-pressed={tab === 'houses'} onClick={() => setTab('houses')}>
            Great houses
          </button>
          <button aria-pressed={tab === 'deeds'} onClick={() => setTab('deeds')}>
            Deeds
          </button>
        </div>
        {tab === 'records' ? (
          <dl className="records">
            {r?.map(x => (
              <div key={x.t}>
                <dt>{x.t}</dt>
                <dd>
                  <Rich s={x.s} />
                </dd>
              </div>
            ))}
          </dl>
        ) : tab === 'deeds' ? (
          <Deeds />
        ) : tab === 'houses' ? (
          <Houses />
        ) : (
          <Lineage kind={tab} />
        )}
      </div>
    </div>
  );
}
const KINDS: { k: EvKind | 'all'; n: string }[] = [
  { k: 'all', n: 'Everything' },
  { k: 'war', n: 'Wars' },
  { k: 'state', n: 'Realms' },
  { k: 'ruler', n: 'Rulers' },
  { k: 'faith', n: 'Faiths' },
  { k: 'culture', n: 'Peoples' },
  { k: 'tech', n: 'Discoveries' },
  { k: 'city', n: 'Cities' },
  { k: 'nature', n: 'Nature' },
  { k: 'god', n: 'Your deeds' },
];
/** Events shown at a time. */
const PER_PAGE = 160;
export function Chronicle() {
  const e = useEngine();
  const [k, setK] = useState<EvKind | 'all'>('all');
  const [lv, setLv] = useState(2);
  const [q, setQ] = useState('');
  const [most, setMost] = useState(PER_PAGE);
  const y = e.view ?? 1e9;
  const low = q.toLowerCase();
  const a: typeof e.evs = [];
  for (let i = e.evs.length - 1; i >= 0 && a.length < most; i--) {
    const x = e.evs[i];
    if (
      x.y <= y &&
      (k === 'all' || x.k === k) &&
      x.i >= (k === 'all' ? lv : Math.min(lv, 1)) &&
      (!q || x.s.toLowerCase().includes(low))
    ) {
      a.push(x);
    }
  }
  return (
    <div className="chronicle">
      <h2>{SAY.chronicle}</h2>
      <div className="filters">
        <select aria-label="Kind of event" value={k} onChange={x => setK(x.target.value as EvKind)}>
          {KINDS.map(x => (
            <option key={x.k} value={x.k}>
              {x.n}
            </option>
          ))}
        </select>
        <select aria-label="How much detail" value={lv} onChange={x => setLv(+x.target.value)}>
          <option value={3}>Turning points</option>
          <option value={2}>Major events</option>
          <option value={0}>Every event</option>
        </select>
        <input
          placeholder={PAGE.searchNames}
          aria-label={PAGE.searchNames}
          value={q}
          onChange={x => setQ(x.target.value)}
        />
      </div>
      {a.length === 0 ? (
        <p>Nothing recorded yet. Press Play and let some years pass.</p>
      ) : (
        <ol className="ev">
          {a.map((x, i) => (
            <li key={`${x.y}-${i}-${x.s.length}`} className={`${x.k} i${x.i}`}>
              {x.k === 'era' ? (
                <time>{x.y}</time>
              ) : (
                <button className="when" title={SAY.openEvent} onClick={() => openEvent(x)}>
                  {x.y}
                </button>
              )}
              <span>
                <Rich s={x.s} />
              </span>
            </li>
          ))}
          {a.length === most && <Further key={most} more={() => setMost(most + PER_PAGE)} />}
        </ol>
      )}
    </div>
  );
}
/** Older events, fetched as the end of the list comes into view. */
function Further({ more }: { more: () => void }) {
  const at = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const o = new IntersectionObserver(x => x[0].isIntersecting && more());
    if (at.current) o.observe(at.current);
    return () => o.disconnect();
  }, []);
  return (
    <li ref={at} className="era">
      <span>Older</span>
    </li>
  );
}
