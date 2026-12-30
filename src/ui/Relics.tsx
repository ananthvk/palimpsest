// Legendary things on the page: one thing with the words on it and its whole road, and shelves of them.
import type { RelicBook, RelicCard, RelicD } from '../game/relics';
import type { Script } from '../sim/letters';
import type { Read } from '../sim/relics/runes';
import { drawRelic } from '../render/relic';
import { E, useEngine, type Sel } from './engine';
import { useAnswer } from './extra';
import { Lines } from './Event';
import { Bar, Rich } from './Inspector';
import { Plate } from './Plate';
import { Written } from './Written';
import { cap } from './text';
import './css/relics.css';

const SIZE: [number, number] = [220, 270];
const Picture = ({ x }: { x: RelicCard }) => (
  <Plate
    id={`relic${x.id}-${x.shown.seed}`}
    w={SIZE[0]}
    h={SIZE[1]}
    label={`${x.name}: ${x.what}`}
    draw={g => drawRelic(g, x.shown, ...SIZE)}
  />
);
export function Shelf({ all }: { all: RelicCard[] }) {
  return (
    <div className="relics">
      {all.map(x => (
        <article key={x.id}>
          <button className="case" onClick={() => E.select({ kind: 'relic', id: x.id })}>
            <Picture x={x} />
            <b>{x.name}</b>
          </button>
          <small>
            {x.what}, {x.y}. <Rich s={cap(x.where)} />
          </small>
        </article>
      ))}
    </div>
  );
}
const known = (v: number) =>
  v > 0.85
    ? 'There are songs about it, and at least one is about something it never did'
    : v > 0.6
      ? 'Its name is known in countries that never saw it'
      : v > 0.35
        ? 'Soldiers and smiths know its name'
        : 'Few people outside know that it exists';
/** A text as it stands on the thing, as it sounds, what it says, and word by word. */
export function Words({ r, script }: { r: Read; script?: Script }) {
  return (
    <>
      {script ? (
        <Written s={script} text={r.text} size={30} wide={16} label={r.text} />
      ) : (
        <p className="quiet">Its people had no letters. The words were said over it, and are remembered.</p>
      )}
      <p>
        <i>{cap(r.text)}.</i> “{r.says}.”
      </p>
      <table className="gloss">
        <tbody>
          <tr>
            {r.words.map(([a], i) => (
              <td key={i}>{a.toLowerCase()}</td>
            ))}
          </tr>
          <tr>
            {r.words.map(([, b], i) => (
              <td key={i}>{b}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </>
  );
}
export function RelicPage({ s }: { s: Sel }) {
  const e = useEngine();
  const d = useAnswer<RelicD>('relicPage', s.id, 5);
  if (!d) return <p>Nobody remembers this thing, or it has not been made yet.</p>;
  const told = e.evs.filter(x => x.s.includes(`[[i${s.id}|`));
  return (
    <div className="relicpage">
      <header>
        <h2>{d.name}</h2>
        <p>
          {d.what}, made in <Rich s={d.made} /> in {d.y}. The name means “{d.gloss}”.
        </p>
      </header>
      <Picture x={d} />
      <p>
        It is <Rich s={d.where} />
        {d.where === 'lost' ? '. Somebody will dig there one day' : ' now'}. {known(d.fame)}.
      </p>
      <section>
        <h3>What is written on it</h3>
        <Words r={d.runes} script={d.script} />
        <p>
          {d.runes.does
            ? `Here words have force, when the metal and the ground allow it. What these do: ${d.runes.does}.`
            : 'These are only words. People behave as if they were more, which is also a kind of force.'}
        </p>
      </section>
      <section>
        <h3>How it was made</h3>
        <p>
          By <Rich s={d.maker} />
          {d.taught ? (
            <>
              , who had learned from <Rich s={d.taught} />
            </>
          ) : (
            ''
          )}
          , for the <Rich s={d.people} />. The metal is {d.metal}. <Rich s={d.from} />.
          {d.gem && <Rich s={` ${d.gem}.`} />}
        </p>
        <Bar n="Workmanship" v={d.good} />
        <Bar n="Force of its words" v={d.force} />
        <Bar n="Fame" v={d.fame} />
      </section>
      <section>
        <h3>Its road</h3>
        <ol className="road">
          {d.told.map(([y, t], i) => (
            <li key={i}>
              <b>{y}</b>
              <span>
                <Rich s={t} />.
              </span>
            </li>
          ))}
        </ol>
      </section>
      {told.length > 0 && <Lines list={told} />}
    </div>
  );
}
/** What is kept somewhere. `where` is the place of the word in the list in game/relics.ts. */
function Kept({ id, where, title }: { id: number; where: number; title: string }) {
  const d = useAnswer<RelicCard[]>('relicsIn', id * 10 + where, 5);
  if (!d?.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <Shelf all={d.slice(0, 6)} />
    </section>
  );
}
export const RealmRelics = ({ id }: { id: number }) => (
  <Kept id={id} where={0} title="Legendary things in its hands" />
);
export const TownRelics = ({ id }: { id: number }) => (
  <Kept id={id} where={1} title="Legendary things kept here" />
);
export const BeastRelics = ({ id }: { id: number }) => <Kept id={id} where={3} title="What it is lying on" />;
export function RelicsPage() {
  const d = useAnswer<RelicBook>('relicBook', 0, 10);
  if (!d || (!d.all.length && !d.lost.length)) {
    return <p>No master has made anything yet that outlived the reason for making it.</p>;
  }
  return (
    <div>
      <p>
        {d.made === 1 ? 'One thing' : `${d.made} things`} in this world got a name of their own. Each was made
        by a master who is known, from metal of a known place, with words on it that say something.{' '}
        {d.words
          ? 'The ground hums here, so some of the words also do something.'
          : 'What the words do, they do in people.'}
      </p>
      <Shelf all={d.all} />
      {d.lost.length > 0 && (
        <>
          <h3>Lost</h3>
          <Shelf all={d.lost} />
        </>
      )}
    </div>
  );
}
