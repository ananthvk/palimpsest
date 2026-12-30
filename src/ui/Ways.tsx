// How a people lives, on its own page and on the page of a realm it rules: a picture of two of them at home, and why their
// clothes, houses and suppers are as they are.
import type { WaysD } from '../game/ways';
import { household } from '../render/household';
import { useAnswer } from './extra';
import { E } from './engine';
import { Plate } from './Plate';
import './css/ways.css';

function Scene({ d }: { d: WaysD }) {
  return (
    <Plate
      id={`ways${d.id}-${JSON.stringify(d.wear.man)}${d.home.walls}${d.home.floors}`}
      w={460}
      h={270}
      label={`A man and a woman of the ${d.name}, in front of a house`}
      draw={g => household(g, d, 460, 270)}
    />
  );
}
export function Ways({ id }: { id: number }) {
  const d = useAnswer<WaysD>('ways', id, 5);
  if (!d) return null;
  return (
    <section className="ways">
      <h3>How they live</h3>
      <Scene d={d} />
      <h4>Clothes</h4>
      <p>{d.wear.why.join('. ')}.</p>
      <h4>Houses in the country</h4>
      <p>{d.home.why.join('. ')}.</p>
      <h4>At the table</h4>
      <dl>
        {d.table.dishes.map(x => (
          <div key={x.name}>
            <dt>{x.name}</dt>
            <dd>{x.what[0].toUpperCase() + x.what.slice(1)}</dd>
          </div>
        ))}
      </dl>
      <p>{d.table.why.join('. ')}.</p>
    </section>
  );
}
/** On the page of a realm: the people who rule it, in this year's clothes. */
export function RealmDress({ id }: { id: number }) {
  const cul = E.pols.get(id)?.cul ?? 0;
  const d = useAnswer<WaysD>('ways', cul, 5);
  if (!d || !cul) return null;
  return (
    <section className="ways">
      <h3>What people look like here</h3>
      <Scene d={d} />
      <p>{d.wear.why[0]}.</p>
    </section>
  );
}
