// One city from above, with its people in the streets and a year to slide. Drag to move, pinch or scroll to come closer,
// tap a quarter, a workshop, a person or a story to ask about it.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { E } from './engine';
import './css/city.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CityNow } from '../game/citylife';
import type { Tale } from '../game/citylore';
import { marks, quarters, type Quarter } from '../game/places';
import { inside, plan, type Plan, type PlanIn, type Ward } from '../game/plan';
import type { Shop } from '../game/trades';
import { USE, empty, show, type Show } from '../render/plan';
import type { Met } from '../render/city/crowd';
import { Stage, type Tap } from './city/stage';
import { useAnswer } from './extra';
import { on, setSwitch, useSettings } from './settings';

const folk = (k: number) =>
  k >= 1000
    ? `${(k / 1000).toFixed(1)} million`
    : k >= 1
      ? `${Math.round(k)},000`
      : `${Math.max(1, Math.round(k * 10)) * 100}`;
export default function CityMap({ id, close }: { id: number; close: () => void }) {
  // While time runs the town is asked again now and then, not every year, so that nobody is moved house too often.
  const d = useAnswer<CityNow>('citynow', id, 5);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  return (
    <div className="veil" onClick={close}>
      <div
        className="menu book citymap"
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-label={PAGE.cityMap}
        onClick={x => x.stopPropagation()}
      >
        <header>
          <h2>{d?.life.name ?? PAGE.cityMap}</h2>
          <button onClick={close}>{SAY.close}</button>
        </header>
        {d && <Town d={d} />}
      </div>
    </div>
  );
}
/** What was pressed last. */
type Pick =
  | { k: 'none' }
  | { k: 'ward'; i: number }
  | { k: 'shop'; id: string }
  | { k: 'tale'; id: string }
  | { k: 'met'; who: Met };
const NOTHING: Pick = { k: 'none' };

function Town({ d }: { d: CityNow }) {
  const q = d.plan;
  const kept = useSettings();
  const p = useMemo(() => plan(q), [d]);
  const under = useMemo(() => (q.over ? plan(q.over) : null), [d]);
  const names = useMemo(() => quarters(p, d.life), [d]);
  // Null means today, whatever year that is.
  const [then, setThen] = useState<number | null>(E.planYear || null);
  const year = Math.min(then ?? q.now, q.now);
  const [run, setRun] = useState(false);
  const [pick, setPick] = useState<Pick>(NOTHING);
  const [night, setNight] = useState(false);
  const slant = on('slant');
  const s = useMemo(() => show(p, d.life, year, under, names), [p, year]);
  const flags = useMemo(() => marks(p, d.tales, year), [p, year]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const ask = useRef<(t: Tap) => void>(() => {});
  ask.current = t => setPick(whatIsAt(stage.current!, s, t));

  useEffect(() => {
    const q = new Stage(canvas.current!, t => ask.current(t));
    stage.current = q;
    return () => q.stop();
  }, []);
  useEffect(() => stage.current!.show(s, flags, !run), [s, run, kept]);
  useEffect(() => stage.current!.dusk(night), [night]);
  useEffect(() => stage.current!.tilt(slant), [slant]);
  useEffect(() => {
    stage.current!.choose(pick.k === 'tale' ? pick.id : '', pick.k === 'ward' ? pick.i : -1);
  }, [pick]);
  useGrowth(run, setRun, q, year, setThen);

  const story = (t: Tale) => {
    setPick({ k: 'tale', id: t.id });
    const m = flags.find(f => f.tale.id === t.id);
    if (m) stage.current!.goTo(m.p, 6);
  };
  const visit = (x: Shop) => {
    setPick({ k: 'shop', id: x.id });
    stage.current!.goTo(x.p, 11);
  };
  return (
    <div className="town">
      <div className="view">
        <canvas ref={canvas} className="planc" role="img" aria-label={`A plan of ${q.name}`} />
        <div className="years">
          <button onClick={() => setRun(!run)}>{run ? 'Stop' : 'Watch it grow'}</button>
          <span className="slide">
            <input
              type="range"
              aria-label="Year"
              min={q.founded}
              max={q.now}
              value={year}
              onChange={e => {
                setRun(false);
                setThen(+e.target.value >= q.now ? null : +e.target.value);
              }}
            />
            {(q.scars ?? []).map(x => (
              <i
                key={x[0]}
                title={`Year ${x[0]}, ${x[2]}`}
                style={{
                  left: `calc(15px + (100% - 30px) * ${(x[0] - q.founded) / Math.max(1, q.now - q.founded)})`,
                }}
              />
            ))}
          </span>
          <output>Year {year}</output>
          <button aria-pressed={slant} onClick={() => setSwitch('slant', !slant)}>
            At an angle
          </button>
          <button aria-pressed={night} onClick={() => setNight(!night)}>
            Night
          </button>
        </div>
      </div>
      <div className="cityside">
        <section className="found" aria-live="polite">
          <About pick={pick} s={s} names={names} d={d} year={year} />
        </section>
        {d.tales.length > 0 && (
          <section>
            <h3>What people say here</h3>
            <ul className="talelist">
              {d.tales.map(t => (
                <li key={t.id}>
                  <button
                    aria-pressed={pick.k === 'tale' && pick.id === t.id}
                    disabled={t.y > year}
                    onClick={() => story(t)}
                  >
                    {t.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {s.shops.length > 0 && (
          <section>
            <h3>Trades and houses of note</h3>
            <ul className="talelist">
              {s.shops.map(x => (
                <li key={x.id}>
                  <button aria-pressed={pick.k === 'shop' && pick.id === x.id} onClick={() => visit(x)}>
                    {x.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
/** Runs the years from the first house to today in nine seconds. */
function useGrowth(
  run: boolean,
  setRun: (b: boolean) => void,
  q: PlanIn,
  year: number,
  setYear: (y: number | null) => void,
) {
  useEffect(() => {
    if (!run) return;
    let f = 0;
    const from = year >= q.now ? q.founded : year;
    const start = performance.now();
    const go = (t: number) => {
      const y = Math.round(from + ((t - start) / 9000) * (q.now - q.founded));
      if (y >= q.now) {
        setYear(null);
        setRun(false);
        return;
      }
      setYear(y);
      f = requestAnimationFrame(go);
    };
    f = requestAnimationFrame(go);
    return () => cancelAnimationFrame(f);
  }, [run]);
}
/** The smallest thing under the finger wins: a story, a person, a workshop, a quarter. */
function whatIsAt(stage: Stage, s: Show, t: Tap): Pick {
  const m = stage.markAt(t);
  if (m) return { k: 'tale', id: m.tale.id };
  const who = stage.meet({ ...t, reach: Math.min(1.2, t.reach) });
  if (who) return { k: 'met', who };
  const near = (x: Shop) => Math.hypot(x.p[0] - t.at[0], x.p[1] - t.at[1]);
  const shop = [...s.shops].sort((a, b) => near(a) - near(b))[0];
  if (shop && near(shop) < Math.max(1.8, Math.min(3, t.reach))) return { k: 'shop', id: shop.id };
  const w = s.p.wards.find(q => q.i < s.n && inside(t.at, q.poly));
  return w ? { k: 'ward', i: w.i } : NOTHING;
}
function About({
  pick,
  s,
  names,
  d,
  year,
}: {
  pick: Pick;
  s: Show;
  names: Quarter[];
  d: CityNow;
  year: number;
}) {
  const at = (w: number) =>
    names[w]
      ? names[w].means
        ? `In ${names[w].name}, which means ${names[w].means}. `
        : `${names[w].name}. `
      : '';
  if (pick.k === 'met') {
    return (
      <p>
        <b>{pick.who.name}</b>, {pick.who.errand}.
      </p>
    );
  }
  if (pick.k === 'tale') {
    const t = d.tales.find(x => x.id === pick.id);
    if (t) {
      return (
        <>
          <h3>{t.title}</h3>
          <p className="heard">{t.said}</p>
          <p className="fact">What happened: {t.truth}</p>
        </>
      );
    }
  }
  if (pick.k === 'shop') {
    const x = s.shops.find(q => q.id === pick.id);
    if (x) {
      const tool = d.life.called[x.t.needs[x.t.needs.length - 1]] ?? '';
      return (
        <>
          <h3>{x.name}</h3>
          <p>
            {x.t.name === x.name ? '' : `${x.t.name}. `}
            {x.t.does.replace('%t', tool)}
          </p>
          <p className="fact">
            {at(x.ward)}There has been one here since about year {x.y}.
          </p>
        </>
      );
    }
  }
  const w = pick.k === 'ward' ? s.p.wards[pick.i] : null;
  if (w && w.i < s.n) return <Quarters w={w} s={s} p={s.p} names={names} d={d} year={year} />;
  return <City s={s} d={d} year={year} />;
}
/** The whole town in a few lines, when nothing is chosen. */
function City({ s, d, year }: { s: Show; d: CityNow; year: number }) {
  const { t } = s;
  const q = d.plan;
  const ring = q.rings.reduce((a, r) => (r[0] <= year ? r : a), q.rings[0]);
  const hurt = [...s.ash.values()][0];
  return (
    <>
      <p>
        {t.dead
          ? `${q.sunk ? 'Under the sea since' : 'Abandoned in'} year ${q.dead}.`
          : year >= q.now
            ? `${folk(q.pop)} people today.`
            : ring
              ? `About ${folk(ring[1])} people.`
              : ''}{' '}
        {t.dead
          ? ''
          : t.realm
            ? `${t.cap ? 'The seat' : 'A city'} of ${t.realm}.`
            : 'Ruled by nobody but itself.'}{' '}
        {t.faith && !t.dead ? `Most pray with ${t.faith.name}.` : ''}
      </p>
      <p>
        {t.war ? `It is a year of the ${t.war.name}. ` : ''}
        {t.sick ? 'There is sickness, and the streets are quiet. ' : ''}
        {t.siege ? 'Enemies hold the country around it. ' : ''}
        {hurt ? `The dark quarters were wrecked in year ${hurt[0]}, ${hurt[2]}. ` : ''}
        {q.over ? `The brown lines are ${q.over.name}, the town underneath. ` : ''}
        Tap anything to ask about it.
      </p>
    </>
  );
}
function Quarters({
  w,
  s,
  p,
  names,
  d,
  year,
}: {
  w: Ward;
  s: Show;
  p: Plan;
  names: Quarter[];
  d: CityNow;
  year: number;
}) {
  const q = p.in;
  const r = q.rings[w.ring];
  const f = s.ash.get(w.i);
  const here = s.shops.filter(x => x.ward === w.i);
  const what = w.wonder
    ? w.wonder.y > year
      ? 'An empty yard'
      : w.wonder.name
    : w.use === 'temple' && s.t.faith
      ? `A temple of ${s.t.faith.name}`
      : USE[w.use];
  return (
    <>
      <h3>{names[w.i]?.name ?? d.life.name}</h3>
      <p>
        {names[w.i]?.means ? `The name means ${names[w.i].means}. ` : ''}
        {what}.{' '}
        {w.wonder && w.wonder.y <= year
          ? `Raised in year ${w.wonder.y}${w.wonder.gone && w.wonder.gone <= year ? `, and gone since ${w.wonder.gone}` : ''}. `
          : ''}
        {here.length > 0
          ? `Here stands ${here.map(x => x.name.replace(/^The /, 'the ')).join(' and ')}.`
          : ''}
      </p>
      <p className="fact">
        {w.i === 0
          ? `The oldest part, from year ${q.founded}.`
          : `Built over by year ${r?.[0]}, when the city had ${folk(r?.[1] ?? 1)} people.`}
        {f ? ` Wrecked in year ${f[0]}, ${f[2]}.` : empty(s, w) ? ' Most of it stands empty now.' : ''}
      </p>
    </>
  );
}
