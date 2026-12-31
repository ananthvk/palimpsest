// The sky tab of the encyclopedia, and what peoples and realms say about stars and dates on their own pages.
import { PHRASE } from '../sim/words/phrases';
import { useEffect, useMemo, useRef, useState } from 'react';
import { E, useEngine } from './engine';
import { useAnswer } from './extra';
import { Go, Rich } from './Inspector';
import { CalendarWheel } from './CalendarWheel';
import { drawDome, moon, poleSpot, spotOf, type Dome, type Hit } from '../render/stars';
import { hash01 } from '../sim/rng';
import { heavensOf, onPath, phaseOf, sunAt, heightOf, raOf, type Heavens } from '../sim/sky';
import type { CourtD, FigureD, PeopleD, SkyD } from '../game/sky';
import './css/sky.css';

const NONE: FigureD[] = [];
const wrap = (x: number, by: number) => ((x % by) + by) % by;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SkyTab() {
  const list = useAnswer<PeopleD[]>('skyPeoples', 0, 20);
  const [id, setId] = useState(() => (E.sel?.kind === 'culture' ? E.sel.id : 0));
  const people = list?.find(p => p.id === id) ?? list?.[0];
  const d = useAnswer<SkyD>('sky', people?.id ?? 0);
  if (!list) return <p>Waiting for dark</p>;
  if (!people || !d) return <p>There is nobody yet to look up.</p>;
  return (
    <div className="skytab">
      <div className="skypick">
        <label>
          <span>The sky as seen by the</span>
          <select value={people.id} onChange={e => setId(+e.target.value)}>
            {list.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <p>{d.learning}</p>
      </div>
      <Chart key={d.id} d={d} />
    </div>
  );
}

/** The dome, the controls under it, and the figure that was chosen beside it. */
function Chart({ d }: { d: SkyD }) {
  const cfg = E.m!.cfg;
  const h = heavensOf(cfg);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pick, setPick] = useState(-1);
  const [season, setSeason] = useState(() => 0.02 + 0.9 * hash01(d.id, 3));
  const [night, setNight] = useState(0);
  const [turning, setTurning] = useState(false);
  const [names, setNames] = useState(true);
  const [near, setNear] = useState(false);
  const hits = useRef<Hit[]>([]);
  const eye = useRef({ season, night, x: 0, y: 0, zoom: 1 });
  const want = useRef({ season, night, turning, pick, names, near, d });
  want.current = { season, night, turning, pick, names, near, d };
  const fig = d.figures.find(f => f.id === pick);

  useEffect(() => {
    const c = canvas.current!;
    const calm = still();
    let run = 0;
    let last = performance.now();
    let drawn = '';
    const frame = (now: number) => {
      run = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const q = want.current;
      if (q.turning) setNight(n => wrap(n + dt * 0.02 + 0.5, 1) - 0.5);
      const o = eye.current;
      // The eye follows the sliders with a little weight, and never the long way round.
      const ease = calm ? 1 : 1 - Math.exp(-dt * 9);
      const go = (from: number, to: number, round: boolean) => {
        const way = round ? wrap(to - from + 0.5, 1) - 0.5 : to - from;
        return Math.abs(way) < 1e-5 ? to : from + way * ease;
      };
      o.season = go(o.season, q.season, true);
      o.night = go(o.night, q.night, true);
      const lines = q.d.figures.find(f => f.id === q.pick)?.lines;
      const at = { cfg, year: q.d.year, season: o.season, night: o.night, lat: q.d.lat };
      const spot = q.near && lines ? spotOf(at, lines) : null;
      o.x = go(o.x, spot ? spot[0] : 0, false);
      o.y = go(o.y, spot ? spot[1] : 0, false);
      o.zoom = go(o.zoom, spot ? 2.1 : 1, false);
      const size = c.clientWidth;
      if (!size) return;
      const state = [
        o.season,
        o.night,
        o.x,
        o.y,
        o.zoom,
        q.pick,
        q.names,
        size,
        q.d.year,
        q.d.figures.length,
      ].join();
      // Twinkling is worth ten pictures a second and no more.
      const beat = calm ? 0 : Math.floor(now / 100);
      if (`${state}${beat}` === drawn) return;
      drawn = `${state}${beat}`;
      const k = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(size * k)) c.width = c.height = Math.round(size * k);
      const g = c.getContext('2d')!;
      g.setTransform(k, 0, 0, k, 0, 0);
      const view: Dome = {
        ...at,
        figures: q.d.figures,
        moons: q.d.moons,
        wanderers: q.d.wanderers,
        band: q.d.band.name,
        pick: q.pick,
        names: q.names,
        x: o.x,
        y: o.y,
        zoom: o.zoom,
        now: calm ? 0 : now / 1000,
        seed: q.d.home,
      };
      hits.current = drawDome(g, size, view);
    };
    run = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(run);
  }, []);

  /** Shows a figure where it belongs: high up, at midnight, in the season it is best seen. */
  const show = (f: FigureD | null) => {
    if (!f || f.id === pick) {
      setPick(-1);
      setNear(false);
      return;
    }
    const s = spotOf({ cfg, year: d.year, season, night, lat: d.lat }, f.lines);
    if (s[2] < 0.12 || dayLight(h, season, night, d.lat) > 0.2) {
      setSeason(f.high);
      setNight(0);
    }
    setTurning(false);
    setPick(f.id);
  };
  const drag = useDrag(d.lat, eye, near, setNight, setTurning, (x, y) => {
    const best = hits.current
      .map(q => ({ q, s: Math.hypot(q.x - x, q.y - y) / q.r }))
      .filter(q => q.s < 1)
      .sort((a, b) => a.s - b.s)[0];
    show(best ? (d.figures.find(f => f.id === best.q.fig) ?? null) : null);
  });
  return (
    <>
      <div className="skymain">
        <div className="dome">
          <canvas
            ref={canvas}
            role="img"
            aria-label={`The night sky over the ${d.name}, with ${d.figures.length} figures`}
            {...drag}
          />
          <Dials
            d={d}
            h={h}
            season={season}
            night={night}
            turning={turning}
            names={names}
            setSeason={setSeason}
            setNight={setNight}
            setTurning={setTurning}
            setNames={setNames}
          />
        </div>
        <div className="skyside">
          {fig ? (
            <FigurePage f={fig} d={d} near={near} setNear={setNear} close={() => show(null)} />
          ) : (
            <p className="hint">
              Turn the sky by dragging it. Press a figure to hear what the {d.name} say about it.
            </p>
          )}
          <ul className="figlist">
            {d.figures.map(f => (
              <li key={f.id}>
                <button aria-pressed={f.id === pick} onClick={() => show(f)}>
                  <b>{f.name}</b>
                  <span>{f.gloss}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Tonight d={d} h={h} season={season} />
      {d.cal && <CalendarBlock d={d} season={season} />}
      {d.seen.length > 0 && <Seen d={d} />}
    </>
  );
}
/** How light it is at a moment, from 0 to 1, by the height of the sun. */
function dayLight(h: Heavens, season: number, night: number, lat: number): number {
  const sun = onPath(h, sunAt(season));
  return Math.min(1, Math.max(0, (heightOf(sun, lat, raOf(sun) + 0.5 + night) + 0.26) / 0.34));
}
/** Dragging turns the dome round the pole, as the night does. Near the equator there is no pole to hold, so it slides. */
function useDrag(
  lat: number,
  eye: { current: { x: number; y: number; zoom: number } },
  near: boolean,
  setNight: (f: (n: number) => number) => void,
  setTurning: (b: boolean) => void,
  press: (x: number, y: number) => void,
) {
  const from = useRef<{ x: number; y: number; moved: number } | null>(null);
  const local = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top, size: b.width };
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      const p = local(e);
      from.current = { x: p.x, y: p.y, moved: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const a = from.current;
      if (!a) return;
      const b = local(e);
      a.moved += Math.hypot(b.x - a.x, b.y - a.y);
      if (a.moved > 5) {
        const R = (b.size / 2 - 23) * eye.current.zoom;
        const [px, py] = poleSpot(lat);
        const cx = b.size / 2 + (px - eye.current.x) * R;
        const cy = b.size / 2 + (py - eye.current.y) * R;
        const round = Math.atan2(b.y - cy, b.x - cx) - Math.atan2(a.y - cy, a.x - cx);
        const turn =
          Math.abs(lat) < 14 || near
            ? (b.x - a.x) / (R * 3)
            : (wrap(round + Math.PI, Math.PI * 2) - Math.PI) / (Math.PI * 2);
        const step = Math.abs(lat) < 14 || near ? turn : lat > 0 ? -turn : turn;
        setTurning(false);
        setNight(n => wrap(n + step + 0.5, 1) - 0.5);
      }
      a.x = b.x;
      a.y = b.y;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const a = from.current;
      from.current = null;
      if (a && a.moved <= 5) {
        const p = local(e);
        press(p.x, p.y);
      }
    },
    onPointerCancel: () => {
      from.current = null;
    },
  };
}
/** Which month it is in the calendar of this people, at a share of the sun's year. */
function monthAt(d: SkyD, h: Heavens, season: number): { name: string; day: number } | null {
  const c = d.cal;
  if (!c) return null;
  const total = c.months.reduce((a, m) => a + m.days, 0) + c.outside;
  let left = wrap(c.at + (season * h.year) / total, 1) * total;
  for (const m of c.months) {
    if (left < m.days) return { name: m.name, day: Math.floor(left) + 1 };
    left -= m.days;
  }
  return { name: PHRASE.outsideMonths, day: Math.floor(left) + 1 };
}
function clock(night: number, day: number): string {
  const hours = Math.round(night * day);
  if (hours === 0) return 'Midnight';
  const n = Math.abs(hours);
  if (n >= Math.floor(day / 2)) return 'Noon';
  return `${n} ${n === 1 ? 'hour' : 'hours'} ${hours < 0 ? 'before' : 'after'} midnight`;
}
function Dials(o: {
  d: SkyD;
  h: Heavens;
  season: number;
  night: number;
  turning: boolean;
  names: boolean;
  setSeason: (n: number) => void;
  setNight: (n: number) => void;
  setTurning: (b: boolean) => void;
  setNames: (b: boolean) => void;
}) {
  const m = monthAt(o.d, o.h, o.season);
  return (
    <div className="dials">
      <label>
        <span>
          Night <em>{clock(o.night, o.h.day)}</em>
        </span>
        <input
          type="range"
          min={-0.5}
          max={0.5}
          step={0.002}
          value={o.night}
          onChange={e => {
            o.setTurning(false);
            o.setNight(+e.target.value);
          }}
        />
      </label>
      <label>
        <span>
          Year{' '}
          <em>
            Day {Math.floor(o.season * o.h.year) + 1} of {Math.floor(o.h.year)}
            {m ? `, or day ${m.day} of ${m.name}` : ''}
          </em>
        </span>
        <input
          type="range"
          min={0}
          max={0.999}
          step={0.001}
          value={o.season}
          onChange={e => o.setSeason(+e.target.value)}
        />
      </label>
      <div className="rowbtn">
        <button aria-pressed={o.turning} onClick={() => o.setTurning(!o.turning)}>
          {o.turning ? 'Stop the night' : 'Let the night pass'}
        </button>
        <button aria-pressed={o.names} onClick={() => o.setNames(!o.names)}>
          Names
        </button>
      </div>
    </div>
  );
}
const SEASONS = [
  'the turn of the year',
  'early spring',
  'spring',
  'early summer',
  'midsummer',
  'late summer',
  'autumn',
  'late autumn',
];
/** When a figure is best seen, by the seasons of the people who look at it. */
function season(f: FigureD, d: SkyD, h: Heavens): string {
  if (h.tilt < 6) return 'It stands highest at midnight once a year. There are no seasons here to say when.';
  const s = wrap(f.high + (d.lat < 0 ? 0.5 : 0) + 1 / 16, 1);
  const name =
    Math.abs(d.lat) < 12
      ? `about day ${Math.floor(f.high * h.year) + 1}`
      : ['midwinter', ...SEASONS.slice(1)][Math.floor(s * 8)];
  return `It stands highest at midnight in ${name}.`.replace('in about', 'at about');
}
function FigurePage({
  f,
  d,
  near,
  setNear,
  close,
}: {
  f: FigureD;
  d: SkyD;
  near: boolean;
  setNear: (b: boolean) => void;
  close: () => void;
}) {
  const h = heavensOf(E.m!.cfg);
  const stars = new Set(f.lines.flat()).size;
  return (
    <article className="figpage" aria-live="polite">
      <h3>{f.name}</h3>
      <p className="gloss">{f.gloss[0].toUpperCase() + f.gloss.slice(1)}</p>
      <p className="tale">{f.tale}.</p>
      {f.why && (
        <p>
          <Rich s={f.why} />.
        </p>
      )}
      <p>
        {stars} stars. {season(f, d, h)}{' '}
        {f.from
          ? `The story came from the ${f.from}, in year ${f.since}.`
          : f.since > 1 && !f.why
            ? `Told since about year ${f.since}.`
            : ''}
      </p>
      <div className="rowbtn">
        <button aria-pressed={near} onClick={() => setNear(!near)}>
          {near ? 'Step back' : 'Look closer'}
        </button>
        <button onClick={close}>All figures</button>
      </div>
    </article>
  );
}
function MoonFace({ phase, color, name }: { phase: number; color: number; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const k = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = 92 * k;
    const g = c.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, 92, 92);
    moon(g, 46, 46, 27, phase, color, phase < 0.5 ? 0 : Math.PI);
  }, [phase, color]);
  return <canvas ref={ref} className="moonface" role="img" aria-label={`${name}, ${phaseName(phase)}`} />;
}
const PHASES = [
  'new',
  'a thin crescent',
  'half full',
  'nearly full',
  'full',
  'past full',
  'half gone',
  'a last sliver',
];
const phaseName = (p: number) => PHASES[Math.floor(wrap(p + 1 / 16, 1) * 8)];
const span = (years: number, h: Heavens) =>
  years < 1.5
    ? `${Math.round(years * h.year)} days`
    : `${years < 10 ? years.toFixed(1) : Math.round(years)} years`;
/** Moons, wandering stars, the pale band, and whatever this world has that others do not. */
function Tonight({ d, h, season }: { d: SkyD; h: Heavens; season: number }) {
  const t = d.year + season;
  return (
    <section className="tonight">
      <div className="movers">
        {h.moons.map((m, i) => {
          const p = phaseOf(h, m, t);
          return (
            <figure key={i} className="moonrow">
              <MoonFace phase={Math.round(p * 60) / 60} color={m.color} name={d.moons[i]} />
              <figcaption>
                <b>{d.moons[i]}</b>
                <span>
                  {h.earth ? 'The moon' : `The moon ${m.name}`}, {phaseName(p)}. Full again every{' '}
                  {m.month.toFixed(m.month % 1 ? 1 : 0)} days.
                </span>
              </figcaption>
            </figure>
          );
        })}
        {!h.moons.length && <p>No moon. Thieves and astronomers are content.</p>}
      </div>
      <div className="wander">
        <h4>Stars that wander</h4>
        <ul>
          {h.wanderers.map((w, i) => (
            <li key={i}>
              <i
                style={{ background: `#${w.color.toString(16).padStart(6, '0')}` }}
                className={w.ring ? 'ringed' : ''}
              />
              <b>{d.wanderers[i]}</b>
              <span>
                The {w.word} one. Goes round in {span(w.year, h)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="wander">
        <h4>The pale band</h4>
        <p>
          The {d.name} call it {d.band.name}, {d.band.gloss}. {d.band.tale}.
        </p>
        {h.odd.map(o => (
          <p key={o.kind}>{o.say}.</p>
        ))}
        {d.posts.length > 0 && (
          <p>
            Watched from{' '}
            {d.posts.map((p, i) => (
              <span key={p.id}>
                {i ? ', ' : ''}
                <Go k="city" id={p.id}>
                  {p.name}
                </Go>{' '}
                since year {p.y}
              </span>
            ))}
            .
          </p>
        )}
      </div>
    </section>
  );
}
function CalendarBlock({ d, season = 0 }: { d: SkyD; season?: number }) {
  const c = d.cal!;
  const h = heavensOf(E.m!.cfg);
  const total = c.months.reduce((a, m) => a + m.days, 0) + c.outside;
  const at = wrap(c.at + (season * h.year) / total, 1);
  const last = c.mended[c.mended.length - 1];
  return (
    <section className="calblock">
      <CalendarWheel c={c} figures={d.figures} at={at} />
      <div>
        <h4>
          <Rich s={c.name[0].toUpperCase() + c.name.slice(1)} />
        </h4>
        <p className="datenow">
          <Rich s={c.say[0].toUpperCase() + c.say.slice(1)} />
        </p>
        <p>{c.how}</p>
        <p>
          The new year is {c.newYear}. A week has {c.week.days} days, {c.week.from}.
          {c.slip
            ? ` It is ${Math.abs(c.slip)} ${Math.abs(c.slip) === 1 ? 'day' : 'days'} off the seasons now.`
            : ''}
          {last
            ? ` It was last mended in year ${last[0]}, when ${Math.abs(last[1])} days were ${last[1] > 0 ? 'added' : 'dropped'}.`
            : ''}
        </p>
        {c.users.length > 0 && (
          <p>
            Also kept by the{' '}
            {c.users.map((u, i) => (
              <span key={u.id}>
                {i ? ', ' : ''}
                <Go k="culture" id={u.id}>
                  {u.name}
                </Go>
              </span>
            ))}
            .
          </p>
        )}
      </div>
    </section>
  );
}
function Seen({ d }: { d: SkyD }) {
  return (
    <section>
      <h4>Seen in the sky, and what the {d.name} made of it</h4>
      <ol className="ev">
        {d.seen.map((x, i) => (
          <li key={i}>
            <time>{x.y}</time>
            <span>
              <Rich s={x.s} />.
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- on other pages
/** On the page of a people: its calendar and its figures, in short. */
export function PeopleSky({ id }: { id: number }) {
  useEngine();
  const d = useAnswer<SkyD>('sky', id, 2);
  const figures = d?.figures ?? NONE;
  const some = useMemo(() => figures.slice(-5).reverse(), [figures]);
  if (!d) return null;
  return (
    <section className="peoplesky">
      <h3>Stars and days</h3>
      {d.cal && <CalendarBlock d={d} />}
      <p>{d.learning}</p>
      <dl className="figdl">
        {some.map(f => (
          <div key={f.id}>
            <dt>
              <b>{f.name}</b>, {f.gloss}
            </dt>
            <dd>{f.tale}.</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
/** On the page of a realm: what year it is at court, and what the ruler was born under. */
export function CourtSky({ id }: { id: number }) {
  const d = useAnswer<CourtD>('skyCourt', id);
  if (!d) return null;
  return (
    <section>
      <h3>The date at court</h3>
      <p className="datenow">
        <Rich s={d.say[0].toUpperCase() + d.say.slice(1)} />
      </p>
      <p>
        Day {d.day} of {d.month}, by <Rich s={d.calendar} />.
        {d.sign && (
          <>
            {' '}
            {d.ruler} was born under {d.sign.name}, {d.sign.gloss}.
          </>
        )}
      </p>
    </section>
  );
}
