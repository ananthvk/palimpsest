// The regions of a large realm and how each of them feels about the capital.
import { upper } from '../sim/core';
import type { RegionD } from '../game/regions';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';

export function RealmRegions({ id }: { id: number }) {
  const list = useAnswer<RegionD[]>('realmRegions', id, 5);
  if (!list) return null;
  return (
    <section>
      <h3>Its regions</h3>
      <p>How much each part of the country would rather be a country.</p>
      {list.map((r, i) => (
        <div key={r.name}>
          <Rich
            s={`${r.name}, ${Math.max(1, Math.round(r.part * 100))}% of the land${r.free ? ', with rules of its own' : ''}`}
          />
          <Bar n="Wish to leave" v={r.pull} />
          {/* Regions often share a grievance. It is told once, under the first of them. */}
          {r.why && list.findIndex(q => q.why === r.why) === i && (
            <small>
              <Rich s={upper(`${r.why}.`)} />
            </small>
          )}
        </div>
      ))}
    </section>
  );
}
