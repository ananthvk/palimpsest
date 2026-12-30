// Powers, laws of nature, and what the hand is holding.
import { contest, myGod, payer } from './god';
import { useState } from 'react';
import { E, useEngine } from './engine';
import { POWERS, PW, fee } from '../sim/powers';
import { priceOf } from '../game/prophecy';
import { KNOBS, LEVELS, STRENGTH, WORLDS } from '../sim/laws';

/** The world's own laws, on sliders. Changes are part of history, so they rewind and travel in links. */
export function Laws({ all }: { all: () => void }) {
  const e = useEngine();
  const now = e.f?.laws ?? [];
  const [drag, setDrag] = useState<Record<number, number>>({});
  const at = (i: number) => {
    const v = STRENGTH.indexOf(now[i]);
    return v < 0 ? 3 : v;
  };
  const odd = KNOBS.some((_, i) => at(i) !== 3);
  const set = (i: number, v: number) => {
    setDrag({ ...drag, [i]: v });
    E.law(i, v);
  };
  return (
    <div className="powers laws">
      <p>Change how the world works, from this year on.</p>
      <button onClick={all}>Every law, with its numbers</button>
      <label>
        <span>
          <b>Start from</b>
        </span>
        <select
          value={WORLDS.find(q => q.set.every((v, i) => v === (drag[i] ?? at(i))))?.key ?? ''}
          onChange={x => {
            const q = WORLDS.find(z => z.key === x.target.value);
            if (q) {
              q.set.forEach((v, i) => {
                if (at(i) !== v) E.law(i, v);
              });
              setDrag(Object.fromEntries(q.set.map((v, i) => [i, v])));
            }
          }}
        >
          <option value="" disabled>
            A mix of your own
          </option>
          {WORLDS.map(q => (
            <option key={q.key} value={q.key}>
              {q.name}
            </option>
          ))}
        </select>
        {WORLDS.find(q => q.set.every((v, i) => v === (drag[i] ?? at(i))))?.note && (
          <small>{WORLDS.find(q => q.set.every((v, i) => v === (drag[i] ?? at(i))))!.note}</small>
        )}
      </label>
      {KNOBS.map((k, i) => {
        const v = drag[i] ?? at(i);
        return (
          <label key={k.name}>
            <span>
              <b>{k.name}</b>
              <em>{LEVELS[v]}</em>
            </span>
            <input type="range" min={0} max={6} step={1} value={v} onChange={x => set(i, +x.target.value)} />
            {v !== 3 && <small>{v < 3 ? k.low : k.high}</small>}
          </label>
        );
      })}
      {odd && (
        <button
          onClick={() => {
            KNOBS.forEach((_, i) => {
              if (at(i) !== 3) E.law(i, 3);
            });
            setDrag({});
          }}
        >
          Return to nature
        </button>
      )}
    </div>
  );
}
export function Powers({ done }: { done: () => void }) {
  const e = useEngine();
  const g = e.f?.game ?? null;
  const groups = ['Land', 'People', 'Rulers', 'Realms'] as const;
  const me = payer(e.f);
  const pan = me || contest(e.f) ? e.f!.pan : null;
  const off = (!!g && g.phase !== 'live') || pan?.phase === 'choose';
  return (
    <div className="powers">
      {g && (
        <p>
          {off ? (
            'Speak your prophecies first. Then you can act.'
          ) : (
            <>
              You have <b>{g.inf}</b> influence.
            </>
          )}
        </p>
      )}
      {pan && (
        <p>
          {me ? (
            <>
              You have <b>{Math.floor(me.power)}</b> power. Miracles cost double where no one worships you,
              and more when you repeat them.
            </>
          ) : (
            <button onClick={done}>Choose your people first</button>
          )}
        </p>
      )}
      {(pan ? ['People', ...groups.filter(q => q !== 'People')] : groups).map(q => (
        <section key={q}>
          <h3>{q}</h3>
          {POWERS.filter(
            p => p.group === q && (p.key !== 'rouse' || e.m?.nat?.beasts.some(b => b.monster)),
          ).map(p => {
            const c = pan ? fee(me, p.key) : priceOf(g, p);
            return (
              <button
                key={p.key}
                disabled={off || (!!g && g.inf < c) || (!!me && me.power < c)}
                aria-pressed={e.power === p.key}
                title={p.note}
                onClick={() => {
                  E.arm(p.key);
                  done();
                }}
              >
                <span>{p.name}</span>
                {(g || pan) && (
                  <em
                    className={pan && c > p.cost ? 'dear' : ''}
                    title={pan && c > p.cost ? `Usually ${p.cost}. People have seen this lately` : undefined}
                  >
                    {c}
                  </em>
                )}
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
export function Armed() {
  const e = useEngine();
  if (!e.power) return null;
  const p = PW[e.power];
  const f = e.first ? E.pols.get(e.first) : null;
  return (
    <div className="armedbar" role="status">
      <b>{p.name}</b>
      <span>
        {f
          ? `${f.name} chosen. Now pick the second realm.`
          : `${p.hint}. ${myGod(e.f) && p.key === 'convert' ? 'The people here turn to you.' : p.note}${myGod(e.f) && p.pan ? ` ${p.pan}` : ''}`}
      </span>
      <button onClick={() => E.arm(null)}>Stop</button>
    </div>
  );
}
