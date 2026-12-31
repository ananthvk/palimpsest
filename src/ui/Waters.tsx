// The page of a sea, a strait, a bay, a lake or a river, and the waters a town lies on.
import type { WaterD, watersBy } from '../game/waters';
import type { waysAt } from '../game/crossings';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { cap, millions } from './text';

export function WaterPage({ s }: { s: Sel }) {
  const d = useAnswer<WaterD>('water', s.id, 1);
  if (!d) return <p>Only water.</p>;
  return (
    <div className="case">
      <h2>{d.name}</h2>
      {d.facts.map(f => (
        <p key={f}>{f}.</p>
      ))}
      {d.called.length > 0 && (
        <div>
          <h3>{d.called.length > 1 ? 'What they call it' : 'The name'}</h3>
          {d.called.map(c => (
            <p key={c.who}>
              <Rich s={`${cap(c.who)} say ${c.name}${c.means ? `, the ${c.means}` : ''}: ${c.why}`} />.
            </p>
          ))}
        </div>
      )}
      {d.realms.length > 0 && (
        <div>
          <h3>Who holds the shore</h3>
          <p>
            <Rich s={cap(d.realms.join(', '))} />.
          </p>
        </div>
      )}
      {d.towns.length > 0 && (
        <div>
          <h3>Towns on it</h3>
          {d.towns.map(t => (
            <p key={t.cell}>
              <Rich s={t.name} />, {millions(t.pop)}
            </p>
          ))}
        </div>
      )}
      {d.near.length > 0 && (
        <div>
          <h3>Waters that join it</h3>
          <p>
            <Rich s={d.near.join(', ')} />.
          </p>
        </div>
      )}
    </div>
  );
}
function Here({ cell }: { cell: number }) {
  const d = useAnswer<ReturnType<typeof watersBy>>('watersBy', cell, 1);
  const ways = useAnswer<ReturnType<typeof waysAt>>('gettingHere', cell, 1);
  return (
    <>
      {!!d?.length && (
        <div>
          <h3>By the water</h3>
          <p>
            <Rich s={d.join(', ')} />.
          </p>
        </div>
      )}
      {!!ways?.length && (
        <div>
          <h3>Getting here</h3>
          {ways.map(s => (
            <p key={s}>
              <Rich s={s} />.
            </p>
          ))}
        </div>
      )}
    </>
  );
}
export const PlaceWaters = ({ id }: { id: number }) => <Here cell={id} />;
export const TownWaters = ({ id }: { id: number }) => <Here cell={E.cities.get(id)?.cell ?? -1} />;
