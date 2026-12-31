// Lives beside the history: a page to pick somebody, and a page that tells their life as it happens.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { useEffect, useRef, useState } from 'react';
import type { LifeD, LifeLine } from '../game/lives';
import { E, CLOSE, useEngine, type Sel } from './engine';
import { useAnswer } from './extra';
import { Portrait } from './Heraldry';
import { Bar, Rich } from './Inspector';
import { cap } from './text';
import './css/lives.css';

/** How fast a followed life is told, in years a second. */
const PACES: [string, number][] = [
  ['Slowly', 0.12],
  ['Year by year', 0.4],
  ['Quickly', 2],
];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Opens the page where somebody new can be picked, for a place or for the largest town. */
export function openLives(cell = -1) {
  E.lifeAt = cell;
  E.select({ kind: 'life', id: 0 });
}
export function LifePage({ s }: { s: Sel }) {
  return s.id ? <Story id={s.id} /> : <Pick />;
}
/** A button for the page of a town. */
export function LiveHere({ id }: { id: number }) {
  const c = E.cities.get(id);
  if (!c || c.dead) return null;
  return (
    <section>
      <h3>Live here</h3>
      <p>Be born in {c.name}, or meet somebody grown, and stay beside them for as long as they live.</p>
      <button onClick={() => openLives(c.cell)}>Follow somebody from {c.name}</button>
    </section>
  );
}
function Pick() {
  const e = useEngine();
  const towns = [...E.cities.values()].filter(c => !c.dead).sort((a, b) => b.pop - a.pop);
  const [cell, setCell] = useState(E.lifeAt >= 0 ? E.lifeAt : (towns[0]?.cell ?? -1));
  const [wish, setWish] = useState('');
  const [grown, setGrown] = useState(false);
  const open = useAnswer<[string, string][]>('callings', cell, 10) ?? [];
  const known = useAnswer<LifeLine[]>('lives', 0) ?? [];
  const begin = () => {
    E.beginLife(cell, open.some(q => q[0] === wish) ? wish : '', grown);
    E.go(cell, CLOSE.town);
  };
  const newest = known[0]?.id ?? 0;
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (seen.current !== null && newest > seen.current) {
      E.select({ kind: 'life', id: newest });
      E.run(PACES[0][1]);
    }
    if (known.length || seen.current === null) seen.current = newest;
  }, [newest, known.length]);
  return (
    <>
      <header>
        <h2>Follow a life</h2>
        <p>
          Pick anybody. They have a family, friends, a rival, a wish and something they hide. Time slows down
          to their pace.
        </p>
      </header>
      {towns.length === 0 ? (
        <p>There are no towns yet. Let a few centuries pass.</p>
      ) : (
        <div className="lifepick">
          <label>
            Where
            <select value={cell} onChange={x => setCell(+x.target.value)}>
              {!towns.some(c => c.cell === cell) && <option value={cell}>The place you chose</option>}
              {towns.slice(0, 60).map(c => (
                <option key={c.id} value={c.cell}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Who becomes
            <select value={wish} onChange={x => setWish(x.target.value)}>
              <option value="">whatever life makes of them</option>
              {open.map(([k, n]) => (
                <option key={k} value={k}>
                  {/^[aeiou]/i.test(n) ? 'an' : 'a'} {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Begin
            <select value={grown ? 1 : 0} onChange={x => setGrown(x.target.value === '1')}>
              <option value={0}>on the day they are born</option>
              <option value={1}>when they are grown</option>
            </select>
          </label>
          <button className="go" onClick={begin} disabled={!!e.progress}>
            Begin this life
          </button>
        </div>
      )}
      <Known />
      {known.length > 0 && (
        <section>
          <h3>Lives you have followed</h3>
          <ul className="known">
            {known.map(l => (
              <li key={l.id}>
                <button className="link" onClick={() => E.select({ kind: 'life', id: l.id })}>
                  {l.name}
                </button>
                , {l.what}, {l.died ? `${l.born} to ${l.died}` : `born in year ${l.born}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
/** People the history already has a name for. */
function Known() {
  const list = useAnswer<{ who: string; name: string; what: string }[]>('notable', 0, 10) ?? [];
  const [who, setWho] = useState('');
  if (!list.length) return null;
  const at = list.some(x => x.who === who) ? who : list[0].who;
  return (
    <div className="lifepick">
      <label>
        Or somebody the chronicle knows
        <select value={at} onChange={x => setWho(x.target.value)}>
          {list.map(x => (
            <option key={x.who} value={x.who}>
              {x.name}, {x.what}
            </option>
          ))}
        </select>
      </label>
      <button className="go" onClick={() => followThem(at)}>
        Follow them
      </button>
    </div>
  );
}
/** Turns to somebody who is already there, and opens their page once it is written. */
export function followThem(who: string) {
  const newest = async () => (await E.ask<LifeLine[]>('lives', 0))?.[0];
  const before = newest();
  E.followSomebody(who);
  void Promise.all([before, newest()]).then(([was, l]) => {
    // When nobody new is there, a note has said why.
    if (!l || l.id === was?.id) return;
    E.select({ kind: 'life', id: l.id });
    E.run(PACES[0][1]);
  });
}
/** A button for the pages of people the chronicle knows. */
export const FollowButton = ({ who, name }: { who: string; name: string }) => (
  <button onClick={() => followThem(who)}>Follow the life of {name}</button>
);
/** What a god can press into somebody's hand. */
function Gifts({ d }: { d: LifeD }) {
  const free = E.save?.mode === 'sandbox' || !!E.f?.cheats;
  const line = d.gifts.map(g => `${g.name.toLowerCase()} in year ${g.y}`).join(', ');
  return (
    <section className="gifts">
      <h3>Gifts and curses</h3>
      {line && <p>From you: {line}.</p>}
      {free && !d.died && (
        <>
          {[false, true].map(bad => (
            <div className="rowbtn" key={`${bad}`}>
              {d.offer
                .filter(o => o[3] === bad)
                .map(([k, name, says]) => (
                  <button key={k} title={says} className={bad ? 'curse' : ''} onClick={() => E.gift(d.id, k)}>
                    {name}
                  </button>
                ))}
            </div>
          ))}
          <small>These are real. What {d.name} does with one changes the history around them.</small>
        </>
      )}
    </section>
  );
}
function Story({ id }: { id: number }) {
  const e = useEngine();
  const d = useAnswer<LifeD>('life', id);
  const last = useRef<LifeD | null>(null);
  if (d) last.current = d;
  const shown = d ?? (last.current?.id === id ? last.current : null);
  const over = !!shown?.died;
  const waits = !!shown?.fork && !shown.answered;
  // Time stops for the last page, and for a choice, unless the player is hurrying past.
  useEffect(() => {
    if (over && E.speed) E.run(0);
  }, [over]);
  useEffect(() => {
    if (waits && E.speed && E.speed <= 0.5) E.run(0);
  }, [waits, shown?.fork?.key]);
  if (!shown) return <p>{SAY.loading}</p>;
  const age = (shown.died || shown.year) - shown.born;
  const answer = (yes: boolean | null) => {
    if (yes !== null) E.whisper(id, yes);
    E.run(PACES[0][1]);
  };
  const pace = e.speed || E.wish;
  return (
    <>
      <header>
        <h2>{shown.name}</h2>
        <p>
          {cap(shown.what)},{' '}
          {shown.died ? `${shown.born} to ${shown.died}` : age === 1 ? 'one year old' : `${age} years old`}.{' '}
          <Rich s={shown.where} />.
        </p>
      </header>
      <div className="sitter">
        <Portrait
          s={{
            name: shown.name,
            house: `life${shown.id}`,
            people: shown.cul,
            fem: shown.fem,
            age,
            gov: shown.crowned ? shown.gov : 'commoner',
            era: 0,
            color: shown.color,
            mad: false,
            blessed: false,
            traits: shown.nature,
          }}
        />
        <div className="bars">
          {shown.bars.map(([n, v]) => (
            <Bar key={n} n={n} v={v} />
          ))}
        </div>
      </div>
      {over && shown.next && <FollowButton {...shown.next} />}
      {over && shown.again && !shown.then && (
        <button onClick={() => followThem(`next:${id}`)}>Look for who {shown.name} is next</button>
      )}
      {shown.then && <Other say="Born again as" l={shown.then} />}
      {shown.was && <Other say="Was once" l={shown.was} />}
      {!over && (
        <div className="paces" role="group" aria-label="How fast to live">
          {PACES.map(([n, v]) => (
            <button key={n} aria-pressed={e.speed === v} onClick={() => E.run(v)}>
              {n}
            </button>
          ))}
          <button aria-pressed={!e.speed} onClick={() => E.run(0)}>
            Wait
          </button>
        </div>
      )}
      {waits && !over && (
        <div className="fork" role="group" aria-label="A choice">
          <b>{shown.fork!.ask}</b>
          <button onClick={() => answer(true)}>{shown.fork!.yes}</button>
          <button onClick={() => answer(false)}>{shown.fork!.no}</button>
          <button className="own" onClick={() => answer(null)}>
            Let {shown.name} decide
          </button>
        </div>
      )}
      {shown.want && (
        <p className="want">
          Wants {shown.want}.{shown.wantMet > 0 && ` Got it in ${shown.wantMet}.`}
        </p>
      )}
      {shown.secret && (
        <p className="want">
          {shown.secretOut ? `Everybody knows since ${shown.secretOut}` : 'Only you know this'}:{' '}
          {shown.secret}.
        </p>
      )}
      <Gifts d={shown} />
      <Pages d={shown} pace={pace} />
      <Cast d={shown} />
    </>
  );
}
const Other = ({ say, l }: { say: string; l: { id: number; name: string } }) => (
  <p className="want">
    {say}{' '}
    <button className="link" onClick={() => E.select({ kind: 'life', id: l.id })}>
      {l.name}
    </button>
    .
  </p>
);
/** The story, newest first. What happened this year appears season by season, at the speed of the clock. */
function Pages({ d, pace }: { d: LifeD; pace: number }) {
  const years = [...new Set(d.pages.map(p => p.y))].reverse();
  const quarter = pace <= 1 ? 1 / pace / 4.4 : 0;
  return (
    <section className="lifestory">
      <h3>{d.died ? PAGE.wholeStory : 'The story so far'}</h3>
      {years.map(y => (
        <div key={y} className="lifeyear">
          <h4>
            {y} <span>{y - d.born ? `age ${y - d.born}` : 'the beginning'}</span>
          </h4>
          {d.pages
            .filter(p => p.y === y)
            .map((p, k) => (
              <p
                key={k}
                className={`${p.big ? 'mark' : ''} ${y === d.year ? 'newline' : ''}`}
                style={y === d.year ? { animationDelay: `${(p.q * quarter).toFixed(1)}s` } : undefined}
              >
                <i>{SEASONS[p.q]}.</i> <Rich s={p.s} />.
              </p>
            ))}
        </div>
      ))}
    </section>
  );
}
function feeling(warm: number): string {
  if (warm > 0.7) return 'dear';
  if (warm > 0.35) return 'close';
  if (warm > 0) return 'on good terms';
  return warm > -0.3 ? 'cool' : 'an enemy';
}
function Cast({ d }: { d: LifeD }) {
  return (
    <section>
      <h3>The people in it</h3>
      <ul className="lifecast">
        {d.cast.map(p => (
          <li key={p.id} className={p.died ? 'gone' : ''}>
            {p.life ? (
              <button className="link" onClick={() => E.select({ kind: 'life', id: p.life! })}>
                {p.name}
              </button>
            ) : (
              <b>{p.name}</b>
            )}{' '}
            {p.role}
            {!p.died && !p.life && !d.died && (
              <button className="turn" onClick={() => followThem(`person:${d.id}:${p.id}`)}>
                {SAY.follow}
              </button>
            )}
            <span>
              {p.died
                ? `died in ${p.died}, at ${p.age}`
                : p.near
                  ? `${p.age}, ${feeling(p.warm)}`
                  : `${p.age}, out of touch`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
