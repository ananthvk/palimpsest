import { NAME, RULE_NAMES } from '../sim/words/names';
import { Here, tells } from './Here';
import { AT_SEA } from './map/here';
import { lifeSpan, PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import type { CityView } from '../game/shapes';
import { payer } from './god';
import { Teachings } from './Teachings';
import { Myth } from './Myth';
import { Heights } from './Heights';
import { More, PAGES, useAnswer } from './extra';
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Dig } from './Dig';
import { LastDay } from './Reasons';
import { E, CLOSE, useEngine, type Sel } from './engine';
import { useFolding } from './folding';
import { Taller, Topics } from './Topics';
import { css } from '../render/paint';
import { cap, millions, nature, when } from './text';
import { Written, howWritten } from './Written';
import { Hand } from './Letters';
import type { StarsD, CellD, CityD, CultureD, PolityD, ReligionD } from '../protocol';
import { Arms, Portrait } from './Heraldry';
import { cityWords, drawCity } from '../render/skyline';
import { the } from '../sim/core';
import { TownStory } from './TownStory';
import { PastOf } from './Event';
import { rulerId } from './RulerPage';
import { position } from '../game/place';

const KIND: Record<string, Sel['kind']> = {
  p: 'polity',
  c: 'culture',
  r: 'religion',
  t: 'city',
  b: 'beast',
  a: 'piece',
  i: 'relic',
  y: 'game',
  o: 'gang',
  z: 'spirit',
  g: 'art',
  m: 'master',
  h: 'line',
  e: 'plant',
  f: 'water',
  w: 'war',
  j: 'journey',
  k: 'case',
};
export function Rich({ s }: { s: string }) {
  const parts = s.split(/(\[\[\w\d+\|[^\]]+\]\])/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = /^\[\[(\w)(\d+)\|([^\]]+)\]\]$/.exec(p);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        const open = (ev: { stopPropagation: () => void }) => {
          ev.stopPropagation();
          show({ kind: KIND[m[1]], id: +m[2] });
        };
        // Not a button: the inside of a button is one block, which breaks lines in the wrong places.
        return (
          <span
            key={i}
            className="ref"
            role="link"
            tabIndex={0}
            onClick={open}
            onKeyDown={ev => ev.key === 'Enter' && open(ev)}
          >
            {m[3]}
          </span>
        );
      })}
    </>
  );
}
export function show(s: Sel) {
  E.select(s);
  if (s.kind === 'polity') {
    if (!['live', 'realms', 'unrest', 'people', 'knowledge', 'trade'].includes(E.mode)) E.setMode('realms');
    const p = E.pols.get(s.id);
    if (p && !p.died) E.go(p.cap);
  } else if (s.kind === 'culture') {
    E.setMode('cultures');
    const c = E.culs.get(s.id);
    if (c) E.go(c.home);
  } else if (s.kind === 'religion') {
    E.setMode('faiths');
    const c = E.rels.get(s.id);
    if (c) E.go(c.holy);
  } else if (s.kind === 'city') {
    const c = E.cities.get(s.id);
    if (c) E.go(c.cell, CLOSE.town);
  } else if (s.kind === 'beast') {
    const q = E.f?.lairs?.find(x => x.id === s.id);
    if (q) E.go(q.cell, CLOSE.thing);
  }
}
export function useDetail<T>(s: Sel): T | null {
  const e = useEngine();
  const [d, setD] = useState<{ k: string; v: T | null }>({ k: '', v: null });
  const k = `${s.kind}${s.id}${e.then === null ? '' : `@${e.then}`}`;
  const beat = e.speed > 20 ? Math.floor((e.f?.year ?? 0) / 10) : e.f?.year;
  useEffect(() => {
    let on = true;
    E.ask<T>(s.kind, s.id).then(v => {
      if (on) setD({ k, v });
    });
    return () => {
      on = false;
    };
  }, [k, beat, e.ver >> 20]);
  return d.k === k ? d.v : null;
}
export const Bar = ({ n, v, c = 'var(--teal)' }: { n: string; v: number; c?: string }) => (
  <div className="bar">
    <span>{n}</span>
    <i>
      <b style={{ width: `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`, background: c }} />
    </i>
  </div>
);
export const Go = ({ k, id, children }: { k: Sel['kind']; id: number; children: ReactNode }) => (
  <button className="ref" onClick={() => show({ kind: k, id })}>
    {children}
  </button>
);
const List = ({ k, a }: { k: Sel['kind']; a: { id: number; name: string }[] }) => (
  <>
    {a.map((x, i) => (
      <Fragment key={x.id}>
        {i ? ', ' : ''}
        <Go k={k} id={x.id}>
          {x.name}
        </Go>
      </Fragment>
    ))}
  </>
);
export const Shares = ({
  k,
  a,
}: {
  k: 'culture' | 'religion';
  a: { id: number; name: string; share: number }[];
}) => (
  <div className="shares">
    <div className="strip">
      {a.map(x => {
        const c = (k === 'culture' ? E.culs : E.rels).get(x.id)?.color ?? 0x999999;
        return <i key={x.id} style={{ width: `${x.share * 100}%`, background: css(c) }} />;
      })}
    </div>
    {a
      .filter(x => x.share > 0.02)
      .slice(0, 5)
      .map(x => (
        <div key={x.id} className="row">
          <Go k={k} id={x.id}>
            {x.name}
          </Go>
          <span>{Math.round(x.share * 100)}%</span>
        </div>
      ))}
  </div>
);

export function Inspector() {
  const e = useEngine();
  const top = useRef<HTMLDivElement>(null);
  const at = e.sel ? `${e.sel.kind}${e.sel.id}` : '';
  useEffect(() => {
    top.current?.parentElement?.scrollTo(0, 0);
  }, [at]);
  useFolding(top, at);
  const known = useAnswer<boolean>(`known ${e.sel?.kind ?? ''}`, e.sel?.id ?? 0, 100);
  if (!e.sel) return null;
  const s = e.sel;
  const Own = PAGES[s.kind];
  const notYet = e.then !== null && known === false;
  return (
    <div className="insp" ref={top} key={at}>
      <div className="inspnav">
        {e.trail.length > 0 && <button onClick={() => E.back()}>Back</button>}
        {['polity', 'culture', 'religion'].includes(s.kind) && !dead(s) && (
          <button
            aria-pressed={same(e.follow, s)}
            title="Hear all its news, and stop when it ends"
            onClick={() => E.setFollow(same(e.follow, s) ? null : s)}
          >
            {same(e.follow, s) ? SAY.following : SAY.follow}
          </button>
        )}
        {s.kind !== 'stars' && !((s.kind === 'life' || s.kind === 'drama') && !s.id) && (
          <button
            aria-pressed={E.starred(s)}
            title="Keep this page among your favourites"
            onClick={() => E.star(s, top.current?.querySelector('h2')?.textContent ?? E.nameOf(s))}
          >
            {E.starred(s) ? 'Favourite' : 'Add to favourites'}
          </button>
        )}
        <Taller />
        <button onClick={() => E.select(null)}>{SAY.close}</button>
      </div>
      <Topics page={top} />
      {e.view !== null && (
        <p className="hint">
          {e.then === null
            ? `The map is looking back. This page is written in year ${e.f?.year}, and knows how things turned out.`
            : `This page is from year ${e.then}, the last century that was written down whole. Only its curve goes on to today.`}{' '}
          <button onClick={() => E.read(!e.reading)}>
            {e.then === null ? 'Read it as it was then' : `Read it as it is in year ${e.f?.year}`}
          </button>
        </p>
      )}
      {notYet ? (
        <p>There was nothing of the kind in year {e.then}.</p>
      ) : Own ? (
        <Own s={s} />
      ) : s.kind === 'polity' ? (
        <Realm s={s} />
      ) : s.kind === 'culture' ? (
        <Culture s={s} />
      ) : s.kind === 'religion' ? (
        <Faith s={s} />
      ) : s.kind === 'city' ? (
        <City s={s} />
      ) : (
        <Place s={s} />
      )}
    </div>
  );
}
const same = (a: Sel | null, b: Sel) => a?.kind === b.kind && a.id === b.id;
const dead = (s: Sel) =>
  !!(s.kind === 'polity'
    ? E.pols.get(s.id)?.died
    : s.kind === 'culture'
      ? E.culs.get(s.id)?.died
      : E.rels.get(s.id)?.died);
export const Head = ({
  c,
  t,
  sub,
  arms,
  cul,
  own,
}: {
  c?: number;
  t: string;
  sub: ReactNode;
  arms?: number;
  /** The people whose letters write the name, and the bare name. */ cul?: number;
  own?: string;
}) => {
  const script = cul !== undefined && own ? E.culs.get(cul)?.scr : undefined;
  // Letters that run downward stand beside the name, so that they push nothing down the page.
  const column = !!script && howWritten(script).down;
  return (
    <header className={`${arms ? 'armed' : ''} ${column ? 'columned' : ''}`}>
      {arms && <Arms id={arms} />}
      <h2>
        {!arms && c !== undefined && <i className="sw" style={{ background: css(c) }} />}
        {t}
      </h2>
      {script && (
        <Written s={script} text={own!} size={24} wide={16} tall={3} maxHigh={column ? 96 : undefined} />
      )}
      <p>{sub}</p>
    </header>
  );
};
const rank = (id: number) => {
  const a = (E.f?.pols ?? []).filter(p => !p.died).sort((x, y) => y.mil - x.mil);
  const k = a.findIndex(p => p.id === id) + 1;
  return k
    ? k === 1
      ? 'Strongest of all'
      : `${k}${['th', 'st', 'nd', 'rd'][k % 100 > 10 && k % 100 < 14 ? 0 : k % 10] ?? 'th'} of ${a.length}`
    : 'None';
};
const purse = (g: number, i: number) => {
  const y = g / (i + 0.01);
  return y < 0 ? 'In debt' : y < 4 ? 'Bare' : y < 14 ? 'Modest' : y < 30 ? 'Full' : 'Overflowing';
};
/** How much of the world a realm held in every recorded year. */
function Life({ id }: { id: number }) {
  const e = useEngine();
  const n = e.ar.years.length;
  const pts = useMemo(() => {
    const o: [number, number][] = [];
    for (let k = 0; k < n; k++) {
      const a = E.ar.pols[k];
      for (let i = 0; i < a.length; i += 3) {
        if (a[i] === id) {
          o.push([E.ar.years[k], a[i + 1]]);
          break;
        }
      }
    }
    return o;
  }, [id, n]);
  if (pts.length < 4) return null;
  const y0 = pts[0][0];
  const y1 = pts[pts.length - 1][0];
  const mx = Math.max(...pts.map(p => p[1]));
  const W = 340;
  const H = 74;
  const X = (y: number) => ((y - y0) / (y1 - y0)) * W;
  const Y = (v: number) => H - (v / mx) * (H - 6);
  const now = Math.min(y1, Math.max(y0, e.year));
  const v = E.pols.get(id);
  const at = (ev: React.PointerEvent<SVGSVGElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    E.scrub(Math.round(y0 + ((ev.clientX - r.left) / r.width) * (y1 - y0)));
  };
  return (
    <section>
      <h3>Rise and fall</h3>
      <svg
        className="life"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Provinces held from year ${y0} to ${y1}, at most ${mx}`}
        onPointerDown={ev => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          at(ev);
        }}
        onPointerMove={ev => {
          if (ev.buttons) at(ev);
        }}
      >
        <path
          d={`M0 ${H}L${pts.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L')}L${W} ${H}Z`}
          fill={css(v?.color ?? 0x888888)}
        />
        <rect x={X(now) - 0.75} width={1.5} height={H} fill="#16313b" />
      </svg>
      <div className="row">
        <span>Year {y0}</span>
        <span>At most {mx} provinces</span>
        <span>{v?.died ? `${y1}` : 'Today'}</span>
      </div>
      <button
        disabled={!!e.playing}
        onClick={() => {
          E.setMode('realms');
          if (v) E.go(v.cap);
          E.replay(Math.max(8, (y1 - y0) / 14), undefined, y0, y1);
        }}
      >
        {e.playing ? 'Playing its story' : 'Watch its story'}
      </button>
    </section>
  );
}
const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
function Stars({ id }: { id: number }) {
  const e = useEngine();
  const [d, setD] = useState<StarsD | null>(null);
  const [wait, setWait] = useState(false);
  if (e.save?.mode !== 'sandbox' || e.view !== null || dead({ kind: 'polity', id })) return null;
  const n = d?.cells.length ?? 0;
  const h = d?.heirs[0];
  const lo = d?.cells[0] ?? 0;
  const hi = d?.cells[n - 1] ?? 0;
  return (
    <section>
      <h3>Read its stars</h3>
      {d && (
        <>
          <div
            className="omens"
            ref={x => {
              if (x && innerWidth < 860) x.scrollIntoView({ block: 'start' });
            }}
            aria-hidden="true"
          >
            {Array.from({ length: d.runs }, (_, i) => (
              <i key={i} className={i < n ? 'on' : ''} />
            ))}
          </div>
          <p>
            {n === d.runs
              ? `In all ${NUM[n]} futures it still stands`
              : n
                ? `In ${NUM[n]} of ${NUM[d.runs]} futures it still stands`
                : `In none of the ${NUM[d.runs]} futures does it still stand`}{' '}
            in year {d.year + 50}
            {n > 1
              ? `, with ${lo === hi ? lo : `${lo} to ${hi}`} provinces`
              : n
                ? `, with ${lo} provinces`
                : ''}
            .
            {h && n < d.runs && (
              <>
                {' '}
                {n ? 'Where it falls, its' : 'Its'} capital {d.heirs.length > 1 ? 'most often ' : ''}
                {h.id ? (
                  <>
                    goes to {the(h.name).slice(0, -h.name.length)}
                    <Go k="polity" id={h.id}>
                      {h.name}
                    </Go>
                  </>
                ) : (
                  'goes to a realm not yet born, or to no one'
                )}
                .
              </>
            )}
          </p>
        </>
      )}
      <button
        disabled={wait}
        onClick={() => {
          setWait(true);
          void E.stars(id).then(x => {
            setD(x);
            setWait(false);
          });
        }}
      >
        {wait ? 'Looking at eight futures' : d ? 'Look again' : 'See eight possible futures'}
      </button>
    </section>
  );
}
function Realm({ s }: { s: Sel }) {
  const d = useDetail<PolityD>(s);
  const v = d?.v ?? E.pols.get(s.id);
  if (!v) return <p>{SAY.loading}</p>;
  const c = E.culs.get(v.cul);
  const r = E.rels.get(v.rel);
  const o = v.over ? E.pols.get(v.over) : null;
  const par = v.parent ? E.pols.get(v.parent) : null;
  const mood = (x: number) =>
    x > 0.35 ? 'friends' : x > 0.08 ? 'warm' : x > -0.12 ? 'wary' : x > -0.4 ? 'cold' : 'hatred';
  return (
    <>
      <Head
        c={v.color}
        arms={v.id}
        cul={v.cul}
        own={v.stem}
        t={v.name}
        sub={
          <>
            {v.form || RULE_NAMES[v.gov]}. {lifeSpan(v.born, v.died)}.{v.died ? ` ${v.end}.` : ''}
          </>
        }
      />
      {!!v.died && <LastDay id={v.id} died={v.died} />}
      {o && (
        <p className="callout">
          {v.bond === 'union' ? (
            <>
              Shares a ruler with{' '}
              <Go k="polity" id={o.id}>
                {o.name}
              </Go>
            </>
          ) : (
            <>
              Vassal of{' '}
              <Go k="polity" id={o.id}>
                {o.name}
              </Go>
            </>
          )}
        </p>
      )}
      {!v.died && v.golden > 0 && <p className="callout gold">In a golden age since year {v.golden}</p>}
      {!v.died && (
        <dl className="facts">
          <div>
            <dt>People</dt>
            <dd>{millions(v.pop)}</dd>
          </div>
          <div>
            <dt>Provinces</dt>
            <dd>{v.cells}</dd>
          </div>
          <div>
            <dt>Army</dt>
            <dd>{E.then === null ? rank(v.id) : 'Not counted'}</dd>
          </div>
          <div>
            <dt>Treasury</dt>
            <dd>{d ? purse(v.gold, d.income) : ''}</dd>
          </div>
          {d && d.sky > 0 && (
            <div>
              <dt>{NAME.orbit}</dt>
              <dd>{d.sky}</dd>
            </div>
          )}
        </dl>
      )}
      <Life id={s.id} />
      <Stars key={s.id} id={s.id} />
      {d?.seat && !v.died && <View v={d.seat.view} at={d.seat} />}
      {d && !v.died && (
        <>
          <section>
            <h3>
              {cap(d.ruler.title)}{' '}
              <button
                className="reigned"
                onClick={() => show({ kind: 'ruler', id: rulerId(v.id, d.reigns.length) })}
              >
                {d.ruler.name}
              </button>
            </h3>
            <div className="sitter">
              <Portrait
                s={{
                  name: d.ruler.name,
                  house: d.ruler.dyn,
                  people: v.cul,
                  fem: d.ruler.fem,
                  age: d.ruler.age,
                  gov: v.gov,
                  era: d.era,
                  color: v.color,
                  mad: d.ruler.mad,
                  blessed: d.ruler.blessed,
                  traits: d.ruler.traits,
                }}
              />
              <p>
                {d.ruler.dyn}. Age {d.ruler.age}, ruling since {d.ruler.from}.{' '}
                {nature(d.ruler.name, d.ruler.traits)}.{d.ruler.mad ? ' Mad.' : ''}
                {d.ruler.blessed ? ' Touched by heaven.' : ''}
                {d.ruler.deeds.length ? ` Has ${d.ruler.deeds.join(' and ')}.` : ''}
              </p>
            </div>
            <div className="bars">
              {d.ruler.traits.map(([n, x]) => (
                <Bar key={n} n={n} v={x} />
              ))}
            </div>
          </section>
          <Cities own={v.id} />
          <section>
            <h3>State of the realm</h3>
            <div className="bars">
              <Bar n="Respect for the crown" v={v.legit} />
              <Bar n="Solidarity" v={d.asab} />
              <Bar n="Unrest" v={v.unrest * 1.6} c="var(--madder)" />
              <Bar n="Corruption" v={d.rot} c="var(--madder)" />
              <Bar n="War weariness" v={d.exhaust} c="var(--madder)" />
            </div>
            {d.wars.length > 0 && <p className="callout">At war: {d.wars.join(', ')}</p>}
            {d.vassals.length > 0 && (
              <p>
                Overlord of <List k="polity" a={d.vassals} />
              </p>
            )}
          </section>
          <section>
            <h3>Peoples</h3>
            <Shares k="culture" a={d.ncul} />
          </section>
          <section>
            <h3>Faiths</h3>
            <Shares k="religion" a={d.nrel} />
          </section>
          <section>
            <h3>Neighbours</h3>
            {d.rels.length ? (
              d.rels.map(x => (
                <div className="row" key={x.id}>
                  <Go k="polity" id={x.id}>
                    {x.name}
                  </Go>
                  <span className={x.op < -0.12 ? 'bad' : x.op > 0.08 ? 'good' : ''}>
                    {x.ally ? 'allies' : mood(x.op)}
                    {x.tie ? ', kin' : ''}
                  </span>
                </div>
              ))
            ) : (
              <p>No one it cares about.</p>
            )}
          </section>
          <section>
            <h3>Know-how and goods</h3>
            <p>Newest skills: {d.techs.join(', ') || 'none'}.</p>
            {d.goods.length > 0 && <p>Holds {d.goods.join(', ').toLowerCase()}.</p>}
            {d.lacks.length > 0 && <p>Short of {d.lacks.join(', ')}.</p>}
          </section>
        </>
      )}
      <section>
        <p>
          {d?.how}.
          {par && !d?.how.includes(par.name) ? (
            <>
              {' '}
              Came out of{' '}
              <Go k="polity" id={par.id}>
                {par.name}
              </Go>
              .
            </>
          ) : null}{' '}
          Its rulers come from the{' '}
          {c ? (
            <Go k="culture" id={c.id}>
              {c.name}
            </Go>
          ) : (
            'forgotten people'
          )}
          . Faith of the court:{' '}
          {r ? (
            <Go k="religion" id={r.id}>
              {r.name}
            </Go>
          ) : (
            'an old one'
          )}
          . Largest at {v.peak} provinces.
        </p>
      </section>
      {d && d.reigns.length > 0 && (
        <details>
          <summary>{d.reigns.length} past rulers</summary>
          <ol className="kings">
            {[...d.reigns].reverse().map((q, i, a) => (
              <Fragment key={i}>
                {(i === 0 || a[i - 1].dyn !== q.dyn) && <li className="dyn">{d.dyns[q.dyn]}</li>}
                <li>
                  <time>
                    {q.from} to {q.to}
                  </time>
                  <span>
                    <button
                      className="reigned"
                      onClick={() => show({ kind: 'ruler', id: rulerId(v.id, a.length - 1 - i) })}
                    >
                      {q.name} {q.ep}
                    </button>
                    <small>{q.how}</small>
                  </span>
                </li>
              </Fragment>
            ))}
          </ol>
        </details>
      )}
      <More s={s} />
      <PastOf tag={`p${s.id}`} />
    </>
  );
}
/** The great cities of a realm, the seat of power first. */
function Cities({ own }: { own: number }) {
  const l = E.f?.live.own;
  const all = (E.f?.cities ?? []).filter(c => !c.dead && l?.[c.cell] === own);
  if (!all.length) return null;
  const great = all.sort((a, b) => +b.cap - +a.cap || b.pop - a.pop).slice(0, 8);
  return (
    <section>
      <h3>Cities</h3>
      {great.map(c => (
        <div className="row" key={c.id}>
          <Go k="city" id={c.id}>
            {c.name}
          </Go>
          <span>
            {c.cap ? 'Seat of power, ' : ''}
            {millions(c.pop)}
          </span>
        </div>
      ))}
      {all.length > great.length && (
        <p>
          And {all.length - great.length} lesser {all.length - great.length === 1 ? 'town' : 'towns'}.
        </p>
      )}
    </section>
  );
}
const STILL: Record<string, string> = {
  alone: 'Almost no one from outside ever reaches them.',
  creed: 'Their faith holds that everything needful is already known.',
  comfort: 'Their stores are full and their streets are quiet, so nobody sees the need.',
  metal: 'There is no copper or iron in their land, and no one sells them any.',
};
function Culture({ s }: { s: Sel }) {
  const d = useDetail<CultureD>(s);
  const v = d?.v ?? E.culs.get(s.id);
  if (!v) return <p>{SAY.loading}</p>;
  const pr = v.parents.map(p => E.culs.get(p)).filter(x => !!x);
  return (
    <>
      <Head
        c={v.color}
        cul={v.id}
        own={v.name}
        t={`The ${v.name}`}
        sub={
          <>
            {v.died ? `Year ${v.born} to ${v.died}` : `${millions(v.pop)} people`}. {v.how}.
          </>
        }
      />
      {v.still > 0 && !v.died && (
        <div className="callout gold rest">
          <p>
            <b>Standing still since {v.still}.</b> {STILL[v.why]} They invent nothing, and hardly listen to
            their neighbours.
          </p>
          {!E.f?.game && (
            <button
              onClick={() => {
                E.arm('inspire');
                E.go(v.home, CLOSE.land);
              }}
            >
              Inspire a genius here
            </button>
          )}
        </div>
      )}
      {pr.length > 0 && (
        <p>
          Descended from <List k="culture" a={pr} />.
        </p>
      )}
      {v.made > 0 && (
        <p>
          First in the world with {v.made === 1 ? 'one idea' : `${v.made} ideas`}.
          {v.lead > 0 &&
            ` Every new one since ${v.lead} has been theirs, and each success makes them a little more sure of themselves and a little less curious.`}
        </p>
      )}
      {d && (
        <>
          <section>
            <h3>{d.traits.length ? 'Character' : 'Customs'}</h3>
            <div className="bars">
              {d.traits.map(([n, x]) => (
                <Bar key={n} n={n} v={x} />
              ))}
            </div>
            <p>
              {d.descent}. Common names: {[...new Set(d.names)].join(', ')}.
            </p>
          </section>
          {d.lore.sayings.length > 0 && (
            <section className="lore">
              <h3>What they say</h3>
              <dl>
                {d.lore.sayings.map(q => (
                  <div key={q.s}>
                    <dt>
                      “<Rich s={q.s} />”
                    </dt>
                    <dd>
                      <Rich s={q.m} />.
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {d.lore.song && (
            <section className="lore">
              <h3>What they sing</h3>
              <p>
                About <Rich s={d.lore.song.about} />.
              </p>
              <ol>
                {d.lore.song.lines.map(([a, b]) => (
                  <li key={a}>
                    <b lang="art-x-elsewhen">{a}</b>
                    <span>{b}</span>
                  </li>
                ))}
              </ol>
              <p className="soft">{d.lore.song.order}.</p>
            </section>
          )}
          {d.words.length > 0 && (
            <>
              <section>
                <h3>Language</h3>
                <table className="words">
                  <thead>
                    <tr>
                      <th>English</th>
                      <th>{v.name}</th>
                      {d.kin.map(k => (
                        <th key={k.id}>
                          <Go k="culture" id={k.id}>
                            {k.name}
                          </Go>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {d.words.map(([a, b], i) => (
                      <tr key={a}>
                        <td>{a}</td>
                        <td>{b}</td>
                        {d.kin.map(k => (
                          <td key={k.id}>{k.words[i]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {d.kin.length > 0 && (
                  <p>Related tongues change by regular sound shifts, so the same root shows through.</p>
                )}
              </section>
              <section className="script">
                <h3>Writing</h3>
                <Hand v={v} d={d} />
              </section>
            </>
          )}
          {d.realms.length > 0 && (
            <section>
              <h3>Realms they rule</h3>
              <p>
                <List k="polity" a={d.realms} />
              </p>
            </section>
          )}
          {d.kids.length > 0 && (
            <section>
              <h3>Peoples descended from them</h3>
              <p>
                <List k="culture" a={d.kids} />
              </p>
            </section>
          )}
        </>
      )}
      <More s={s} />
      <PastOf tag={`c${s.id}`} />
    </>
  );
}
function Faith({ s }: { s: Sel }) {
  const d = useDetail<ReligionD>(s);
  const v = d?.v ?? E.rels.get(s.id);
  if (!v) return <p>{SAY.loading}</p>;
  const pr = v.parents.map(p => E.rels.get(p)).filter(x => !!x);
  return (
    <>
      <Head
        c={v.color}
        t={v.name}
        sub={
          <>
            {v.died ? `Year ${v.born} to ${v.died}` : `${millions(v.pop)} faithful`}. {v.how}.
          </>
        }
      />
      {d && (
        <>
          <section>
            <p>
              {d.about
                ? `${d.about}.`
                : v.folk
                  ? `Customs of the hearth, honouring ${v.god}.`
                  : `${cap(d.kind)}, centred on ${v.god}.${d.city ? ` Its holy city is ${d.city}.` : ''}`}
            </p>
            <div className="bars">
              {d.bars.map(([n, x]) => (
                <Bar key={n} n={n} v={x} />
              ))}
            </div>
          </section>
          {d.about && (
            <ul>
              {d.tenets.map(t => (
                <li key={t}>{t}.</li>
              ))}
            </ul>
          )}
          <Teachings id={v.id} />
          <Myth id={v.id} />
          {d.creed && (
            <>
              {d.creed.days.length > 0 && (
                <section className="lore">
                  <h3>Days they keep</h3>
                  <dl>
                    {d.creed.days.map(q => (
                      <div key={q.n}>
                        <dt>{q.n}</dt>
                        <dd>
                          <Rich s={q.s} />.
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              {(d.creed.split || d.creed.kin.length > 0) && (
                <section>
                  <h3>On other faiths</h3>
                  {d.creed.split && (
                    <p>
                      <Rich s={d.creed.split} />.
                    </p>
                  )}
                  {d.creed.kin.map(k => (
                    <p key={k}>
                      <Rich s={k} />.
                    </p>
                  ))}
                </section>
              )}
            </>
          )}
          {pr.length > 0 && (
            <p>
              Grew out of <List k="religion" a={pr} />.
            </p>
          )}
          {d.kids.length > 0 && (
            <section>
              <h3>Faiths that grew from it</h3>
              <p>
                <List k="religion" a={d.kids} />
              </p>
            </section>
          )}
          {d.realms.length > 0 && (
            <section>
              <h3>Realms that keep it</h3>
              <p>
                <List k="polity" a={d.realms} />
              </p>
            </section>
          )}
        </>
      )}
      <More s={s} />
      <PastOf tag={`r${s.id}`} />
    </>
  );
}
const WORK = {
  temple: 'A temple that spreads',
  learning: 'Draws thinkers and new ideas',
  garden: 'Calms the land around it',
  harbour: 'Brings ships and trade',
  glory: 'Makes its rulers look eternal',
};
/** The city as a traveller would see it today. */
function View({ v, at }: { v: CityView; at?: { id: number; name: string } }) {
  const c = useRef<HTMLCanvasElement>(null);
  const k = JSON.stringify(v);
  useEffect(() => {
    if (c.current) drawCity(c.current, v, Math.min(3, Math.max(2, devicePixelRatio || 1)));
  }, [k]);
  const t = cityWords(v);
  return (
    <figure className="view">
      <canvas ref={c} role="img" aria-label={t} />
      <figcaption>
        {at ? (
          <>
            <Go k="city" id={at.id}>
              {at.name}
            </Go>
            , the capital. {t}.
          </>
        ) : (
          <>{t}.</>
        )}
      </figcaption>
    </figure>
  );
}
/** The position of a province in degrees, as a sentence. */
export const whereabouts = (cell: number | undefined) =>
  E.m && cell !== undefined ? `It lies at ${position(E.m, E.m.sx[cell], E.m.sy[cell])}.` : '';
function City({ s }: { s: Sel }) {
  const d = useDetail<CityD>(s);
  const v = d?.v ?? E.cities.get(s.id);
  if (!v) return <p>{SAY.loading}</p>;
  return (
    <>
      <Head
        t={v.name}
        cul={d?.cul}
        own={v.name}
        sub={
          <>
            {v.gloss ? `“${v.gloss}”. ` : ''}
            {v.dead
              ? `Founded ${when(v.founded)}, ${v.sunk ? `under the sea since year ${v.dead}` : `abandoned ${when(v.dead)}`}`
              : `Founded in year ${v.founded}`}
            . {whereabouts(E.cities.get(s.id)?.cell)}
          </>
        }
      />
      {v.high ? <Heights id={s.id} /> : d && <View v={d.view} />}
      {d && d.plan.rings.length > 0 && (
        <div className="rowbtn">
          <button
            onClick={() => {
              E.plan = s.id;
              E.bump();
            }}
          >
            See it from above
          </button>
        </div>
      )}
      {!v.dead && (
        <dl className="facts">
          <div>
            <dt>People</dt>
            <dd>{millions(v.pop)}</dd>
          </div>
          <div>
            <dt>Ruled by</dt>
            <dd>
              {d?.owner ? (
                <Go k="polity" id={d.owner}>
                  {d.ownerName}
                </Go>
              ) : (
                'No one'
              )}
            </dd>
          </div>
        </dl>
      )}
      {d?.over && (
        <p>
          Built on the ruins of{' '}
          <Go k="city" id={d.over.id}>
            {d.over.name}
          </Go>
          , which was abandoned in year {d.over.dead}.
        </p>
      )}
      {!v.dead && d && d.soil > 0.6 && (
        <p className="callout">
          {d.soil >= 2
            ? 'The land around it has failed. Without rain, rest or luck, this town will empty.'
            : 'The soil around it is tired. A few more crowded generations and it will fail.'}
        </p>
      )}
      {v.dead > 0 && d && <Buried d={d} />}
      {!v.high && <Dig key={s.id} id={s.id} />}
      {v.dead > 0 && <TownStory id={s.id} dead />}
      {!v.dead && v.past.length > 0 && (
        <section>
          <h3>Earlier names</h3>
          {v.past.map(p => (
            <div className="row" key={p.y}>
              <span>{p.name}</span>
              <span>until {p.y}</span>
            </div>
          ))}
        </section>
      )}
      {d && d.wonders.length > 0 && (
        <section>
          <h3>Wonders</h3>
          {d.wonders.map(q => (
            <p key={q.name} className={q.gone ? 'lost' : ''}>
              <b>{q.name}</b>
              <br />
              {WORK[q.kind]}
              {q.relName ? (
                <>
                  {' '}
                  <Go k="religion" id={q.rel}>
                    {q.relName}
                  </Go>
                </>
              ) : (
                ''
              )}
              . Raised in year {q.y}
              {q.gone ? `, ${q.fate} in ${q.gone}` : ''}.
            </p>
          ))}
        </section>
      )}
      {d && d.known.length > 0 && (
        <section>
          <h3>Remembered here</h3>
          {[...d.known].reverse().map(q => (
            <div className="row" key={q.name + q.y}>
              <span>
                {q.name}, {q.what}
              </span>
              <span>{q.y}</span>
            </div>
          ))}
        </section>
      )}
      {d && d.partners.length > 0 && (
        <section>
          <h3>Trades with</h3>
          <p>{d.partners.join(', ')}</p>
        </section>
      )}
      <More s={s} />
      {!v.dead && <TownStory id={s.id} />}
      <PastOf tag={`t${s.id}`} />
    </>
  );
}
function Buried({ d }: { d: CityD }) {
  return (
    <section>
      <h3>{PAGE.whatIsLeft}</h3>
      <p>
        {d.builders ? (
          <>
            Lived in by the{' '}
            <Go k="culture" id={d.builders.id}>
              {d.builders.name}
            </Go>{' '}
            at the end.
          </>
        ) : null}{' '}
        {d.above ? (
          <>
            <Go k="city" id={d.above.id}>
              {d.above.name}
            </Go>{' '}
            stands on top of it now.
          </>
        ) : d.v.sunk ? (
          'The sea stands over it.'
        ) : (
          'Nothing has been built on it since.'
        )}
      </p>
      {!d.v.sunk && (
        <p>
          {d.buried.length ? (
            <>
              It knew things the people here do not: {d.buried.join(', ')}.{' '}
              {d.readable
                ? 'Its writing can still be read, so all of it could come back.'
                : 'Nobody here can read its writing, so only what can be copied by eye could come back.'}
            </>
          ) : (
            'The people here already know everything it knew.'
          )}
        </p>
      )}
      {!E.f?.game && !payer(E.f) && !d.v.sunk && (
        <button
          onClick={() => {
            E.arm('unearth');
            E.go(d.v.cell, CLOSE.town);
          }}
        >
          Open the ruin
        </button>
      )}
    </section>
  );
}
/** What is wrong with the ground of a place, as rows of its facts. Nothing where it is well. */
const SoilRows = ({ d }: { d: CellD }) => (
  <>
    {d.foul > 0.05 && (
      <div>
        <dt>Poison</dt>
        <dd>
          {d.foul > 0.6
            ? 'In the ground, the water and the milk'
            : d.foul > 0.25
              ? 'Still bad. What grows here is good for nobody'
              : 'A little left. People have got used to it'}
        </dd>
      </div>
    )}
    {d.worn > 0.25 && (
      <div>
        <dt>Soil</dt>
        <dd>
          {d.worn >= 2
            ? 'Gone. It needs rest'
            : d.worn > 0.75
              ? 'Nearly spent'
              : d.worn > 0.5
                ? 'Tired'
                : 'A little tired'}
        </dd>
      </div>
    )}
  </>
);
/** The same with nothing beside it. */
export const SoilFacts = ({ d }: { d: CellD }) =>
  d.foul > 0.05 || d.worn > 0.25 ? (
    <dl className="facts">
      <SoilRows d={d} />
    </dl>
  ) : null;
/** Paving that nobody has looked after for a while. */
export const OldRoad = ({ road }: { road: NonNullable<CellD['road']> }) => (
  <section>
    <h3>An old road</h3>
    <p>
      Paved in year {road.born}, from{' '}
      <Go k="city" id={road.a.id}>
        {road.a.name}
      </Go>{' '}
      to{' '}
      <Go k="city" id={road.b.id}>
        {road.b.name}
      </Go>
      . No one has kept it up for {road.idle} years. If the two towns trade again they will find it under the
      grass.
    </p>
  </section>
);
/** A place as the open map tells it, or all there is to know about it. */
function Place({ s }: { s: Sel }) {
  const e = useEngine();
  const [whole, setWhole] = useState(-1);
  if (tells(e.mode) && whole !== s.id && (e.m?.land[s.id] || AT_SEA.includes(e.mode))) {
    return <Here s={s} whole={() => setWhole(s.id)} />;
  }
  return <Land s={s} />;
}
function Land({ s }: { s: Sel }) {
  const d = useDetail<CellD>(s);
  if (!d) return <p>Open water.</p>;
  return (
    <>
      <Head
        t={d.cityName || `Near ${d.near.replace(/^the /, 'the ')}`}
        sub={
          <>
            {d.biome}
            {d.river ? ', on a river' : ''}
            {d.res ? `, with ${d.res.toLowerCase()}` : ''}.{' '}
            {d.own ? (
              <>
                Ruled by {/^the /.test(d.ownName) ? 'the ' : ''}
                <Go k="polity" id={d.own}>
                  {d.ownName.replace(/^the /, '')}
                </Go>
                .
              </>
            ) : (
              'No one rules here.'
            )}{' '}
            {whereabouts(s.id)}
          </>
        }
      />
      {d.plague && <p className="callout">Plague is here</p>}
      <dl className="facts">
        <div>
          <dt>People</dt>
          <dd>{millions(d.pop)}</dd>
        </div>
        <div>
          <dt>Land can feed</dt>
          <dd>{millions(d.cap)}</dd>
        </div>
        <SoilRows d={d} />
        <div>
          <dt>Skills known</dt>
          <dd>
            {d.techs} of {d.of}
          </dd>
        </div>
      </dl>
      <section>
        <h3>Peoples</h3>
        <Shares k="culture" a={d.cul} />
      </section>
      <section>
        <h3>Faiths</h3>
        <Shares k="religion" a={d.rel} />
      </section>
      <section>
        <h3>Mood</h3>
        <div className="bars">
          <Bar n="Unrest" v={d.unrest * 1.4} c="var(--madder)" />
          <Bar n="Solidarity" v={d.cohesion} />
          <Bar n={PAGE.reachOfState} v={d.ctl} />
        </div>
        {d.why.length > 0 && <p>What troubles them: {d.why.join(', ')}.</p>}
        {d.city > 0 && (
          <p>
            <Go k="city" id={d.city}>
              More about {d.cityName}
            </Go>
          </p>
        )}
      </section>
      {d.road && <OldRoad road={d.road} />}
      {d.ruins.length > 0 && (
        <section>
          <h3>{PAGE.underGround}</h3>
          {d.ruins.map(q => (
            <div className="row" key={q.id}>
              <Go k="city" id={q.id}>
                {q.name}
              </Go>
              <span>empty since {q.dead}</span>
            </div>
          ))}
        </section>
      )}
      <More s={s} />
    </>
  );
}
