// The page of a place, told by the map that is open: its climate on the map of climates, its trade on the map of trade. The
// title comes from map/here.ts. A map that has more to say adds a part to PARTS. Everything else about the place is a press
// away.
import type { ComponentType } from 'react';
import { countryAt } from '../game/biomes';
import { towards, weatherAt } from '../game/climates';
import { METRES, top } from '../game/summits';
import type { CellD } from '../protocol';
import type { MapMode } from '../render/paint';
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { ClimateHere, degrees, GroundHere, OldGround, rainy } from './Climate';
import { LifeHere } from './Energy';
import { E, type Sel } from './engine';
import { GrowsHere } from './Herbs';
import { Bar, Go, Head, OldRoad, Shares, SoilFacts, useDetail, whereabouts } from './Inspector';
import { LawHere } from './Laws';
import { HERE } from './map/here';
import { overlay } from './overlays';
import { Rule } from './Rule';
import { PeopleSpeak } from './Speak';
import { millions } from './text';
import { PlaceWaters } from './Waters';

/** `d` is what the simulation knows of the place. It comes a moment later, and never for the sea. */
type Part = ComponentType<{ id: number; d: CellD | null }>;

const percent = (x: number) => (x < 0.01 ? 'Less than 1%' : `${Math.round(x * 100)}%`);
/** How much of the land shows the same thing on the open map. */
function Same({ id }: { id: number }) {
  const map = overlay();
  if (!map?.of[id]) return null;
  let same = 0;
  for (const i of E.m!.landCells) if (map.of[i] === map.of[id]) same++;
  return <p>{percent(same / E.m!.landCells.length)} of the land is the same.</p>;
}
const Country: Part = ({ id, d }) => {
  const country = countryAt(E.m!, id);
  return (
    <>
      <p>
        {country.says}. {percent(country.share)} of all land is like this.
      </p>
      {d && <SoilFacts d={d} />}
      <h3>The ground</h3>
      <GroundHere id={id} />
      <PlaceWaters id={id} />
      <GrowsHere id={id} />
      <LifeHere id={id} />
      <OldGround id={id} />
    </>
  );
};
const Climate: Part = ({ id }) => (
  <>
    <ClimateHere id={id} />
    <Same id={id} />
  </>
);
const Winds: Part = ({ id }) => {
  const m = E.m!;
  if (!m.land[id]) {
    const wind = m.airs && towards(m.airs.wx[id], m.airs.wy[id]);
    return <p>{wind ? `The wind above it blows ${wind}.` : 'There is little wind above it.'}</p>;
  }
  const weather = weatherAt(m, id);
  return (
    <dl className="facts">
      <div>
        <dt>{PAGE.rainInAYear}</dt>
        <dd>
          {(Math.round(weather.rain / 10) * 10).toLocaleString('en')} mm{rainy(weather.summer)}
        </dd>
      </div>
      <div>
        <dt>Coldest month</dt>
        <dd>{degrees(weather.cold)}</dd>
      </div>
      <div>
        <dt>Climate</dt>
        <dd>{weather.name}</dd>
      </div>
    </dl>
  );
};
const Height: Part = ({ id }) => {
  const m = E.m!;
  if (!m.land[id]) return null;
  const highest = Math.round((top(m, id)[2] * METRES) / 10) * 10;
  return (
    <>
      <p>The highest ground around here lies at {highest.toLocaleString('en')} metres.</p>
      <GroundHere id={id} />
    </>
  );
};
const Riches: Part = ({ id }) => (
  <>
    <Same id={id} />
    <OldGround id={id} />
  </>
);
const Ruled: Part = ({ d }) => (d?.own ? <Rule id={d.own} /> : null);
const Law: Part = ({ id }) => <LawHere id={id} />;
const Speech: Part = ({ id }) => {
  const speakers = E.layers()!.cul[id];
  return speakers ? (
    <>
      <p>
        <Go k="culture" id={speakers}>
          More about the {E.culs.get(speakers)?.name}
        </Go>
      </p>
      <PeopleSpeak id={speakers} />
    </>
  ) : null;
};
const Skills: Part = ({ d }) =>
  d && d.pop > 0 ? (
    <dl className="facts">
      <div>
        <dt>Skills known</dt>
        <dd>
          {d.techs} of {d.of}
        </dd>
      </div>
      <div>
        <dt>Age</dt>
        <dd>{d.era}</dd>
      </div>
      <div>
        <dt>People</dt>
        <dd>
          <Go k="culture" id={d.cul[0].id}>
            {d.cul[0].name}
          </Go>
        </dd>
      </div>
    </dl>
  ) : null;
const People: Part = ({ d }) =>
  d && (
    <>
      <dl className="facts">
        <div>
          <dt>Land can feed</dt>
          <dd>{millions(d.cap)}</dd>
        </div>
      </dl>
      {d.pop > 0 && (
        <>
          <h3>Peoples</h3>
          <Shares k="culture" a={d.cul} />
        </>
      )}
    </>
  );
const Mood: Part = ({ d }) =>
  d && (
    <>
      <div className="bars">
        <Bar n="Unrest" v={d.unrest * 1.4} c="var(--madder)" />
        <Bar n="Solidarity" v={d.cohesion} />
        <Bar n={PAGE.reachOfState} v={d.ctl} />
      </div>
      {d.why.length > 0 && <p>What troubles them: {d.why.join(', ')}.</p>}
    </>
  );
/** How many trade routes are listed. The rest are counted. */
const ROUTES = 8;
const wayOf = (r: { sea: boolean; afloat: number }) =>
  r.sea
    ? r.afloat > 0.25
      ? 'by river and sea'
      : 'by sea'
    : r.afloat > 0.6
      ? 'by river'
      : r.afloat > 0.15
        ? 'by road and river'
        : 'by road';
const Trade: Part = ({ id, d }) => {
  const m = E.m!;
  const near = new Set([id, ...m.nb.slice(id * 8, id * 8 + 8)]);
  const all = E.view === null ? E.f!.routes.filter(r => r.path.some(c => near.has(c))) : [];
  all.sort((a, b) => b.v - a.v);
  const worn = (E.layers()!.traffic?.[id] ?? 0) > 0;
  const town = (c: number) => (
    <Go k="city" id={c}>
      {E.cities.get(c)?.name ?? ''}
    </Go>
  );
  return (
    <>
      {all.length > 0 && <h3>Routes through here</h3>}
      {all.slice(0, ROUTES).map(r => (
        <div className="row" key={`${r.a}.${r.b}`}>
          <span>
            {town(r.a)} to {town(r.b)}
          </span>
          <span>{wayOf(r)}</span>
        </div>
      ))}
      {all.length > ROUTES && <p>And {all.length - ROUTES} lesser ones.</p>}
      {!all.length && E.view === null && (
        <p>
          No route passes near this place now.
          {worn && ' The colour is what earlier ones left behind. It fades over the years.'}
        </p>
      )}
      {d?.road && <OldRoad road={d.road} />}
    </>
  );
};
const PARTS: Partial<Record<MapMode, Part[]>> = {
  land: [Country],
  climate: [Climate],
  winds: [Winds],
  heights: [Height],
  goods: [Riches],
  money: [Same],
  rule: [Ruled, Law],
  tongues: [Speech],
  knowledge: [Skills],
  people: [People],
  night: [People],
  unrest: [Mood],
  trade: [Trade],
};
/** The open map has something of its own to say about a place. */
export const tells = (mode: MapMode) => mode in HERE;

export function Here({ s, whole }: { s: Sel; whole: () => void }) {
  const d = useDetail<CellD>(s);
  const land = !!E.m?.land[s.id];
  return (
    <>
      <Head
        t={HERE[E.mode]!(s.id)}
        sub={
          <>
            {d && `Near ${d.near}. `}
            {d?.own ? (
              <>
                Ruled by {/^the /.test(d.ownName) ? 'the ' : ''}
                <Go k="polity" id={d.own}>
                  {d.ownName.replace(/^the /, '')}
                </Go>
                .{' '}
              </>
            ) : null}
            {whereabouts(s.id)}
          </>
        }
      />
      {(PARTS[E.mode] ?? []).map((C, i) => (
        <C key={`${E.mode}${i}`} id={s.id} d={d} />
      ))}
      {land && <button onClick={whole}>{SAY.wholePlace}</button>}
    </>
  );
}
