// The family behind a crown, drawn as a small tree, and how a people marries.
import { RULES } from '../sim/rules/list';
import type { FamilyD, KinD } from '../game/family';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { followThem } from './Lives';
import './css/family.css';

const Who = ({ k }: { k: KinD }) => (
  <div className={`kin ${k.kind}${k.died ? ' dead' : ''}`}>
    {k.tie ? (
      <button title={`Follow the life of ${k.name}`} onClick={() => followThem(k.tie!)}>
        {k.name}
      </button>
    ) : (
      <b>{k.name}</b>
    )}
    <small>
      <Rich s={k.line} />
    </small>
  </div>
);
const Row = ({ all }: { all: KinD[] }) => (
  <div className="young">
    {all.map(k => (
      <Who key={k.id} k={k} />
    ))}
  </div>
);
export function RealmFamily({ id }: { id: number }) {
  const d = useAnswer<FamilyD>('family', id, 1);
  if (!d) return null;
  const empty = !d.mates.length && !d.others.length && !d.sibs.length;
  return (
    <section className="family">
      <h3>The family</h3>
      {d.regent && <p>{d.regent}.</p>}
      {empty && <p>{d.ruler} is not married, and there is nobody else of the blood at court.</p>}
      {d.mates.map(m => (
        <div className="match" key={m.id}>
          <Who k={m} />
          {m.kids.length > 0 && <Row all={m.kids} />}
        </div>
      ))}
      {d.others.length > 0 && (
        <div className="match">
          <p>Children by others</p>
          <Row all={d.others} />
        </div>
      )}
      {d.sibs.length > 0 && (
        <details>
          <summary>
            {d.sibs.length > 1 ? `${d.sibs.length} brothers and sisters` : 'One brother or sister'} of{' '}
            {d.ruler}
          </summary>
          <Row all={d.sibs} />
        </details>
      )}
      <p>{d.heirs}.</p>
      {d.log.length > 1 && (
        <details>
          <summary>What has happened in the house</summary>
          <ul className="houselog">
            {d.log.map(([y, s], i) => (
              <li key={i}>
                <time>{y}</time>
                <span>
                  <Rich s={s} />
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
export function PeopleMarry({ id }: { id: number }) {
  const d = useAnswer<{ says: string[]; was: string[] }>('marriage', id, 10);
  if (!d) return null;
  return (
    <section>
      <h3>{RULES.family.name}</h3>
      {d.says.map(s => (
        <p key={s}>{s}.</p>
      ))}
      {d.was.length > 0 && <p className="quiet">Before that: {d.was.join('; ')}.</p>}
    </section>
  );
}
