// How people build: the styles of the world with a picture of each, and what a town or a people makes of them.
import type { BuildingD, StyleD, TownBuildD } from '../game/building';
import { sample } from '../render/city/sample';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { Plate } from './Plate';
import { cap } from './text';
import './css/building.css';

const Picture = ({ s, w = 300 }: { s: StyleD; w?: number }) => (
  <Plate
    id={`style${s.id}${s.look.stuff}`}
    w={w}
    h={Math.round(w * 0.66)}
    label={`Houses in the ${s.name} style`}
    draw={g => sample(g, s.look, w, Math.round(w * 0.66), s.dry)}
  />
);
const towns = (n: number) => (n === 1 ? 'one town' : `${n} towns`);
export function BuildingPage() {
  const d = useAnswer<BuildingD>('building', 0, 5);
  if (!d) return null;
  return (
    <div className="styles">
      <p>
        Towns are made of {d.stuff.map((s, i) => `${i ? ', ' : ''}${s.name} (${s.towns})`)}. {d.gone} ways of
        building have been forgotten.
      </p>
      <div className="stylegrid">
        {d.styles.map(s => (
          <article key={s.id} className={s.died ? 'lostway' : ''}>
            <Picture s={s} />
            <h3>{s.name}</h3>
            <p>{s.looks}.</p>
            <p className="quiet">
              By the <Rich s={s.people} />, in <Rich s={s.city} />, {s.y}.{' '}
              {s.died
                ? `Nobody has lived in it since ${s.died}. Once it had ${towns(s.most)}.`
                : `${cap(towns(s.towns))}.`}
              {s.from.length > 0 && ` It came out of ${s.from.join(' and ')}.`}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
export function PeopleBuild({ id }: { id: number }) {
  const s = useAnswer<StyleD>('peopleBuild', id, 10);
  if (!s) return null;
  return (
    <section>
      <h3>How they build</h3>
      <Picture s={s} />
      <p>
        The {s.name} style, since {s.y}. {s.looks}. <Rich s={s.why} />.
      </p>
      {s.led.length > 0 && <p>Out of it came {s.led.slice(0, 6).join(', ')}.</p>}
    </section>
  );
}
export function TownBuild({ id }: { id: number }) {
  const d = useAnswer<TownBuildD>('townBuild', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>What it is built of</h3>
      <p>
        {cap(d.now)}, in the {d.style.name} style. {d.says}. Most houses stand since {d.since}.
        {d.fires > 0 && ` It has burned ${d.fires === 1 ? 'once' : `${d.fires} times`} by its own candles.`}
      </p>
      {d.log.length > 1 && (
        <details>
          <summary>How it was built before</summary>
          <ul>
            {d.log.slice(0, -1).map(x => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
