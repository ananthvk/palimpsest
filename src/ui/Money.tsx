// Money and dues in the panels: what a city pays with, what a realm is owed, and a page of every money there ever was.
import { useState } from 'react';
import type { CoinD, DuesD, MarketD, MoneyD } from '../game/moneybook';
import type { Form } from '../sim/economy/rules';
import { css } from '../render/paint';
import { Coin } from './Coin';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { overlay } from './overlays';
import { useEngine } from './engine';
import { millions } from './text';

const FORM: Record<Form, string> = {
  goods: 'Things people wanted anyway',
  weight: 'Metal by weight',
  coin: 'Coins',
  note: 'Paper',
  ledger: 'Numbers in machines',
  energy: 'Stored power',
};
const work = (d: number) =>
  d >= 1.5
    ? `${Math.round(d)} days of work`
    : d > 0.75
      ? 'a day of work'
      : d > 0.3
        ? 'half a day of work'
        : 'an hour or two of work';

/** One money, told whole. */
export function MoneyPage({ d, brief = false }: { d: MoneyD; brief?: boolean }) {
  const struck = d.form === 'coin' || d.form === 'note';
  return (
    <div className="money">
      <div className="purse">
        <Coin c={d} size={brief ? 76 : 116} />
        <div>
          <h4>{d.name}</h4>
          <p>
            {struck && d.made
              ? `${d.form === 'note' ? 'Paper' : 'Coins'}, ${d.form === 'coin' ? `of ${d.made}` : d.backed ? `good for ${d.made} at a counter` : 'good for nothing but itself'}`
              : d.made
                ? `${d.made[0].toUpperCase()}${d.made.slice(1)}`
                : FORM[d.form]}
            , since year {d.born}
            {d.died ? `, until ${d.died}` : ''}. From <Rich s={d.issuer} />.
          </p>
        </div>
      </div>
      <p>
        One {d.unit} is {d.ratio} {d.sub}. {d.gloss && <>The word means {d.gloss}. </>}
        {!d.died && <>It pays for {work(d.days)}. </>}
        {d.form === 'coin' && d.fine < 0.93 && (
          <>
            Only {Math.round(d.fine * 100)} parts in a hundred are still {d.made}.{' '}
          </>
        )}
        {d.shapeWhy && `${d.shapeWhy}.`}
      </p>
      {d.lands.length > 0 && !brief && (
        <p className="soft">
          Used in{' '}
          {d.lands.map((s, i) => (
            <span key={s}>
              {i > 0 && ', '}
              <Rich s={s} />
            </span>
          ))}
          , by {millions(d.pop)} people.
        </p>
      )}
      {d.hist.length > 3 && !brief && <Life h={d.hist} form={d.form} />}
      {d.faces.length > 1 && !brief && (
        <ul className="faces">
          {d.faces.map(f => (
            <li key={f.y}>
              <Coin c={f} size={64} />
              <small>
                {f.y}
                <br />
                {f.face?.name}
              </small>
            </li>
          ))}
        </ul>
      )}
      {d.story.length > 0 && (
        <details open={!brief}>
          <summary>Its story</summary>
          {d.story.map(([y, s]) => (
            <div className="was" key={`${y}${s}`}>
              <time>{y}</time>
              <span>
                <Rich s={s} />
              </span>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
/** Prices over its life, and how much metal was left in it. */
function Life({ h, form }: { h: MoneyD['hist']; form: Form }) {
  const x0 = h[0][0];
  const x1 = h[h.length - 1][0];
  const top = Math.max(1.5, ...h.map(p => p[1]));
  const X = (y: number) => ((y - x0) / Math.max(1, x1 - x0)) * 300;
  // Runaway prices are drawn on a ruler where each step doubles.
  const tall = top > 8;
  const Y = (v: number) => 58 - 54 * (tall ? Math.log2(1 + v) / Math.log2(1 + top) : v / top);
  const line = (f: (p: MoneyD['hist'][0]) => number) =>
    h.map((p, i) => `${i ? 'L' : 'M'}${X(p[0])} ${f(p)}`).join('');
  return (
    <figure className="moneylife">
      <svg viewBox="0 0 300 62" preserveAspectRatio="none" aria-hidden="true">
        {form === 'coin' && <path className="fine" d={line(p => 58 - 54 * p[2])} />}
        <path className="price" d={line(p => Y(p[1]))} />
      </svg>
      <figcaption>
        <span>{x0}</span>
        <span>
          <i className="price" /> prices, at most {top >= 10 ? Math.round(top) : top.toFixed(1)} times the
          first
          {form === 'coin' && (
            <>
              {' '}
              <i className="fine" /> metal left in it
            </>
          )}
        </span>
        <span>{x1}</span>
      </figcaption>
    </figure>
  );
}
const goods = (l: [string, number][]) =>
  l
    .map(
      ([n, v]) =>
        `${n} at ${v >= 1.95 ? `${v.toFixed(v < 4 ? 1 : 0)} times` : v < 0.55 ? 'half' : v < 1 ? 'less than' : 'more than'} the usual price`,
    )
    .join(', ');

/** On a city's page: what people pay with there. */
export function Market({ id }: { id: number }) {
  const d = useAnswer<MarketD>('market', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>In the market</h3>
      {d.money ? (
        <MoneyPage d={d.money} brief />
      ) : (
        <p>
          There is no money here.{' '}
          {d.want > 0.2
            ? 'People swap things, and lose half a day finding someone who wants what they have.'
            : 'Neighbours give, and remember who gave.'}
        </p>
      )}
      {d.dear.length > 0 && <p>Dear here: {goods(d.dear)}.</p>}
      {d.cheap.length > 0 && <p>Cheap here: {goods(d.cheap)}.</p>}
      {d.last.length > 1 && (
        <p className="soft">
          Before that, people here paid with{' '}
          {[...new Set(d.last.slice(0, -1).map(q => `${q.name} (from ${q.y})`))].join(', ')}.
        </p>
      )}
    </section>
  );
}
/** On a realm's page: who owes what to whom, and the money it strikes. */
export function Dues({ id }: { id: number }) {
  const d = useAnswer<DuesD>('dues', id, 5);
  if (!d) return null;
  return (
    <section className="ruling">
      <h3>Money and dues</h3>
      <p>
        <b>{d.name}</b>, since year {d.since}. {d.note}
      </p>
      {d.why && (
        <p className="soft">
          The reason: <Rich s={d.why} />.
        </p>
      )}
      <dl>
        <div>
          <dt>Who owns the land</dt>
          <dd>{d.land}.</dd>
        </div>
        <div>
          <dt>Who works it</dt>
          <dd>{d.work}.</dd>
        </div>
      </dl>
      {d.own ? <MoneyPage d={d.own} brief /> : <p>It strikes no money of its own.</p>}
      {d.also.length > 0 && (
        <div className="purse also">
          {d.also.map(c => (
            <figure key={c.id}>
              <Coin c={c} size={48} />
              <figcaption>{c.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {d.past.length > 0 && (
        <details>
          <summary>What was owed before</summary>
          {d.past.map(q => (
            <div className="was" key={q.y}>
              <time>{q.y}</time>
              <span>
                {q.name}
                {q.why && (
                  <small>
                    <Rich s={q.why} />
                  </small>
                )}
              </span>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
type Row = CoinD & { born: number; died: number; pop: number; made: string };
/** The money cabinet of the encyclopedia. */
export function Cabinet() {
  const all = useAnswer<Row[]>('moneys', 0, 20);
  const [pick, setPick] = useState(0);
  if (!all) return null;
  if (!all.length) return <p>Nobody has needed money yet. They give, take, and remember.</p>;
  return (
    <div className="cabinet">
      <ul>
        {all.map(c => (
          <li key={c.id}>
            <button aria-pressed={pick === c.id} onClick={() => setPick(c.id)}>
              <Coin c={c} size={64} />
              <b>{c.name}</b>
              <small>
                {c.born} to {c.died || 'now'}
              </small>
            </button>
          </li>
        ))}
      </ul>
      <div className="tray">{pick > 0 ? <One id={pick} /> : <One id={all[0].id} />}</div>
    </div>
  );
}
function One({ id }: { id: number }) {
  const d = useAnswer<MoneyD>('moneyPage', id, 5);
  return d && <MoneyPage d={d} />;
}
/** Which colour is which money, for the Money map. */
export function MoneyKey() {
  useEngine();
  const l = overlay()?.list ?? [];
  return (
    <span className="rulekey">
      {l.slice(0, 6).map(q => (
        <span key={q.id}>
          <i style={{ background: css(q.color) }} />
          {q.name}
        </span>
      ))}
    </span>
  );
}
