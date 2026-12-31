import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { upper } from '../sim/core';
import { useEffect, useRef, useState } from 'react';
import { E, CLOSE, useEngine } from './engine';
import { useAnswer } from './extra';
import type { CounselD } from '../game/counsel';
import { css } from '../render/paint';
import { Mask } from './Heraldry';
import { TEMPER, type Advice, type God, type Pan } from '../sim/pantheon';
import { PW } from '../sim/powers';
import { millions } from './text';
import { Rich } from './Inspector';
const pc = (x: number) => (x > 0 && x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`);
export function PantheonPanel() {
  const e = useEngine();
  const pan = e.f!.pan!;
  return pan.phase === 'choose' ? <Choose /> : <Live pan={pan} />;
}
function Choose() {
  const e = useEngine();
  const cs = e.f!.cards;
  const [id, setId] = useState(0);
  const [name, setName] = useState('');
  const c = cs.find(x => x.id === id);
  const speak = useRef<HTMLButtonElement>(null);
  // On a small screen the button waits below the list, so a choice brings it into view.
  useEffect(() => {
    if (id) speak.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [id]);
  return (
    <div className="oracle">
      <header>
        <h2>Choose your people</h2>
      </header>
      <p>
        They will be the first to hear you. A god lives on worship: the more people pray to you, the more
        miracles you can afford. Three other gods are choosing too. Win three in five of all souls, or lead
        when the age of gods closes.
      </p>
      <ul className="cards">
        {cs.map(x => (
          <li key={x.id}>
            <button
              className="prop"
              aria-pressed={x.id === id}
              onClick={() => {
                setId(x.id);
                setName(x.god);
                E.setMode('cultures');
                E.select(null);
                E.go(x.home);
              }}
            >
              <span className="say">
                <i className="sw" style={{ background: css(x.color) }} />
                {x.name}
              </span>
              <span className="meta">
                <span>{x.traits.join(', ')}</span>
              </span>
              <span className="meta">
                <span>
                  {millions(x.pop)} people,{' '}
                  {x.realms === 0 ? 'no realms yet' : x.realms === 1 ? 'one realm' : `${x.realms} realms`}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {c && (
        <label className="godname">
          The {c.name} will call you
          <input value={name} maxLength={18} onChange={x => setName(x.target.value)} />
        </label>
      )}
      <button
        ref={speak}
        className="strong"
        disabled={!c}
        onClick={() => {
          E.setMode('faiths');
          E.choose(id, name);
        }}
      >
        {c ? `Speak to the ${c.name}` : 'Pick a people'}
      </button>
    </div>
  );
}
function Live({ pan }: { pan: Pan }) {
  const e = useEngine();
  const me = pan.gods[0];
  const over = pan.phase !== 'live';
  const rank = [...pan.gods].sort((a, b) => b.share - a.share);
  const free = Math.max(0, 1 - pan.gods.reduce((s, g) => s + g.share, 0));
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!over) setSeen(false);
  }, [over]);
  const was = (g: God) => pan.hist[Math.max(0, pan.hist.length - 6)]?.[g.id - 1] ?? g.share;
  const lead = rank[0] === me ? rank[1] : rank[0];
  return (
    <div className="oracle">
      <header>
        <h2>{me.name}</h2>
        <span className="powernow">
          <b>{Math.floor(me.power)}</b> power
        </span>
      </header>
      {over && !seen ? (
        <div className="callout">
          <h3>
            {pan.phase === 'won'
              ? 'Your name fills the sky'
              : me.share < 0.02
                ? 'Your name is forgotten'
                : rank[1] === me
                  ? 'You come second'
                  : 'Others are louder'}
          </h3>
          <p>
            {pan.why}, in year {pan.when}.{' '}
            {pan.phase === 'won'
              ? `You worked ${me.deeds} miracles.`
              : `At your height, ${pc(me.best)} of all people prayed to you.`}
          </p>
          <div className="rowbtn">
            <button
              className="strong"
              onClick={() =>
                E.start(
                  {
                    ...E.save!,
                    acts: [],
                    pick: undefined,
                    year: 0,
                    cfg: { ...E.save!.cfg, seed: Math.floor(Math.random() * 1e6) },
                  },
                  'play',
                )
              }
            >
              {SAY.newWorld}
            </button>
            <button onClick={() => E.start({ ...E.save!, acts: [], pick: undefined, year: 0 }, 'play')}>
              {PAGE.tryAgain}
            </button>
            <button
              onClick={() => {
                E.legend = true;
                E.bump();
              }}
            >
              Read your legend
            </button>
            <button onClick={() => setSeen(true)}>{PAGE.keepWatching}</button>
          </div>
        </div>
      ) : (
        <p>
          {upper(pc(me.share))} of all people pray to you. That gives {me.income.toFixed(2)} power a year. Win{' '}
          {Math.round(pan.goal * 100)}% of all souls, or lead when the age of gods closes in year {pan.end}.
        </p>
      )}
      {!over && pan.league && <League pan={pan} />}
      {!over && pan.offer && <Bargain pan={pan} o={pan.offer} />}
      {!over && !pan.prayers?.length && <Counsel />}
      {!over && <Prayers pan={pan} />}
      {!over && !me.fell && <Priests full={me.power >= 38} />}
      <ul className="gods">
        {rank.map(g => {
          const d = g.share - was(g);
          return (
            <li key={g.id} className={g.fell ? 'fell' : ''}>
              <button
                onClick={() => {
                  E.setMode('faiths');
                  E.select({ kind: 'religion', id: g.rel });
                }}
              >
                <Mask name={g.name} temper={g.temper} color={g.color} size={46} asleep={!!g.fell} />
                <span className="gn">
                  <b>{g.name}</b>
                  <span>{g.id === 1 ? 'you' : TEMPER[g.temper].name}</span>
                  <em>{g.fell ? 'forgotten' : pc(g.share)}</em>
                </span>
                <span className="gbar">
                  <i style={{ width: `${(100 * g.share) / pan.goal}%`, background: css(g.color) }} />
                </span>
                {!g.fell && !over && g.id > 1 && (pan.pacts?.[g.id] ?? 0) > e.f!.year && (
                  <span className="gs pactline">At peace with you until {pan.pacts![g.id]}</span>
                )}
                {!g.fell && !over && g.id > 1 && (pan.grudge?.[g.id] ?? 0) > e.f!.year && (
                  <span className="gs sore">Angry with you until {pan.grudge![g.id]}</span>
                )}
                {!g.fell && (
                  <span className="gs">
                    {g.realms} {g.realms === 1 ? 'realm' : 'realms'}
                    {Math.abs(d) > 0.012 ? (d > 0 ? ', growing' : ', shrinking') : ''}
                    {g.id > 1 && g.last ? `. ${g.last}, year ${g.lastY}` : ''}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <Shares pan={pan} />
      <p className="gifts">
        {pc(free)} of people still follow older spirits, or no god at all. They are the easiest to win.
      </p>
      {!over && (
        <details>
          <summary>How to win souls</summary>
          <ul className="tips">
            {pan.wise && (
              <li>
                These gods are clever. A prayer you leave waiting for a generation may be answered by someone
                else.
              </li>
            )}
            <li>
              Vary your miracles. Each repeat makes the same one dearer for a generation. One that was prayed
              for always costs its plain price.
            </li>
            <li>
              {PW.convert.name} where your faith is already a minority. It turns stripes into solid colour.
            </li>
            <li>{PW.prophet.name} into lands that follow no god.</li>
            <li>
              Faith follows the sword. {PW.anoint.name} in a realm that worships you, and what it conquers may
              convert.
            </li>
            <li>
              {lead && !lead.fell ? `${lead.name} is your nearest rival. ` : ''}
              {PW.schism.name} or {PW.madden.name.toLowerCase()} breaks the realms that carry a rival's faith.
            </li>
            <li>
              {PW.shrine.name} in your largest city. It keeps winning souls long after you have looked away.
            </li>
            <li>
              When a rival realm is surrounded by yours, {PW.holywar.name.toLowerCase()}. It costs a lot and
              settles a lot.
            </li>
          </ul>
        </details>
      )}
    </div>
  );
}
function League({ pan }: { pan: Pan }) {
  const t = pan.gods[pan.league!.g - 1];
  const mine = t.id === 1;
  return (
    <section className="prayer league">
      <b>{mine ? 'The gods are united against you' : `The gods are united against ${t.name}`}</b>
      <p>
        {mine
          ? `They act twice as often until you fall below 39% of souls, or win. A god with a pact stays out of it.`
          : `You are part of the league, and earn 40% more power until ${t.name} falls below 39% of souls. The other two will leave your people alone.`}
      </p>
    </section>
  );
}
/** One good idea at a time, for anyone who does not know what to do with their power. */
function Priests({ full }: { full: boolean }) {
  const e = useEngine();
  const [a, setA] = useState<Advice | null | 'none'>(null);
  const y = e.f!.year;
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (a && y - at > 60) setA(null);
  }, [y, at, a]);
  const ask = () => {
    void E.ask<Advice>('advice', 0).then(x => {
      setA(x ?? 'none');
      setAt(E.f!.year);
    });
  };
  return (
    <section className="priests">
      {full && <p className="sore">Your power is full. New worship is going to waste.</p>}
      {a && a !== 'none' ? (
        <>
          <p>
            “<Rich s={a.s} />
            .”
          </p>
          <div className="rowbtn">
            <button
              onClick={() => {
                E.go(a.c, CLOSE.thing);
                if (E.power !== a.k) E.arm(a.k);
                E.aim = a.c;
                setA(null);
              }}
            >
              Take me there<em>{a.cost}</em>
            </button>
            <button onClick={ask}>Something else</button>
          </div>
        </>
      ) : (
        <>
          <button onClick={ask}>Ask your priests</button>
          {a === 'none' && <p className="gifts">They have no ideas you can afford yet.</p>}
        </>
      )}
    </section>
  );
}
function Bargain({ pan, o }: { pan: Pan; o: NonNullable<Pan['offer']> }) {
  const g = pan.gods[o.g - 1];
  const pays = o.kind === 'threat' || o.kind === 'bribe';
  const poor = pays && pan.gods[0].power < o.pay;
  return (
    <section
      className="prayer bargain"
      style={{ borderColor: css(g.color) }}
      aria-label={`An offer from ${g.name}`}
    >
      <b className="who">
        <Mask name={g.name} temper={g.temper} color={g.color} />
        {g.name} has an offer
      </b>
      <p>{o.s}.</p>
      <div className="rowbtn">
        <button className="strong" disabled={poor} onClick={() => E.answer(g.id, true)}>
          {pays ? `Pay ${o.pay}` : 'Agree'}
        </button>
        <button onClick={() => E.answer(g.id, false)}>Refuse</button>
      </div>
      <p className="gifts">
        A harmful miracle on {g.name}'s people, or turning their hearts, breaks the pact.
        {o.kind === 'threat' ? ' Refusing makes an enemy.' : ''}
      </p>
    </section>
  );
}
/** Requests from the faithful, each with the miracles that would answer it. One press goes there and does it. */
/** For the first few miracles: one good thing to do, why, and a button that does it. */
function Counsel() {
  const e = useEngine();
  const d = useAnswer<CounselD>('counsel', 0, 1);
  const me = e.f!.pan!.gods[0];
  if (!d) return null;
  const poor = me.power < d.cost;
  return (
    <section className="prayers" aria-label="What your priests advise">
      <div className="prayer">
        <b className="who">
          {me.deeds ? 'Your priests have another idea' : 'What your priests would do first'}
        </b>
        <p>
          <Rich s={d.s} />.
        </p>
        {poor && (
          <p className="gifts">
            It costs {d.cost} power and you have {Math.floor(me.power)}. Press Play and let a few years of
            prayer add up.
          </p>
        )}
        <div className="rowbtn">
          <button
            className="strong"
            disabled={poor}
            title={PW[d.k].note}
            onClick={() => {
              E.go(d.c);
              E.cast(d.k, d.c, d.a);
            }}
          >
            {d.name}
            <em>{d.cost}</em>
          </button>
          <button onClick={() => E.go(d.c, CLOSE.thing)}>Look</button>
        </div>
      </div>
    </section>
  );
}
function Prayers({ pan }: { pan: Pan }) {
  const e = useEngine();
  const qs = [...(pan.prayers ?? [])].sort((a, b) => +(b.kind === 'plot') - +(a.kind === 'plot'));
  const y = e.f!.year;
  const me = pan.gods[0];
  if (!qs.length) {
    return pan.answered ? (
      <p className="gifts">
        No one is asking for anything just now. You have answered {pan.answered}{' '}
        {pan.answered === 1 ? 'prayer' : 'prayers'}.
      </p>
    ) : null;
  }
  return (
    <section className="prayers" aria-label="Prayers">
      {qs.map(q => (
        <div
          key={q.id}
          className={q.kind === 'plot' ? 'prayer plot' : 'prayer'}
          style={q.by ? { borderColor: css(pan.gods[q.by - 1].color) } : undefined}
        >
          {q.by && (
            <b className="who">
              <Mask
                name={pan.gods[q.by - 1].name}
                temper={pan.gods[q.by - 1].temper}
                color={pan.gods[q.by - 1].color}
              />
              {pan.gods[q.by - 1].name} is plotting
            </b>
          )}
          <p>
            <Rich s={q.s} />.
          </p>
          <span className="wait" title={`${q.until - y} years left`}>
            <i style={{ width: `${Math.max(0, (100 * (q.until - y)) / (q.until - q.y))}%` }} />
          </span>
          {pan.wise && y - q.y >= 18 && q.kind !== 'plot' && q.kind !== 'omen' && (
            <p className="sore">Another god is listening too.</p>
          )}
          <div className="rowbtn">
            {q.want.map((k, i) => (
              <button
                key={k}
                className={i ? '' : 'strong'}
                disabled={me.power < PW[k].cost}
                title={PW[k].note}
                onClick={() => {
                  E.go(q.c);
                  E.cast(k, q.c, PW[k].target === 'realm' ? q.pol : undefined);
                }}
              >
                {PW[k].name}
                <em>{PW[k].cost}</em>
              </button>
            ))}
            <button onClick={() => E.go(q.c, CLOSE.thing)}>Look</button>
          </div>
        </div>
      ))}
      {(pan.answered ?? 0) < 3 && (
        <p className="gifts">
          An answered prayer pays back what it cost, adds a little more, and wins souls nearby.
        </p>
      )}
    </section>
  );
}
export function Shares({ pan }: { pan: Pan }) {
  const h = pan.hist;
  const n = h.length;
  if (n < 3) return null;
  const W = 340;
  const H = 96;
  const X = (i: number) => (i / (n - 1)) * W;
  const base = h.map(() => 0);
  return (
    <figure className="shares">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Share of all souls over time"
      >
        <rect width={W} height={H} fill="#cfdcd8" />
        {pan.gods.map(g => {
          const lo = [...base];
          h.forEach((r, i) => {
            base[i] += r[g.id - 1] ?? 0;
          });
          return (
            <path
              key={g.id}
              fill={css(g.color)}
              d={`M${base.map((v, i) => `${X(i).toFixed(1)} ${(H - v * H).toFixed(1)}`).join('L')}L${lo
                .map((v, i) => `${X(i).toFixed(1)} ${(H - v * H).toFixed(1)}`)
                .reverse()
                .join('L')}Z`}
            />
          );
        })}
      </svg>
      <figcaption>
        Every soul{pan.free ? '' : ` since year ${pan.end - 1100}`}, by the god it prays to
      </figcaption>
    </figure>
  );
}
