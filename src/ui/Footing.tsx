// Where people stand between gods and engines: a rope pulled from both ends.
import { RULES } from '../sim/rules/list';
import type { ClashD, FootingD } from '../game/footing';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/footing.css';

const Rope = ({ at }: { at: number }) => (
  <div className="rope" role="img" aria-label={`${Math.round(at * 100)} parts in a hundred towards engines`}>
    <span>Gods</span>
    <i>
      <b style={{ left: `${at * 100}%` }} />
    </i>
    <span>Engines</span>
  </div>
);
export function RealmFooting({ id }: { id: number }) {
  const d = useAnswer<FootingD>('footing', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>Between gods and engines</h3>
      <Rope at={d.at} />
      <p>{[d.says, ...d.why].join('. ')}.</p>
    </section>
  );
}
/** The same for the whole world, with what the two have done to each other. */
export function Clash() {
  const d = useAnswer<ClashD>('clash', 0, 5);
  if (!d) return null;
  return (
    <section className="clash">
      <h3>{RULES.engines.name}</h3>
      <p>
        Who knows how a thing is done needs no god to do it. Gods hear less where engines run, and engines are
        slower where gods watch.
      </p>
      <Rope at={d.at} />
      <ul>
        {d.realms.map(r => (
          <li key={r.name}>
            <span>
              <Rich s={r.name} />
            </span>
            <i>
              <b style={{ left: `${r.at * 100}%` }} title={r.says} />
            </i>
          </li>
        ))}
      </ul>
      {d.told.length > 0 && (
        <ul className="told">
          {d.told.map((x, k) => (
            <li key={k}>
              <time>{x.y}</time>
              <span>
                <Rich s={x.s} />.
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
