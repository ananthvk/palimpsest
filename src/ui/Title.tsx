// The first page: what kind of world, and how to play it. One press starts. Everything finer is in the world builder.
import { Suspense, lazy, useState } from 'react';
import { NATURES } from '../sim/nature';
import { OFF } from '../sim/kinds';
import { WORLDS } from '../sim/laws';
import type { Shape } from '../sim/terrain';
import { results, today, trialOf } from '../game/trial';
import { startTrial } from './Trial';
import { showSettings } from './Settings';
import { Worlds } from './Worlds';
import { E, SHAPES, SIZES, useEngine } from './engine';
import { BEGINNINGS, RIVALS, STARTS, USUAL, anySeed, begin, seedOf, setupOf, type Start } from './starts';
import { recall, remember } from './settings';
import { millions } from './text';
import { DEEDS, done } from './deeds';
import './css/title.css';

const Builder = lazy(() => import('./builder/Builder'));

/** Kinds of world that are one press away: every nature, and the one real place. */
const KINDS: { key: string; name: string; note: string; nature: string; shape?: Shape; real?: boolean }[] = [
  ...NATURES.map(n => ({ ...n, nature: n.key as string })),
  {
    key: 'earth',
    name: 'The real Earth',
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
  const world = KINDS.find(k => k.key === kind)!;
  const setup = (s = size) => ({
    ...setupOf(seedOf(seed), shape, s, world.nature, off),
    ...(world.real && shape === 'earth' ? { real: true } : {}),
  });
  const go = (s: Start) => begin(s, setup(s.mode === 'sandbox' ? size : Math.min(1, size)), play);
  const choose = (k: (typeof KINDS)[number]) => {
    const land = k.shape ?? (shape === 'earth' ? 'continents' : shape);
    setKind(k.key);
    setShape(land);
    E.start(
      {
        v: 1,
        cfg: { ...setupOf(seedOf(seed), land, 0, k.nature, 0), ...(k.real ? { real: true } : {}) },
        acts: [],
        year: 0,
        mode: 'sandbox',
      },
      'title',
    );
  };
  if (building) {
    return (
      <Suspense fallback={null}>
        <Builder
          first={setup()}
          play={play}
          close={() => {
            E.pane = null;
            setBuilding(false);
            choose(world);
          }}
        />
      </Suspense>
    );
  }
  return (
    <main className="title">
      <div className="card">
        <h1>Elsewhen</h1>
        <p className="lede">
          A world that writes its own history. Peoples wander, tongues drift apart, prophets quarrel and
          kingdoms rise out of a few simple laws. Watch, or meddle.
        </p>
        <Worlds />
        <div className="natures" role="radiogroup" aria-label="What kind of world">
          {KINDS.map(k => (
            <button key={k.key} role="radio" aria-checked={kind === k.key} onClick={() => choose(k)}>
              {k.name}
            </button>
          ))}
          <p>{world.note}</p>
        </div>
        <div className="starts">
          {STARTS.filter(s => !world.real || PLAIN_STARTS.has(s.key)).map(s => (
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
              Seed
              <span className="seed">
                <input value={seed} maxLength={24} onChange={x => setSeed(x.target.value)} />
                <button onClick={() => setSeed(anySeed())}>Reroll</button>
              </span>
            </label>
            <Choice
              name="Shape"
              value={shape}
              list={SHAPES.filter(s => s.key !== 'drawn').map(s => [s.key, s.name])}
              set={v => setShape(v as Shape)}
            />
            <Choice name="Size" value={size} list={SIZES.map((s, i) => [i, s.name])} set={v => setSize(+v)} />
            <Choice
              name="Sandbox begins"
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
            <Choice
              name="Rival gods"
              value={play.rivals}
              list={Object.entries(RIVALS).map(([k, r]) => [k, r.name])}
              set={v => setPlay({ ...play, rivals: v })}
            />
          </fieldset>
          <Allow off={off} set={setOff} />
        </details>
        <p className="more">
          <button onClick={() => showSettings(true)}>Settings</button>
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
