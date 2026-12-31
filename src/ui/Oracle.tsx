import { SAY } from '../words/screen';
import { the } from '../sim/core';
import { useEffect, useState } from 'react';
import { E, useEngine } from './engine';
import { Rich } from './Inspector';
import { PW, type PowerKey } from '../sim/powers';
import { BOONS, CHAPTERS, priceOf, type Prophecy } from '../game/prophecy';
import { store } from './engine';
export const odds = (o: number) =>
  o > 0.9
    ? 'all but certain'
    : o > 0.72
      ? 'very likely'
      : o > 0.55
        ? 'likely'
        : o > 0.44
          ? 'an even chance'
          : `about 1 in ${Math.max(2, Math.round(1 / Math.max(0.03, o)))}`;
const Candles = ({ n }: { n: number }) => (
  <span className="candles" aria-label={`${n} of 3 candles lit`}>
    {[0, 1, 2].map(i => (
      <i key={i} className={i < n ? 'lit' : ''} />
    ))}
  </span>
);
export function OraclePanel() {
  const e = useEngine();
  const g = e.f!.game!;
  const [pick, setPick] = useState<number[]>([]);
  const key = g.hand.map(p => `${p.id}`).join();
  useEffect(() => setPick([]), [key, g.chapter]);
  useEffect(() => {
    if (E.f?.cheats) return;
    if (g.phase === 'over' || g.phase === 'won') store.setBest(g.renown);
  }, [g.phase, g.renown]);
  const sum = g.hand.filter(p => pick.includes(p.id)).reduce((a, p) => a + p.pay, 0);
  return (
    <div className="oracle">
      <header>
        <h2>
          Chapter {g.chapter}
          {g.endless ? '' : ` of ${CHAPTERS}`}
        </h2>
        <Candles n={g.candles} />
      </header>
      <div className="need">
        <div className="meter">
          <i style={{ width: `${Math.min(100, (100 * g.got) / g.need)}%` }} />
        </div>
        <p>
          <b>{g.got}</b> of {g.need} renown needed by year {g.end}. {g.renown} in all.
        </p>
      </div>
      {g.phase === 'choose' &&
        (g.hand.length === 0 ? (
          <p className="stars">
            Reading the stars. The world is being played forward many times to see what is likely.
          </p>
        ) : (
          <>
            <p>
              Choose up to {g.slots}. The less likely it is, the more it pays. Then use your powers to make it
              so.
            </p>
            <ul className="cards">
              {g.hand.map(p => (
                <li key={p.id}>
                  <button
                    className="prop"
                    aria-pressed={pick.includes(p.id)}
                    onClick={() => {
                      setPick(
                        pick.includes(p.id)
                          ? pick.filter(x => x !== p.id)
                          : pick.length < g.slots
                            ? [...pick, p.id]
                            : pick,
                      );
                      E.go(p.c);
                    }}
                  >
                    <span className="say">
                      <Plain s={p.s} />
                    </span>
                    <span className="meta">
                      <span>{odds(p.odds)}</span>
                      <b>{p.pay} renown</b>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="rowbtn vow">
              <button className="strong" disabled={!pick.length} onClick={() => E.speak(pick)}>
                {pick.length
                  ? `Speak ${pick.length === 1 ? 'it' : 'them'}, for up to ${sum} renown`
                  : 'Choose a prophecy'}
              </button>
              <button disabled={g.inf < 3} onClick={() => E.redeal()}>
                New stars (3 influence)
              </button>
              {pick.length > 0 && sum < g.need && (
                <p className="warn">These cannot reach {g.need} on their own.</p>
              )}
            </div>
          </>
        ))}
      {g.phase === 'live' && (
        <>
          <p>
            You have <b>{g.inf}</b> influence. The miracles under each prophecy would help it. Others may help
            more: look under Powers.
          </p>
          <ul className="cards">
            {g.said.map(p => (
              <Said key={p.id} p={p} y={e.f!.year} />
            ))}
          </ul>
        </>
      )}
      {g.phase === 'boon' && (
        <>
          <p>
            {g.got >= g.need
              ? `The chapter closes with ${g.got} renown. Your legend grows.`
              : `Only ${g.got} renown, and ${g.need} were needed. A candle goes out.`}
          </p>
          <Recap a={g.said} />
          <h3>Take one gift</h3>
          <ul className="cards">
            {g.offer.map(k => {
              const b = BOONS.find(x => x.key === k)!;
              return (
                <li key={k}>
                  <button className="prop" onClick={() => E.boon(k)}>
                    <b>{b.name}</b>
                    <span>{b.note}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {(g.phase === 'over' || g.phase === 'won') && (
        <>
          <h3>{g.phase === 'won' ? 'They will remember you' : 'The last candle goes out'}</h3>
          <p>
            {g.phase === 'won'
              ? `Eight chapters of prophecy, ${g.renown} renown. Scholars will argue for centuries about whether you were real.`
              : `Your temples empty in year ${e.f!.year}. You spoke ${g.past.length} prophecies, kept ${g.past.filter(p => p.state === 'kept').length}, and earned ${g.renown} renown.`}{' '}
            Best so far: {Math.max(store.best(), g.renown)}.
          </p>
          <Tale past={g.past} />
          <h3>The last things you said</h3>
          <Recap a={g.past.slice(-4)} />
          <div className="rowbtn">
            {g.phase === 'won' && (
              <button className="strong" onClick={() => E.endless()}>
                Keep going
              </button>
            )}
            <button onClick={() => E.start({ ...E.save!, acts: [], game: undefined, year: 0 }, 'play')}>
              Try this world again
            </button>
            <button
              onClick={() =>
                E.start(
                  {
                    ...E.save!,
                    acts: [],
                    game: undefined,
                    year: 0,
                    cfg: { ...E.save!.cfg, seed: Math.floor(Math.random() * 1e6) },
                  },
                  'play',
                )
              }
            >
              {SAY.newWorld}
            </button>
          </div>
        </>
      )}
      {g.boons.length > 0 && (
        <p className="gifts">Gifts: {g.boons.map(k => BOONS.find(b => b.key === k)!.name).join(', ')}.</p>
      )}
    </div>
  );
}
const Plain = ({ s }: { s: string }) => <>{s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1')}</>;
const Recap = ({ a }: { a: Prophecy[] }) => (
  <ul className="recap">
    {a.map((p, i) => (
      <li key={i} className={p.state}>
        <span>
          <Plain s={say(p)} />
        </span>
        <b>{p.state === 'kept' ? `Kept, ${p.pay}` : p.state === 'broken' ? 'Broken' : 'Unfulfilled'}</b>
      </li>
    ))}
  </ul>
);
const RUIN = ['fall', 'shrink', 'lose', 'split'];
const GLORY = ['grow', 'outgrow', 'capture', 'crown', 'kneel'];
/** What the scribes will say about you, judged only by what you said and what came of it. */
/** A prophecy without the numbers of the day it was dealt, which are stale once it is spoken. */
const say = (p: Prophecy) => p.s.replace(/ \((now )?\d+( provinces)?\)/g, '');
function Tale({ past }: { past: Prophecy[] }) {
  const kept = past.filter(p => p.state === 'kept');
  const lost = past.filter(p => p.state !== 'kept');
  if (!past.length) return null;
  const mean = past.reduce((s, p) => s + p.odds, 0) / past.length;
  const share = (ks: string[]) => past.filter(p => ks.includes(p.kind)).length / past.length;
  const who =
    mean < 0.2
      ? 'the Mad Prophet, who only bothered with the impossible'
      : mean > 0.55
        ? 'the Careful Prophet, who mostly said what everyone suspected'
        : share(RUIN) > 0.6
          ? 'the Crow, who saw every crown roll before it did'
          : share(GLORY) > 0.55
            ? 'the Kingmaker, whose good word was worth an army'
            : kept.length > past.length * 0.65
              ? 'the True Voice, because arguing with you was a waste of time'
              : 'the Interpreter, for reasons no two scholars agree on';
  const best = [...kept].sort((a, b) => a.odds - b.odds)[0];
  const worst = [...lost].sort((a, b) => b.odds - a.odds)[0];
  return (
    <div className="taleof">
      <p>They remember you as {who}.</p>
      {best && (
        <p>
          <b>Your greatest.</b> In year {best.at}, when it was {odds(best.odds)}, you said: “
          <Plain s={say(best)} />
          .” And so it was.
        </p>
      )}
      {worst && worst !== best && (
        <p>
          <b>Your worst.</b> It was {odds(worst.odds)}: “<Plain s={say(worst)} />
          .” It never happened.
        </p>
      )}
    </div>
  );
}
type Help = [k: PowerKey, c: number, a?: number, b?: number];
/** Which miracles push a prophecy the right way, already pointed at the right realm. */
function helps(p: Prophecy): Help[] {
  const A = E.pols.get(p.a);
  const B = E.pols.get(p.b);
  const on = (k: PowerKey, q?: { id: number; cap: number }): Help[] => (q ? [[k, q.cap, q.id]] : []);
  const fight = (q?: { id: number; cap: number; cells: number }, r?: { id: number; cells: number }): Help[] =>
    // War is only a help to the side that would win it.
    q && r && q.id !== r.id && q.cells > r.cells ? [['hatred', q.cap, q.id, r.id]] : [];
  switch (p.kind) {
    case 'fall':
    case 'shrink':
    case 'split':
      return [...on('schism', A), ...on('madden', A)];
    case 'stand':
      return [...(A?.wars ? on('peace', A) : []), ...on('anoint', A)];
    case 'grow':
      return [...on('anoint', A), ...on('gold', A)];
    case 'capture': {
      const o = E.pols.get(E.f!.live.own[E.cities.get(p.a)?.cell ?? 0]);
      return [...fight(B, o), ...on('anoint', B)];
    }
    case 'lose':
      return [...on('madden', A), ...on('schism', A)];
    case 'kneel':
      return [...fight(B, A), ...on('anoint', B)];
    case 'outgrow':
      return [...on('anoint', A), ...on('schism', B)];
    case 'learn':
      return A ? [['inspire', A.cap]] : [];
    case 'faith':
      return on('smite', A);
    case 'crown':
      return [
        ['crown', p.c],
        ['revolt', p.c],
      ];
    default:
      return [];
  }
}
/** Where a spoken prophecy stands today, in the world's own numbers. */
function standing(p: Prophecy): string {
  const f = E.f!;
  const A = E.pols.get(p.a);
  const B = E.pols.get(p.b);
  const war = (x: number, y: number) =>
    f.wars.some(w => (w.a.includes(x) && w.d.includes(y)) || (w.a.includes(y) && w.d.includes(x)));
  const n = (k: number, w: string) => `${k} ${w}${k === 1 ? '' : 's'}`;
  const mood = (q: { unrest: number; wars: number; cells: number }) =>
    `${n(q.cells, 'province')}, ${q.wars ? `${n(q.wars, 'war')} on its hands` : 'at peace'}, ${q.unrest > 0.5 ? 'close to revolt' : q.unrest > 0.25 ? 'restless' : 'calm'}`;
  switch (p.kind) {
    case 'grow':
      return A ? `${A.cells} of ${p.n} provinces` : '';
    case 'shrink':
      return A ? `${n(A.cells, 'province')}, must drop to ${p.n}` : '';
    case 'outgrow':
      return A && B ? `${A.cells} provinces against ${B.cells}` : '';
    case 'capture': {
      const c = E.cities.get(p.a);
      const o = c && E.pols.get(f.live.own[c.cell]);
      return !c
        ? ''
        : !o
          ? 'No realm holds the city'
          : `Held by ${the(o.name)}, ${war(o.id, p.b) ? 'and they are at war' : 'and they are at peace'}`;
    }
    case 'kneel':
      return A && B
        ? `${A.cells} provinces against ${B.cells}, ${war(A.id, B.id) ? 'at war' : 'at peace'}`
        : '';
    case 'crown': {
      const m = f.pols.reduce((x, q) => (!q.died && q.cul === p.a ? Math.max(x, q.cells) : x), 0);
      return m ? `Their largest realm has ${m} of 12 provinces` : 'They have no realm yet';
    }
    case 'faith':
      return A ? `Its rulers keep ${E.rels.get(A.rel)?.name ?? 'the old ways'}` : '';
    case 'fall':
    case 'stand':
    case 'split':
    case 'lose':
      return A ? mood(A) : '';
    default:
      return '';
  }
}
function Said({ p, y }: { p: Prophecy; y: number }) {
  const d = p.live - p.odds;
  return (
    <li className={`said ${p.state}`} onClick={() => E.go(p.c)}>
      <span className="say">
        <Rich s={say(p)} />
      </span>
      {p.state === 'open' ? (
        <>
          <span className="stand">{standing(p)}</span>
          <div className="odds">
            <i style={{ width: `${p.live * 100}%` }} />
            <s style={{ left: `${p.odds * 100}%` }} />
          </div>
          <span className="meta">
            <span>
              Now {odds(p.live)}
              {Math.abs(d) > 0.08 ? (d > 0 ? ', better than before' : ', worse than before') : ''}
            </span>
            <b>
              {p.pay} renown, {Math.max(0, p.by - y)} years left
            </b>
          </span>
          {p.moved && (
            <span className={`moved ${p.moved.to > p.moved.from ? 'up' : 'down'}`}>
              {PW[p.moved.k].name} in year {p.moved.y} {p.moved.to > p.moved.from ? 'helped' : 'hurt'} this one:
              from {odds(p.moved.from)} to {odds(p.moved.to)}
            </span>
          )}
          <span className="rowbtn helps">
            {helps(p).map(([k, c, a, b], i) => {
              const cost = priceOf(E.f!.game!, PW[k]);
              return (
                <button
                  key={k + i}
                  title={PW[k].note}
                  disabled={E.f!.game!.inf < cost}
                  onClick={ev => {
                    ev.stopPropagation();
                    E.go(c);
                    E.cast(k, c, a, b);
                  }}
                >
                  {PW[k].name}
                  <em>{cost}</em>
                </button>
              );
            })}
          </span>
        </>
      ) : (
        <span className="meta">
          <b>{p.state === 'kept' ? `Kept. ${p.pay} renown` : 'Broken'}</b>
        </span>
      )}
    </li>
  );
}
