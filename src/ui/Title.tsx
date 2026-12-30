// The first page: what kind of world, and how to play it.
import { NATURES, type NatureKind } from '../sim/nature';
import { OFF } from '../sim/kinds';
import { startTrial } from './Trial';
import { results, today, trialOf } from '../game/trial';
import { showSettings } from './Settings';
import { useState } from 'react';
import { E, SHAPES, SIZES, makeSave, store, useEngine } from './engine';
import { millions } from './text';
import { DEEDS, done } from './deeds';
import { WORLDS } from '../sim/laws';
import type { Shape } from '../sim/terrain';
import type { Mode, Save } from '../protocol';

/** How strong and how clever the rival gods are. Clever ones think with minds from sim/minds.ts. */
const RIVALS: Record<string, { name: string; hard: number; wise?: boolean }> = {
  gentle: { name: 'Gentle', hard: 0.8 },
  fair: { name: 'Fair', hard: 1.1 },
  clever: { name: 'Clever', hard: 0.9, wise: true },
  cruel: { name: 'Cruel', hard: 1.5 },
  both: { name: 'Clever and cruel', hard: 1.6, wise: true },
};
export function Title() {
  const e = useEngine();
  const [seed, setSeed] = useState(() => String(Math.floor(Math.random() * 1e6)));
  const [shape, setShape] = useState<Shape>('continents');
  const [size, setSize] = useState(1);
  const [from, setFrom] = useState(400);
  const [hard, setHard] = useState('fair');
  const [laws, setLaws] = useState('nature');
  const [load, setLoad] = useState(false);
  const [nature, setNature] = useState<'' | NatureKind>('');
  const [off, setOff] = useState(0);
  const all = store.all();
  const [last] = useState(() => store.last());
  const num = () => {
    const n = Number(seed);
    if (Number.isFinite(n) && seed.trim()) return Math.abs(Math.floor(n)) >>> 0;
    let h = 7;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h;
  };
  const fresh = (mode: Mode) => {
    const s = makeSave(
      num(),
      shape,
      mode === 'sandbox' ? size : Math.min(1, size),
      mode,
      0.38,
      mode === 'sandbox' ? from : 0,
    );
    if (nature) s.cfg.nature = nature;
    if (off) s.cfg.off = off;
    return s;
  };
  const go = (mode: Mode, s?: Save) =>
    E.start(
      s ?? {
        ...fresh(mode),
        ...(mode === 'pantheon' ? { hard: RIVALS[hard].hard, wise: RIVALS[hard].wise } : {}),
        acts:
          mode === 'sandbox'
            ? WORLDS.find(q => q.key === laws)!.set.flatMap((v, i) =>
                v === 3 ? [] : [{ y: 1, k: 'law' as const, c: i * 10 + v }],
              )
            : [],
      },
      'play',
    );
  return (
    <main className="title">
      <div className="card">
        <h1>Elsewhen</h1>
        <p className="lede">
          A world that writes its own history. Peoples wander, tongues drift apart, prophets quarrel and
          kingdoms rise out of a few simple laws. Watch, or meddle.
        </p>
        <div className="natures" role="radiogroup" aria-label="What kind of world">
          {NATURES.map(n => (
            <button
              key={n.key}
              role="radio"
              aria-checked={nature === n.key}
              onClick={() => {
                setNature(n.key);
                const s = makeSave(num(), shape, 0, 'sandbox');
                if (n.key) s.cfg.nature = n.key;
                E.start(s, 'title');
              }}
            >
              {n.name}
            </button>
          ))}
          <p>{NATURES.find(n => n.key === nature)!.note}</p>
        </div>
        <div className="starts">
          <button className="big wide" onClick={() => go('pantheon')}>
            <b>Pantheon</b>
            <span>
              Four gods, one world. Choose a people, live on their worship, and win three in five souls before
              your rivals do.
            </span>
          </button>
          <button className="big" onClick={() => go('sandbox')}>
            <b>Sandbox</b>
            <span>Every power, no price. Rewind time and try again.</span>
          </button>
          <button className="big alt" onClick={() => go('oracle')}>
            <b>The Oracle</b>
            <span>
              Speak prophecies, then bend history until they come true.{' '}
              {store.best() > 0 ? `Your best is ${store.best()} renown.` : 'Eight chapters, three candles.'}
            </span>
          </button>
        </div>
        <p className="more">
          {last && (
            <button className="strong" onClick={() => go(last.mode, last)}>
              Continue year {last.year}
              {last.mode === 'oracle' && last.game ? `, Oracle chapter ${last.game.chapter}` : ''}
              {last.mode === 'pantheon' && last.pick ? ` as ${last.pick[1] || 'a god'}` : ''}
            </button>
          )}
          <button className="daily" onClick={() => startTrial()}>
            Today's challenge: {trialOf(today()).goal.name.replace(/^(The|A) /, x => x.toLowerCase())}
            {results()[today()] !== undefined ? `, done in ${results()[today()]}` : ''}
          </button>
          {all.length > 0 && (
            <button onClick={() => setLoad(!load)} aria-expanded={load}>
              Open a saved world
            </button>
          )}
          {done().length > 0 && (
            <span className="tally">
              {done().length} of {DEEDS.length} deeds done
            </span>
          )}
        </p>
        <fieldset>
          <legend>The world</legend>
          <label>
            Seed
            <span className="seed">
              <input value={seed} maxLength={24} onChange={x => setSeed(x.target.value)} />
              <button onClick={() => setSeed(String(Math.floor(Math.random() * 1e6)))}>Reroll</button>
            </span>
          </label>
          <label>
            Shape
            <select value={shape} onChange={x => setShape(x.target.value as Shape)}>
              {SHAPES.map(s => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Size
            <select value={size} onChange={x => setSize(+x.target.value)}>
              {SIZES.map((s, i) => (
                <option key={s.key} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sandbox begins
            <select value={from} onChange={x => setFrom(+x.target.value)}>
              <option value={0}>At the first fields</option>
              <option value={400}>With the first kingdoms</option>
              <option value={1000}>In an age of many realms</option>
            </select>
          </label>
          <label>
            Sandbox laws
            <select value={laws} onChange={x => setLaws(x.target.value)}>
              {WORLDS.map(q => (
                <option key={q.key} value={q.key}>
                  {q.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Rival gods
            <select value={hard} onChange={x => setHard(x.target.value)}>
              {Object.entries(RIVALS).map(([k, r]) => (
                <option key={k} value={k}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        <div className="allow">
          {(
            [
              [OFF.still, 'Some peoples stand still', 'Off, everyone keeps moving'],
              [OFF.loss, 'Knowledge can be lost', 'Off, nothing learned is forgotten'],
              [OFF.soil, 'Land wears out', 'Off, fields last for ever and few towns are abandoned'],
              [OFF.luck, 'Discovery takes luck', 'Off, ideas come when enough minds have worked at them'],
            ] as const
          ).map(([b, n, t]) => (
            <label key={b} className="check" title={t}>
              <input type="checkbox" checked={!(off & b)} onChange={() => setOff(off ^ b)} />
              {n}
            </label>
          ))}
        </div>
        <p className="more">
          <button onClick={() => showSettings(true)}>Settings</button>
          <a href="https://github.com/ananthvk/palimpsest">Source code</a>
        </p>
        {load && (
          <ul className="saves">
            {all.map(s => (
              <li key={s.name}>
                <button onClick={() => go(s.mode, s)}>{s.name}</button>
                <button
                  onClick={() => {
                    store.drop(s.name!);
                    setLoad(false);
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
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
