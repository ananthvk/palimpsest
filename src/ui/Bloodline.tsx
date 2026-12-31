// What runs in a family, and how much of it is left.
import type { LineD } from '../game/bloodline';
import { useEngine, type Sel } from './engine';
import { useAnswer } from './extra';
import { Lines } from './Event';
import { Bar, Rich } from './Inspector';
import { cap } from './text';

const Gifts = ({ d }: { d: LineD }) => (
  <>
    {d.gifts.map(g => (
      <p key={g.says}>
        {cap(g.says)}, those who have enough of it. {cap(g.mark)}.
      </p>
    ))}
    {d.gifts.length > 0 && <Bar n="Left of it today" v={d.strong} />}
  </>
);
export function LinePage({ s }: { s: Sel }) {
  const e = useEngine();
  const d = useAnswer<LineD>('linePage', s.id, 5);
  if (!d) return <p>No such family is known yet.</p>;
  const told = e.evs.filter(x => x.s.includes(`[[h${s.id}|`));
  return (
    <>
      <header>
        <h2>{d.house}</h2>
        <p>
          A bloodline since {d.y}. <Rich s={d.how} />.
        </p>
      </header>
      <Gifts d={d} />
      <p>{d.died ? `It ended in ${d.died}, or nobody noticed it any more.` : <Rich s={`${d.where}.`} />}</p>
      {d.met.length > 0 && (
        <p>
          It has mixed with <Rich s={d.met.join(', ')} />.
        </p>
      )}
      <section>
        <h3>The heirs</h3>
        {d.heirs.map(h => (
          <div key={`${h.y}${h.name}`}>
            {d.claim ? h.name : <Bar n={h.name} v={h.v} />}
            <small>
              {d.claim && ', '}
              {h.y}
              {h.rules && (
                <>
                  , ruled <Rich s={h.rules} />
                </>
              )}
            </small>
          </div>
        ))}
      </section>
      {told.length > 0 && <Lines list={told} />}
    </>
  );
}
export function RealmBlood({ id }: { id: number }) {
  const d = useAnswer<LineD>('realmBlood', id, 2);
  if (!d) return null;
  return (
    <section>
      <h3>What runs in the family</h3>
      <p>
        <Rich s={`[[h${d.id}|${d.house}]]: ${d.how}.`} />
      </p>
      <Gifts d={d} />
    </section>
  );
}
