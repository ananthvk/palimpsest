// The first page: what kind of world, and how to play it. One press starts. Everything finer is in the world builder.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { Suspense, useState } from 'react';
import { later } from './later';
import { ROADS, type Age, type RoadKey } from '../sim/ages';
import { FICTIONS, PACKS, UNOFFICIAL, openingOf, sizeOf, type FictionKey } from '../sim/fiction';
import { NATURES } from '../sim/nature';
import { ERAS } from '../sim/tech';
import { RECIPES } from './builder/recipes';
import { OFF } from '../sim/kinds';
import { WORLDS } from '../sim/laws';
import { TELLERS, cleanTeller, type TellerKey } from '../sim/tellers';
import type { MapConfig, Shape } from '../sim/terrain';
import { results, today, trialOf } from '../game/trial';
import { startTrial } from './Trial';
import { Backdrop } from './Backdrop';
import { showSettings } from './Settings';
import { BringIn, Worlds } from './Worlds';
import { E, SHAPES, SIZES, useEngine } from './engine';
import { BEGINNINGS, RIVALS, STARTS, USUAL, anySeed, begin, seedOf, setupOf, type Start } from './starts';
import { recall, remember } from './settings';
import { millions } from './text';
import { DEEDS, done } from './deeds';
import './css/title.css';

const Builder = later(() => import('./builder/Builder'));

/** Kinds of world that are one press away: every nature, and the one real place. */
const KINDS: {
  key: string;
  name: string;
  note: string;
  nature: string;
  shape?: Shape;
  real?: boolean;
  fiction?: FictionKey;
  with?: Partial<MapConfig>;
}[] = [
  ...NATURES.map(n => ({ ...n, nature: n.key as string })),
  {
    key: 'earth',
    name: PAGE.realEarth,
    note: 'True coasts, mountains, rivers and climate, with ores where they really lie. The peoples are not ours, and nor is what they will do.',
    nature: '',
    shape: 'earth',
  },
  {
    key: 'history',
    name: 'Our own past',
    note: 'The peoples, realms, cities and faiths of our own past, each in its homeland. What they do next is up to the laws of the world, with a pull towards what happened.',
    nature: '',
    shape: 'earth',
    real: true,
  },
  ...RECIPES.filter(r => r.age).map(r => ({
    key: r.name,
    name: r.name,
    note: r.note,
    nature: '',
    with: { make: r.make, age: r.age, rules: r.rules },
  })),
  ...FICTIONS.map(key => ({
    key,
    name: PACKS[key].about.name,
    note: `${PACKS[key].about.note} From ${PACKS[key].about.from}.`,
    nature: '',
    shape: 'continents' as const,
    fiction: key,
    with: openingOf(key),
  })),
];
/** Ways to play that need no made up gods, for the Earth with its own names. */
const PLAIN_STARTS = new Set(['sandbox', 'oracle']);
export const SWITCHES_OF_FATE = [
  [OFF.still, 'Some peoples stand still', 'Off, everyone keeps moving'],
  [OFF.loss, 'Knowledge can be lost', 'Off, nothing learned is forgotten'],
  [OFF.soil, 'Land wears out', 'Off, fields last for ever and few towns are abandoned'],
  [OFF.luck, 'Discovery takes luck', 'Off, ideas come when enough minds have worked at them'],
] as const;

export function Title() {
  const e = useEngine();
  const [building, setBuilding] = useState(false);
  const [seed, setSeed] = useState(anySeed);
  const [shape, setShape] = useState<Shape>('continents');
  const [size, setSize] = useState(1);
  const [play, setPlay] = useState(USUAL);
  const [kind, setKind] = useState(KINDS[0].key);
  const [off, setOff] = useState(0);
  const [age, setAge] = useState<Age | null>();
  const [teller, setTeller] = useState<TellerKey>(() => cleanTeller(recall('teller', '')) ?? 'plain');
  const world = KINDS.find(k => k.key === kind)!;
  const setup = (s = size) => ({
    ...setupOf(seedOf(seed), shape, s, world.nature, off),
    ...(world.real && shape === 'earth' ? { real: true } : {}),
    ...world.with,
    ...(world.fiction ? sizeOf(world.fiction, s) : {}),
    ...(age === undefined ? {} : { age: age ?? undefined }),
    ...(teller === 'plain' ? {} : { teller }),
  });
  /** A world of fiction opens on its first day, because everybody is there already. */
  const from = world.fiction ? 0 : play.from;
  const go = (s: Start) =>
    begin(s, setup(s.mode === 'sandbox' ? size : Math.min(1, size)), { ...play, from });
  const choose = (k: (typeof KINDS)[number]) => {
    const land = k.shape ?? (shape === 'earth' ? 'continents' : shape);
    setKind(k.key);
    setShape(land);
    setAge(undefined);
  };
  if (building) {
    return (
      <Suspense fallback={null}>
        <Builder
          first={setup()}
          play={play}
          close={() => {
            E.home();
            setBuilding(false);
          }}
        />
      </Suspense>
    );
  }
  return (
    <main className="title">
      <Backdrop kind={kind} />
      <div className="card">
        <h1>{SAY.title}</h1>
        <p className="lede">
          A world that writes its own history. Peoples wander, tongues drift apart, prophets quarrel and
          kingdoms rise out of a few simple laws. Watch, or meddle.
        </p>
        <Worlds />
        <h2 className="shelfname">A world</h2>
        <div className="natures" role="radiogroup" aria-label="What kind of world">
          {KINDS.filter(k => !k.fiction).map(k => (
            <button key={k.key} role="radio" aria-checked={kind === k.key} onClick={() => choose(k)}>
              {k.name}
            </button>
          ))}
          {!world.fiction && <p>{world.note}</p>}
        </div>
        <h2 className="shelfname">Fiction</h2>
        <div className="natures" role="radiogroup" aria-label="Worlds out of books">
          {KINDS.filter(k => k.fiction).map(k => (
            <button key={k.key} role="radio" aria-checked={kind === k.key} onClick={() => choose(k)}>
              {k.name}
            </button>
          ))}
          {world.fiction && <p>{world.note}</p>}
          <p className="unofficial">{UNOFFICIAL}</p>
        </div>
        <h2 className="shelfname">{PAGE.whoTellsIt}</h2>
        <div className="natures" role="radiogroup" aria-label="Who tells the history">
          {(Object.keys(TELLERS) as TellerKey[]).map(k => (
            <button
              key={k}
              role="radio"
              aria-checked={teller === k}
              onClick={() => {
                setTeller(k);
                remember('teller', k);
              }}
            >
              {TELLERS[k].name}
            </button>
          ))}
          <p>{TELLERS[teller].says}</p>
        </div>
        <h2 className="shelfname">How to play it</h2>
        <p className="starthint">Press one to begin. New here? Take Sandbox.</p>
        <div className="starts">
          {STARTS.filter(s => (!world.real && !world.fiction) || PLAIN_STARTS.has(s.key)).map(s => (
            <button key={s.key} className={`big ${s.look ?? ''}`} onClick={() => go(s)}>
              <b>{s.name}</b>
              <span>{s.note()}</span>
            </button>
          ))}
          <button className="big wide light" onClick={() => setBuilding(true)}>
            <b>Build a world</b>
            <span>Weigh the planet, thicken the air, move the metals, draw the coast. Then play it.</span>
          </button>
        </div>
        <Daily />
        <details
          className="finer"
          open={recall('finer', false)}
          onToggle={x => remember('finer', (x.target as HTMLDetailsElement).open)}
        >
          <summary>Seed, shape and rules</summary>
          <fieldset>
            <legend className="hide">The world</legend>
            <label>
              {SAY.seed}
              <span className="seed">
                <input value={seed} maxLength={24} onChange={x => setSeed(x.target.value)} />
                <button onClick={() => setSeed(anySeed())}>Reroll</button>
              </span>
            </label>
            {!world.fiction && (
              <Choice
                name={SAY.shape}
                value={shape}
                list={SHAPES.filter(s => s.key !== 'drawn').map(s => [s.key, s.name])}
                set={v => setShape(v as Shape)}
              />
            )}
            <Choice name="Size" value={size} list={SIZES.map((s, i) => [i, s.name])} set={v => setSize(+v)} />
            <Choice
              name={PAGE.sandboxBegins}
              value={play.from}
              list={BEGINNINGS.map(b => [b.year, b.name])}
              set={v => setPlay({ ...play, from: +v })}
            />
            <Choice
              name="Sandbox laws"
              value={play.laws}
              list={WORLDS.map(q => [q.key, q.name])}
              set={v => setPlay({ ...play, laws: v })}
            />
            <AgePick
              age={age === undefined ? world.with?.age : (age ?? undefined)}
              set={a => setAge(a ?? null)}
            />
            <Choice
              name={PAGE.rivalGods}
              value={play.rivals}
              list={Object.entries(RIVALS).map(([k, r]) => [k, r.name])}
              set={v => setPlay({ ...play, rivals: v })}
            />
          </fieldset>
          <Allow off={off} set={setOff} />
        </details>
        <BringIn />
        <p className="more">
          <button onClick={() => showSettings(true)}>{SAY.settings}</button>
          <a href="https://github.com/ananthvk/palimpsest">Source code</a>
        </p>
      </div>
      {e.f && (
        <p className="behind">
          Behind this page: year {e.f.year} of a world made just for you, {e.f.stats.states}{' '}
          {e.f.stats.states === 1 ? 'realm' : 'realms'}, {millions(e.f.stats.pop)} people
        </p>
      )}
    </main>
  );
}
export function Choice(p: {
  name: string;
  value: string | number;
  list: (readonly [string | number, string])[];
  set: (v: string) => void;
}) {
  return (
    <label>
      {p.name}
      <select value={p.value} onChange={x => p.set(x.target.value)}>
        {p.list.map(([k, n]) => (
          <option key={k} value={k}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}
/** Where knowledge stops, and with how much of it everybody begins. */
export function AgePick({ age, set }: { age: Age | undefined; set: (a: Age | undefined) => void }) {
  const now = age?.road ?? age?.until ?? '';
  return (
    <>
      <Choice
        name="Knowledge"
        value={now}
        list={[
          ['', 'Goes on for ever'],
          ...ERAS.slice(0, -1).map((e, i) => [i, `Stops at the ${e.toLowerCase()} age`] as [number, string]),
          ...Object.entries(ROADS).map(
            ([k, r]) => [k, `Another road: ${r.name.toLowerCase()}`] as [string, string],
          ),
        ]}
        set={v => {
          if (v === '') set(undefined);
          else if (typeof v === 'string' && Object.hasOwn(ROADS, v)) set({ road: v as RoadKey });
          else set({ until: +v, from: Math.max(0, +v - 1) });
        }}
      />
      {age && (
        <label className="check">
          <input
            type="checkbox"
            checked={age.from !== 0}
            onChange={() => {
              const { from: _, ...rest } = age;
              const early = age.until !== undefined ? { from: Math.max(1, age.until - 1) } : {};
              set(age.from === 0 ? { ...rest, ...early } : { ...rest, from: 0 });
            }}
          />
          Everybody knows most of it from the first year
        </label>
      )}
    </>
  );
}
/** What a world can do without. */
export function Allow({ off, set }: { off: number; set: (v: number) => void }) {
  return (
    <div className="allow">
      {SWITCHES_OF_FATE.map(([b, n, t]) => (
        <label key={b} className="check" title={t}>
          <input type="checkbox" checked={!(off & b)} onChange={() => set(off ^ b)} />
          {n}
        </label>
      ))}
    </div>
  );
}
/** Today's challenge, and the tally of deeds. */
function Daily() {
  const best = results()[today()];
  return (
    <p className="more">
      <button className="daily" onClick={() => startTrial()}>
        Today's challenge: {trialOf(today()).goal.name.replace(/^(The|A) /, x => x.toLowerCase())}
        {best !== undefined ? `, done in ${best}` : ''}
      </button>
      {done().length > 0 && (
        <span className="tally">
          {done().length} of {DEEDS.length} deeds done
        </span>
      )}
    </p>
  );
}
