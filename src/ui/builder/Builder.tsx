// The world builder. Every setting of a world on one side, the land it makes on the other, drawn again after each change.
import { PAGE } from '../../words/pages';
import { SAY } from '../../words/screen';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DIALS, cleanMake, type Dial, type Make } from '../../sim/make';
import { NATURES } from '../../sim/nature';
import { KNOBS, LEVELS, WORLDS } from '../../sim/laws';
import type { MapConfig, Shape } from '../../sim/terrain';
import { E, SHAPES, SIZES, measure, useEngine } from '../engine';
import { LAND } from '../link';
import { recall, remember } from '../settings';
import { BEGINNINGS, RIVALS, STARTS, anySeed, begin, seedOf, type Choices } from '../starts';
import { TELLERS, cleanTeller } from '../../sim/tellers';
import { AgePick, Allow, Choice } from '../Title';
import { Draw } from './Draw';
import { GROUPS, LINES, fromSlide, say, toSlide } from './groups';
import { RECIPES, meanings, surprise } from './recipes';
import {
  MAKINGS,
  TONES,
  cleanMyth,
  mythSettings,
  type Making,
  type MythSettings,
} from '../../sim/mythsettings';
import { ECONOMY, FORMS, SLIDERS, cleanEconomy, type EconomyRules } from '../../sim/economy/rules';
import '../css/builder.css';

const PLAIN = [3, 3, 3, 3, 3, 3, 3];
/** How long to wait after the last change before the land is made again, in milliseconds. */
const REST = 350;

export default function Builder(p: { first: MapConfig; play: Choices; close: () => void }) {
  const [cfg, setCfg] = useState(p.first);
  const [size, setSize] = useState(() =>
    Math.max(
      0,
      SIZES.findIndex(s => s.w === p.first.w),
    ),
  );
  const [seed, setSeed] = useState(String(p.first.seed));
  const [play, setPlay] = useState(p.play);
  const pane = useRef<HTMLDivElement>(null);
  const change = (o: Partial<MapConfig>) => setCfg(c => tidy({ ...c, ...o }));
  const make = (o: Make) => change({ make: cleanMake({ ...cfg.make, ...o }) });
  const drop = (k: Dial) => {
    const { [k]: _, ...rest } = cfg.make ?? {};
    change({ make: cleanMake(rest) });
  };
  usePane(pane);
  // The land behind the page is a small copy of the world, because the large one would take too long to follow a slider.
  useEffect(() => {
    const t = setTimeout(() => {
      E.start(
        { v: 1, cfg: { ...cfg, ...measure(cfg.shape, 0) }, acts: [], year: 0, mode: 'sandbox' },
        'title',
        { behind: 0 },
      );
    }, REST);
    return () => clearTimeout(t);
  }, [cfg]);
  const real = cfg.shape === 'earth';
  return (
    <main className="builder">
      <section className="bench">
        <header>
          <h1>Build a world</h1>
          <button onClick={p.close}>Back</button>
        </header>
        <Recipes cfg={cfg} set={c => setCfg(tidy(c))} />
        <fieldset className="basics">
          <legend className="hide">The world</legend>
          <label>
            {SAY.seed}
            <span className="seed">
              <input
                value={seed}
                maxLength={24}
                onChange={x => {
                  setSeed(x.target.value);
                  change({ seed: seedOf(x.target.value) });
                }}
              />
              <button
                onClick={() => {
                  const s = anySeed();
                  setSeed(s);
                  change({ seed: seedOf(s) });
                }}
              >
                Reroll
              </button>
            </span>
          </label>
          <Choice
            name="Life"
            value={cfg.nature ?? ''}
            list={NATURES.map(n => [n.key as string, n.name])}
            set={v => change({ nature: (v || undefined) as MapConfig['nature'] })}
          />
          <Choice
            name={PAGE.whoTellsIt}
            value={cfg.teller ?? 'plain'}
            list={Object.entries(TELLERS).map(([k, t]) => [k, t.name])}
            set={v => change({ teller: cleanTeller(v) })}
          />
          <AgePick age={cfg.age} set={age => change({ age })} />
          <Choice
            name={SAY.shape}
            value={cfg.shape}
            list={SHAPES.map(s => [s.key, s.name])}
            set={v => change({ shape: v as Shape })}
          />
          <Choice name="Size" value={size} list={SIZES.map((s, i) => [i, s.name])} set={v => setSize(+v)} />
        </fieldset>
        {cfg.shape === 'drawn' && <Draw value={cfg.drawn} done={d => change({ drawn: d })} />}
        {!real && cfg.shape !== 'drawn' && (
          <Slide
            name="Share of land"
            words={`${Math.round(cfg.land * 100)}%`}
            at={(cfg.land - LAND[0]) / (LAND[1] - LAND[0])}
            set={t => change({ land: +(LAND[0] + t * (LAND[1] - LAND[0])).toFixed(2) })}
          />
        )}
        <Meanings cfg={cfg} />
        {GROUPS.map(g => {
          const touched = g.dials.filter(k => cfg.make?.[k] !== undefined).length;
          return (
            <details key={g.name} className="group">
              <summary>
                {g.name}
                {touched > 0 && <em>{touched} changed</em>}
              </summary>
              <p>{g.note}</p>
              {g.dials
                .filter(k => real || k !== 'sea')
                .map(k => {
                  const v = cfg.make?.[k];
                  return (
                    <Slide
                      key={k}
                      name={LINES[k].name}
                      note={LINES[k].note}
                      words={say(k, v ?? DIALS[k][2])}
                      at={toSlide(k, v ?? DIALS[k][2])}
                      step={LINES[k].whole ? 1 / (DIALS[k][1] - DIALS[k][0]) : 0.01}
                      set={t => make({ [k]: fromSlide(k, t) })}
                      undo={v === undefined ? undefined : () => drop(k)}
                    />
                  );
                })}
            </details>
          );
        })}
        <Economy rules={cfg.economy} set={economy => change({ economy })} />
        <Stories rules={cfg.myth} set={myth => change({ myth })} />
        <Nature laws={cfg.make?.laws ?? PLAIN} set={laws => make({ laws })} />
        <details className="group">
          <summary>Rules and rivals</summary>
          <Allow off={cfg.off ?? 0} set={off => change({ off: off || undefined })} />
          <fieldset className="basics">
            <Choice
              name={PAGE.sandboxBegins}
              value={play.from}
              list={BEGINNINGS.map(b => [b.year, b.name])}
              set={v => setPlay({ ...play, from: +v })}
            />
            <Choice
              name={PAGE.rivalGods}
              value={play.rivals}
              list={Object.entries(RIVALS).map(([k, r]) => [k, r.name])}
              set={v => setPlay({ ...play, rivals: v })}
            />
          </fieldset>
        </details>
        <footer>
          {STARTS.map(s => (
            <button
              key={s.key}
              className={s.key === 'sandbox' ? 'strong' : ''}
              onClick={() => begin(s, { ...cfg, ...measure(cfg.shape, size) }, play)}
            >
              {s.name}
            </button>
          ))}
        </footer>
      </section>
      <div className="view" ref={pane}>
        <Facts />
      </div>
    </main>
  );
}
/** Settings that hold nothing are left out, so an untouched world stays the world it always was. */
function tidy(c: MapConfig): MapConfig {
  const o = Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) as unknown as MapConfig;
  if (o.shape !== 'drawn') delete o.drawn;
  if (o.shape !== 'earth' || o.nature) delete o.real;
  return o;
}
/** Keeps the map behind the page inside the empty part of it. */
function usePane(box: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const fit = () => {
      const b = box.current!.getBoundingClientRect();
      const edge = Math.min(24, b.width * 0.04);
      E.pane = { x: b.x + edge, y: b.y + edge, w: b.width - 2 * edge, h: b.height - 2 * edge };
      E.bump();
    };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(box.current!);
    return () => {
      o.disconnect();
      E.pane = null;
    };
  }, []);
}
function Slide(p: {
  name: string;
  words: string;
  at: number;
  set: (t: number) => void;
  note?: string;
  step?: number;
  undo?: () => void;
}) {
  return (
    <div className="dial">
      <label>
        <b>{p.name}</b>
        <output>{p.words}</output>
        <input
          type="range"
          min={0}
          max={1}
          step={p.step ?? 0.01}
          value={p.at}
          aria-valuetext={p.words}
          onChange={x => p.set(+x.target.value)}
        />
      </label>
      {p.note && <small>{p.note}</small>}
      {p.undo && (
        <button className="undo" onClick={p.undo} aria-label={`Put ${p.name.toLowerCase()} back`}>
          Put back
        </button>
      )}
    </div>
  );
}
/** How money comes about, and what it is allowed to be. */
function Economy({ rules, set }: { rules: MapConfig['economy']; set: (r: MapConfig['economy']) => void }) {
  const now = { ...ECONOMY, ...rules };
  const put = (o: Partial<EconomyRules>) => set(cleanEconomy({ ...rules, ...o }));
  const touched = Object.keys(rules ?? {}).length;
  const who = [
    ['states', 'Realms may strike money'],
    ['faiths', 'Temples may strike money'],
    ['guilds', 'Merchants may strike money'],
  ] as const;
  return (
    <details className="group">
      <summary>
        Money and trade
        {touched > 0 && <em>{touched} changed</em>}
      </summary>
      <p>Everyone starts by giving and swapping. Money appears where that gets tiresome.</p>
      {SLIDERS.map(s => (
        <Slide
          key={s.key}
          name={s.name}
          words={now[s.key] === 1 ? SAY.asUsual : now[s.key] < 1 ? s.lo : s.hi}
          at={
            now[s.key] <= 1
              ? (0.5 * (now[s.key] - s.min)) / (1 - s.min)
              : 0.5 + (0.5 * (now[s.key] - 1)) / (s.max - 1)
          }
          set={t =>
            put({
              [s.key]: +(t <= 0.5 ? s.min + 2 * t * (1 - s.min) : 1 + 2 * (t - 0.5) * (s.max - 1)).toFixed(2),
            })
          }
        />
      ))}
      <div className="allow">
        {who.map(([k, name]) => (
          <label key={k} className="check">
            <input type="checkbox" checked={now[k]} onChange={() => put({ [k]: !now[k] })} />
            {name}
          </label>
        ))}
        {FORMS.map(f => (
          <label key={f.key} className="check" title={f.note}>
            <input
              type="checkbox"
              checked={now.forms.includes(f.key)}
              onChange={() =>
                put({
                  forms: FORMS.map(q => q.key).filter(q => (q === f.key) !== now.forms.includes(q)),
                })
              }
            />
            {f.name}
          </label>
        ))}
      </div>
    </details>
  );
}
/** What people here may believe about the beginning. */
function Stories({ rules, set }: { rules: MapConfig['myth']; set: (r: MapConfig['myth']) => void }) {
  const now = mythSettings(rules);
  const touched = Object.keys(rules ?? {}).length;
  const put = (c: Partial<MythSettings>) => set(cleanMyth({ ...now, ...c }));
  return (
    <details className="group">
      <summary>
        Gods and stories
        {touched > 0 && <em>{touched} changed</em>}
      </summary>
      <p>Each people explains its own country. These set how it goes about it.</p>
      <Choice
        name="How they tell it"
        value={now.tone}
        list={TONES.map(t => [t.key, t.name] as const)}
        set={v => put({ tone: v as MythSettings['tone'] })}
      />
      <Slide
        name="Gods in a family"
        words={`Up to ${now.gods}`}
        at={(now.gods - 1) / 8}
        step={1 / 8}
        set={t => put({ gods: 1 + Math.round(t * 8) })}
      />
      <Slide
        name="How alike the stories are"
        words={now.alike < 0.2 ? 'All different' : now.alike < 0.7 ? 'They borrow' : 'Much the same'}
        at={now.alike}
        set={t => put({ alike: +t.toFixed(2) })}
      />
      <div className="allow">
        <label className="check">
          <input type="checkbox" checked={now.deeds} onChange={() => put({ deeds: !now.deeds })} />
          What really happened gets into the stories
        </label>
      </div>
      <p>Ways a world can have been made</p>
      <div className="allow">
        {(Object.keys(MAKINGS) as Making[]).map(k => (
          <label key={k} className="check">
            <input
              type="checkbox"
              checked={!now.without.includes(k)}
              onChange={() =>
                put({
                  without: now.without.includes(k) ? now.without.filter(q => q !== k) : [...now.without, k],
                })
              }
            />
            {MAKINGS[k]}
          </label>
        ))}
      </div>
    </details>
  );
}
/** The seven laws of the sandbox, here as they stand in the first year. */
function Nature({ laws, set }: { laws: number[]; set: (l: number[]) => void }) {
  const touched = laws.filter(v => v !== 3).length;
  return (
    <details className="group">
      <summary>
        Laws of nature
        {touched > 0 && <em>{touched} changed</em>}
      </summary>
      <Choice
        name="Start from"
        value={WORLDS.find(q => q.set.every((v, i) => v === laws[i]))?.key ?? ''}
        list={[['', 'Your own'], ...WORLDS.map(q => [q.key, q.name] as const)]}
        set={v => set([...(WORLDS.find(q => q.key === v)?.set ?? laws)])}
      />
      {KNOBS.map((k, i) => (
        <Slide
          key={k.name}
          name={k.name}
          note={laws[i] < 3 ? k.low : laws[i] > 3 ? k.high : undefined}
          words={LEVELS[laws[i]]}
          at={laws[i] / 6}
          step={1 / 6}
          set={t => set(laws.map((v, j) => (j === i ? Math.round(t * 6) : v)))}
        />
      ))}
    </details>
  );
}
type Kept = { name: string; cfg: MapConfig };
/** Ready-made worlds, a random one, and the player's own. */
function Recipes({ cfg, set }: { cfg: MapConfig; set: (c: MapConfig) => void }) {
  const [mine, setMine] = useState(() => recall<Kept[]>('recipes', []));
  const [name, setName] = useState('');
  const keep = (l: Kept[]) => {
    setMine(l);
    remember('recipes', l);
  };
  const base = { seed: cfg.seed, w: cfg.w, h: cfg.h, off: cfg.off };
  return (
    <div className="recipes">
      <div className="rowbtn">
        <button className="strong" onClick={() => set({ ...cfg, make: surprise() })}>
          Surprise me
        </button>
        <button onClick={() => set({ ...cfg, make: undefined })} disabled={!cfg.make}>
          Everything as usual
        </button>
      </div>
      <label>
        Start from a ready-made world
        <select
          value=""
          onChange={x => {
            const [from, i] = x.target.value.split(' ');
            if (from === 'mine') set({ ...mine[+i].cfg });
            const r = from === 'made' ? RECIPES[+i] : null;
            if (!r) return;
            const nature = r.nature === undefined ? cfg.nature : r.nature || undefined;
            const shape = r.shape ?? (cfg.shape === 'earth' ? 'continents' : cfg.shape);
            set({
              ...base,
              shape,
              land: r.land ?? 0.38,
              nature,
              drawn: cfg.drawn,
              make: r.make,
              age: r.age,
              rules: r.rules,
            });
          }}
        >
          <option value="">Choose one</option>
          {mine.length > 0 && (
            <optgroup label="Yours">
              {mine.map((q, i) => (
                <option key={q.name} value={`mine ${i}`}>
                  {q.name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Ready made">
            {RECIPES.map((r, i) => (
              <option key={r.name} value={`made ${i}`}>
                {r.name}. {r.note}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <form
        className="seed"
        onSubmit={ev => {
          ev.preventDefault();
          const n = name.trim();
          if (!n) return;
          keep([{ name: n, cfg }, ...mine.filter(q => q.name !== n)].slice(0, 30));
          setName('');
        }}
      >
        <input
          aria-label="Name for these settings"
          placeholder="Name these settings to keep them"
          value={name}
          maxLength={40}
          onChange={x => setName(x.target.value)}
        />
        <button disabled={!name.trim()}>Keep</button>
      </form>
    </div>
  );
}
function Meanings({ cfg }: { cfg: MapConfig }) {
  const list = useMemo(() => meanings(cfg), [cfg]);
  if (!list.length) return null;
  return (
    <ul className="meanings">
      {list.map(s => (
        <li key={s}>{s}.</li>
      ))}
    </ul>
  );
}
/** What the land turned out to be, counted off the map that is on show. */
function Facts() {
  const e = useEngine();
  const m = e.m;
  if (!m || e.progress) return <p className="landfacts">{PAGE.raising}</p>;
  const cells = m.land.length;
  let land = 0;
  let good = 0;
  for (let i = 0; i < cells; i++) {
    if (!m.land[i]) continue;
    land++;
    if (m.fert[i] > 0.3) good++;
  }
  const share = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`;
  return (
    <p className="landfacts">
      {share(land, cells)} land. A farmer could live on {share(good, land)} of it.
    </p>
  );
}
