// The gods of a world where gods come and go: who they are, what they were, who may be next, and being one of them.
import { PAGE } from '../words/pages';
import type { WaitD } from '../game/waiting';
import { upper } from '../sim/core';
import { useEffect, useState } from 'react';
import type { CultD, GodD, HeavenD, SeatD, TableD } from '../game/heaven';
import { OWN, ORDER } from '../sim/decrees';
import { RAISE } from '../sim/divine/strain';
import { BLOWS } from '../sim/blows';
import type { Told } from '../sim/divine/cult';
import type { God } from '../sim/pantheon';
import { css } from '../render/paint';
import { E, CLOSE, useEngine } from './engine';
import { Clash } from './Footing';
import { useAnswer } from './extra';
import { myGod } from './god';
import { Mask } from './Heraldry';
import { Rich } from './Inspector';
import { Shares } from './Pantheon';
import { cap, millions } from './text';
import './css/heaven.css';

const pc = (x: number) => (x > 0 && x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`);
const order = (c: number, a = 0, b = 0, s?: string) => E.bid(c, a, b, s);

/** The side panel of the ways to play that are about gods. */
export function HeavenPanel() {
  const e = useEngine();
  const me = myGod(e.f);
  // Asked again at once when the player has done something, and otherwise as the years pass.
  const stamp = me ? me.id * 10000 + me.deeds * 100 + Math.min(99, Math.floor(me.power)) : 0;
  const d = useAnswer<HeavenD>('heaven', stamp, 2);
  const [being, setBeing] = useState(false);
  if (!d) return null;
  const alive = me && !me.fell;
  return (
    <div className="oracle heaven">
      <header>
        <h2>{alive ? me.name : 'The gods'}</h2>
        {alive && (
          <span className="powernow">
            <b>{Math.floor(me.power)}</b> points
          </span>
        )}
      </header>
      {being && !alive ? (
        <Birth close={() => setBeing(false)} />
      ) : (
        <>
          {alive ? (
            <Self g={me} d={d.gods[me.id - 1]} d0={d} />
          ) : (
            <>
              <p>
                {me
                  ? `${me.name} was forgotten in year ${me.fell}. Gods have come back from worse.`
                  : 'Nobody is forced to be anybody. Watch, or become one of them in whatever year you like.'}
              </p>
              <div className="rowbtn">
                <button className="strong" onClick={() => setBeing(true)}>
                  {me ? 'Be born again' : 'Become a god'}
                </button>
              </div>
            </>
          )}
          <Sky d={d} />
        </>
      )}
    </div>
  );
}
/** The same, as a page of the encyclopedia of any world. */
export function Gods() {
  const d = useAnswer<HeavenD>('heaven', 0, 5);
  return d ? (
    <div className="heaven">
      <Sky d={d} />
      <Clash />
    </div>
  ) : null;
}
function Tale({ t, most = 5 }: { t: Told[]; most?: number }) {
  const [all, setAll] = useState(false);
  const shown = all || t.length <= most ? t : [t[0], ...t.slice(1 - most)];
  return (
    <>
      <ul className="told">
        {shown.map((x, i) => (
          <li key={i}>
            <time>{x.y}</time>
            <span>
              <Rich s={x.s} />.
            </span>
          </li>
        ))}
      </ul>
      {shown.length < t.length && <button onClick={() => setAll(true)}>{PAGE.wholeStory}</button>}
    </>
  );
}
function Self({ g, d, d0 }: { g: God; d: GodD | undefined; d0: HeavenD }) {
  if (!d) return null;
  return (
    <>
      <p>
        You are a {d.title}. You were {d.was}. {cap(pc(g.share))} of all people pray to you, which gives{' '}
        {g.income < 0.005 ? 'no divine points yet' : `${g.income.toFixed(2)} divine points a year`}. Miracles
        that suit you cost less, and the others more.
      </p>
      <ul className="own mine">
        {d.auth.map((h, i) => (
          <li key={h.key}>
            <span>
              {cap(h.name)}
              <small>
                {h.how}, {h.y}
              </small>
            </span>
            {d.auth.length > 1 && (
              <>
                <button onClick={() => order(ORDER.letGo, 0, i + 1)}>Let it go</button>
                <button disabled={g.power < RAISE} onClick={() => order(ORDER.lesser, 0, i + 1)}>
                  Make a lesser god of it<em>{RAISE}</em>
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <Strain d={d} you />
      {d.masks.map(k => (
        <p key={k.id}>
          You have answered for {k.name} since {k.y}. Its people do not know. Yet.
        </p>
      ))}
      <h3>Your story</h3>
      <Tale t={d.tale} most={4} />
      {d0.gods.length > 1 && <h3>The others</h3>}
    </>
  );
}
const Authorities = ({ d }: { d: GodD }) => (
  <ul className="own">
    {d.auth.map(h => (
      <li key={h.key}>
        <span>
          {cap(h.name)}
          <small>
            {h.how}, {h.y}
          </small>
        </span>
      </li>
    ))}
  </ul>
);
/** How near a god is to coming apart, and what it is carrying. */
function Strain({ d, you }: { d: GodD; you?: boolean }) {
  if (d.strain < 0.02 && !you) return null;
  const say =
    d.strain < 0.3
      ? `${you ? 'You hold' : 'It holds'} together well`
      : d.strain < 0.6
        ? `${you ? 'You are' : 'It is'} not quite one thing any more`
        : d.strain < 0.85
          ? `${you ? 'You are' : 'It is'} coming loose`
          : `${you ? 'You are' : 'It is'} about to be two gods`;
  return (
    <div className="strain">
      <p>
        {say}, and it is getting {d.heavier ? 'worse' : 'better'}. Weighing on {you ? 'you' : 'it'}, the
        heaviest first: {d.weighs.map(x => x.why).join('; ') || 'nothing much'}.
      </p>
      <span className={`far ${d.strain > 0.6 ? 'bad' : ''}`}>
        <i style={{ width: `${100 * d.strain}%` }} />
      </span>
      {you && d.strain > 0.2 && (
        <>
          <p>
            You could let some of it out, as a calamity. It would fall on the people who pray to you, take
            about {pc(d.relief)} off, and cost you two fifths of your points. They will remember it for two
            generations, and while they do each one costs more faith and helps less.
          </p>
          <button onClick={() => order(ORDER.vent)}>Let it out on them</button>
        </>
      )}
    </div>
  );
}
const listed = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
/** What beats what, for one authority at a time or all at once. */
function Table() {
  const t = useAnswer<TableD>('authorities', 0, 1000);
  const [at, setAt] = useState(0);
  if (!t) return null;
  const pick = (f: (j: number) => boolean) =>
    t.names.map((n, j) => ({ n, j })).filter(x => x.j !== at && f(x.j));
  const wins = pick(j => t.beats[at][j] > 0);
  const loses = pick(j => t.beats[at][j] < 0);
  const apart = pick(j => t.apart[at][j]);
  return (
    <details className="table">
      <summary>What beats what</summary>
      <p>
        It counts when gods fight and when one steals from another. Nothing here beats everything. Two that
        want to be apart can be held by one god, and it will feel it.
      </p>
      <label>
        A god of{' '}
        <select value={at} onChange={v => setAt(+v.target.value)}>
          {t.names.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <dl>
        <dt>Is strong against</dt>
        {wins.map(x => (
          <dd key={x.j}>
            {cap(x.n)} <small>{t.why[at][x.j]}</small>
          </dd>
        ))}
        {!wins.length && <dd>{PAGE.nothingSpecial}</dd>}
        <dt>Is weak against</dt>
        {loses.map(x => (
          <dd key={x.j}>
            {cap(x.n)} <small>{t.why[x.j][at]}</small>
          </dd>
        ))}
        {!loses.length && <dd>{PAGE.nothingSpecial}</dd>}
        <dt>Cannot well be one god with</dt>
        <dd>{apart.length ? cap(listed(apart.map(x => x.n))) : 'It gets on with everything'}</dd>
      </dl>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${t.names.length}, 1fr)` }}>
        {t.names.map((n, i) =>
          t.names.map((m, j) => (
            <button
              key={`${i} ${j}`}
              className={`${t.beats[i][j] > 0 ? 'win' : t.beats[i][j] < 0 ? 'lose' : ''} ${i === at ? 'now' : ''}`}
              title={`${cap(n)} ${t.beats[i][j] > 0 ? 'beats' : t.beats[i][j] < 0 ? 'loses to' : 'is even with'} ${m}`}
              aria-label={`${cap(n)} against ${m}`}
              tabIndex={-1}
              onClick={() => setAt(i)}
            />
          )),
        )}
      </div>
      <p>
        <small>Every row is one of them against all the others. Dark is a win, light is a loss.</small>
      </p>
    </details>
  );
}
function Sky({ d }: { d: HeavenD }) {
  const e = useEngine();
  const pan = e.f?.pan;
  const [open, setOpen] = useState(0);
  const [cult, setCult] = useState(0);
  const me = myGod(e.f);
  const alive = (pan?.gods ?? []).filter(g => !g.fell && d.gods[g.id - 1]).sort((a, b) => b.share - a.share);
  const dead = (pan?.gods ?? []).filter(g => g.fell && d.gods[g.id - 1]);
  const row = (g: God) => (
    <li key={g.id} className={g.fell ? 'fell' : ''}>
      <button aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? 0 : g.id)}>
        <Mask name={g.name} temper={g.temper} color={g.color} size={46} asleep={!!g.fell} />
        <span className="gn">
          <b>{upper(g.name)}</b>
          <span>{g.id === me?.id ? 'you' : d.gods[g.id - 1].auth.map(h => h.name).join(', ')}</span>
          <em>{g.fell ? `${g.born} to ${g.fell}` : pc(g.share)}</em>
        </span>
        {!g.fell && (
          <span className="gbar">
            <i style={{ width: `${100 * g.share}%`, background: css(g.color) }} />
          </span>
        )}
      </button>
      {open === g.id && <One g={g} d={d.gods[g.id - 1]} theft={d.theft} />}
    </li>
  );
  return (
    <>
      {pan && !alive.length && <p>There are no gods yet. There is only what people believe.</p>}
      {!pan && <p>In this world gods are belief and nothing more. Belief does a good deal by itself.</p>}
      {alive.length > 0 && <ul className="gods">{alive.map(row)}</ul>}
      {pan && alive.length > 1 && <Shares pan={pan} />}
      {pan && <Table />}
      {d.cults.length > 0 && (
        <section>
          <h3>{pan ? 'What people pray to, and who may be next' : 'What people pray to'}</h3>
          <ul className="gods">
            {d.cults.slice(0, 10).map(c => (
              <li key={c.id}>
                <button aria-expanded={cult === c.id} onClick={() => setCult(cult === c.id ? 0 : c.id)}>
                  <span className="gn">
                    <b>{c.name}</b>
                    <span>
                      {c.was}, {c.step}
                    </span>
                    <em>{millions(c.souls)}</em>
                  </span>
                  {pan && (
                    <span className="far">
                      <i style={{ width: `${100 * c.far}%` }} />
                    </span>
                  )}
                </button>
                {cult === c.id && <Shrine c={c} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      {dead.length > 0 && (
        <details>
          <summary>Gods nobody prays to any more</summary>
          <ul className="gods">{dead.map(row)}</ul>
        </details>
      )}
      {d.first.length > 0 && (
        <section>
          <h3>Before all this</h3>
          {d.first.map(f => (
            <p key={f.name}>
              {f.name} made {f.made}, and has been asleep since.
            </p>
          ))}
        </section>
      )}
    </>
  );
}
function Shrine({ c }: { c: CultD }) {
  const e = useEngine();
  const me = myGod(e.f);
  const pan = e.f?.pan;
  const paid = !!me && !me.fell;
  const can = E.save?.mode === 'gods' && pan && (paid || !pan.fair);
  return (
    <div className="godmore">
      <p>
        Near <Rich s={c.at} />. {pan ? 'With enough belief it would be' : 'People say it looks after'}{' '}
        {pan ? `a god of ${c.auth.join(' and ')}` : c.auth.join(' and ')}.
      </p>
      {c.but && <p>{c.but}.</p>}
      {c.war && (
        <p>
          <Rich s={c.war} />.
        </p>
      )}
      <Tale t={c.tale} />
      <div className="rowbtn">
        <button onClick={() => E.go(c.cell, CLOSE.thing)}>Look</button>
        {can && (
          <button disabled={paid && me.power < OWN.lift} onClick={() => order(ORDER.lift, c.id)}>
            Send a sign{paid && <em>{OWN.lift}</em>}
          </button>
        )}
      </div>
    </div>
  );
}
const TIE = (t: GodD['ties'][number]) =>
  t.state === 'war'
    ? `At war with ${t.name}`
    : t.state === 'pact'
      ? `At peace with ${t.name} by a pact`
      : t.feel < -0.45
        ? `Hates ${t.name}`
        : t.feel < 0
          ? `Dislikes ${t.name}`
          : `Likes ${t.name}`;
function One({ g, d, theft }: { g: God; d: GodD; theft: number }) {
  const e = useEngine();
  const pan = e.f!.pan!;
  const me = myGod(e.f);
  const playing = E.save?.mode === 'gods';
  const mine = !!me && !me.fell && me.id !== g.id && !g.fell && playing;
  const above = playing && !pan.fair && !g.fell && me?.id !== g.id;
  return (
    <div className="godmore">
      <p>
        {g.fell ? 'It was' : 'It is'} a {d.rank}
        {d.auth.length ? `, a ${d.title}` : ''}.{!g.fell && ` ${d.next}.`} Before that it was {d.was}.
        {g.last ? ` Its last act was ${g.last.toLowerCase()}, in ${g.lastY}.` : ''}
        {d.end ? ` ${d.end}.` : ''}
      </p>
      {d.ties.length > 0 && (
        <ul className="own">
          {d.ties.slice(0, 5).map(t => (
            <li key={t.id} className={t.state}>
              <span>
                {TIE(t)}
                <small>because {t.why}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      {d.masks.map(k => (
        <p key={k.id}>
          It wears the face of {k.name}, who has been dead since {k.y}.
        </p>
      ))}
      {!g.fell && <Strain d={d} />}
      {mine && Math.abs(d.edge) > 0.15 && (
        <p>What it is god of {d.edge > 0 ? 'has the better of' : 'gives way to'} what you are god of.</p>
      )}
      {!mine && <Authorities d={d} />}
      {mine && (
        <>
          <p>
            You would get away with a theft {pc(d.odds)} of the time. Being caught means war. A god with
            nothing left to be god of is gone, and its people can be yours without knowing it.
          </p>
          <ul className="own">
            {d.auth.map((h, i) => (
              <li key={h.key}>
                <span>
                  {cap(h.name)}
                  <small>
                    {h.how}, {h.y}
                  </small>
                </span>
                <button disabled={me.power < theft} onClick={() => order(ORDER.steal, g.id, i + 1)}>
                  Take it<em>{theft}</em>
                </button>
              </li>
            ))}
          </ul>
          <div className="pick">
            {BLOWS.map((b, i) => (
              <button
                key={b.key}
                disabled={me.power < b.cost}
                onClick={() => order(ORDER.strike, g.id, i + 1)}
              >
                {b.name}
                <em>{b.cost}</em>
              </button>
            ))}
            <button disabled={me.power < OWN.expose} onClick={() => order(ORDER.expose, g.id)}>
              Accuse it of wearing a mask<em>{OWN.expose}</em>
            </button>
          </div>
        </>
      )}
      {above && (
        <div className="pick">
          <button onClick={() => order(ORDER.give, g.id)}>Give it power</button>
          <button onClick={() => order(ORDER.take, g.id)}>Take its power</button>
          <button onClick={() => order(ORDER.castDown, g.id)}>Cast it down</button>
          {!me && <button onClick={() => order(ORDER.become, g.id)}>Become this god</button>}
        </div>
      )}
      {!!d.faiths.length && (
        <p>
          Prayed to in{' '}
          {d.faiths.map((r, i) => (
            <span key={r.id}>
              {i > 0 && ', '}
              <button
                className="lnk"
                onClick={() => {
                  E.setMode('faiths');
                  E.select({ kind: 'religion', id: r.id });
                }}
              >
                {r.name}
              </button>
            </span>
          ))}
          .
        </p>
      )}
      <Tale t={d.tale} />
    </div>
  );
}
/** Choosing what to have been. */
function Birth({ close }: { close: () => void }) {
  const all = useAnswer<SeatD[]>('seats', 0, 1);
  const later = useAnswer<WaitD[]>('waiting', 0, 1);
  const [code, setCode] = useState(-1);
  const [own, setOwn] = useState<number[]>([0]);
  const [name, setName] = useState('');
  const s = all?.find(x => x.code === code);
  // The world must not move while somebody decides what to be.
  useEffect(() => {
    if (E.speed) E.run(0);
  }, []);
  if (!all) return null;
  const price = s ? own.reduce((n, i) => n + (s.auth[i]?.price ?? 0), 0) : 0;
  return (
    <>
      <p>
        Every god was something first. Choose what you were. It decides who hears you, and what you can be god
        of.
      </p>
      <ul className="cards">
        {all.map(x => (
          <li key={x.code}>
            <button
              className="prop"
              aria-pressed={x.code === code}
              onClick={() => {
                setCode(x.code);
                setOwn([0]);
                setName(x.name);
                E.go(x.cell, CLOSE.thing);
              }}
            >
              <span className="say">{x.name || cap(x.was)}</span>
              <span className="meta">
                <span>
                  {x.name ? `${cap(x.was)}, near ` : 'Near '}
                  {x.at.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1')}, {millions(x.souls)} people within earshot
                </span>
              </span>
            </button>
            {x.code === code && (
              <div className="godmore">
                <Tale t={x.tale} />
                <p>Choose up to two things to be god of.</p>
                <div className="pick">
                  {x.auth.map((q, i) => (
                    <button
                      key={q.name}
                      aria-pressed={own.includes(i)}
                      onClick={() =>
                        setOwn(own.includes(i) ? own.filter(k => k !== i) : [...own, i].slice(-2))
                      }
                    >
                      {cap(q.name)}
                      <em>{q.price}</em>
                    </button>
                  ))}
                </div>
                <label className="godname">
                  They will call you
                  <input
                    value={name}
                    maxLength={18}
                    placeholder="They will think of something"
                    onChange={v => setName(v.target.value)}
                  />
                </label>
                <div className="rowbtn">
                  <button
                    className="strong"
                    disabled={!own.length}
                    onClick={() => {
                      E.setMode('faiths');
                      order(
                        ORDER.arrive,
                        x.code,
                        own.reduce((n, i) => n | (1 << i), 0),
                        name,
                      );
                      close();
                    }}
                  >
                    Speak, with {Math.max(3, x.points - price)} divine points left
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!!later?.length && (
        <>
          <h3>Not yet in this world</h3>
          <p>You can become a god in any year. Let time run, and more pasts open.</p>
          <ul className="notyet">
            {later.map(x => (
              <li key={x.what}>
                <b>{x.what}.</b> {x.needs}.
              </li>
            ))}
          </ul>
        </>
      )}
      <button onClick={close}>Not now</button>
    </>
  );
}
