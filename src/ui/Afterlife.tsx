// The dead and the spirits: a tab that counts every soul and says where they are, a page for each spirit, and what the
// army of a realm is made of.
import type { DeadBook, HostD, ReturnedD, SpiritD } from '../game/afterlife';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import { cap } from './text';
import './css/family.css';

const Log = ({ log }: { log: [number, string][] }) => (
  <ul className="houselog">
    {log.map(([y, t], i) => (
      <li key={i}>
        <time>{y}</time>
        <span>
          <Rich s={t} />
        </span>
      </li>
    ))}
  </ul>
);
const Spirits = ({ list }: { list: DeadBook['spirits'] }) => (
  <ul>
    {list.map(s => (
      <li key={s.id}>
        <button onClick={() => E.select({ kind: 'spirit', id: s.id })}>{s.name}</button>
        <span>
          <Rich s={cap(s.says)} />.
        </span>
      </li>
    ))}
  </ul>
);
const Haunts = ({ list }: { list: DeadBook['haunts'] }) => (
  <>
    {list.map(h => (
      <details key={h.id}>
        <summary>{cap(h.name)}</summary>
        <p>
          <Rich s={h.says} />. {h.now}.
        </p>
        <p>What lets them go: {h.rest}.</p>
        <Log log={h.log} />
      </details>
    ))}
  </>
);
const Binders = ({ list }: { list: DeadBook['binders'] }) => (
  <>
    {list.map(b => (
      <details key={b.id}>
        <summary>{b.name}</summary>
        <p>
          <Rich s={cap(b.says)} />.
        </p>
        {b.hidden && (
          <p>
            <Rich s={b.hidden} />.
          </p>
        )}
        <Log log={b.log} />
      </details>
    ))}
  </>
);
export function DeadPage() {
  const d = useAnswer<DeadBook>('dead', 0, 5);
  if (!d) return <p>Nobody has died yet, or souls are switched off among the laws of this world.</p>;
  return (
    <div className="gangs">
      <section>
        <h3>Where everybody is</h3>
        <p>
          There are {d.all} souls. Who dies goes somewhere, and after a while is born again. A new soul only grows
          when nobody is waiting.
        </p>
        <div className="tally">
          {d.count.map(c => (
            <Bar key={c.name} n={`${c.name}: ${c.n}`} v={c.v} />
          ))}
        </div>
      </section>
      {d.spirits.length > 0 && (
        <section>
          <h3>Spirits that are awake</h3>
          <Spirits list={d.spirits} />
        </section>
      )}
      {d.binders.length > 0 && (
        <section>
          <h3>Those who put the dead to work</h3>
          <Binders list={d.binders} />
        </section>
      )}
      {d.haunts.length > 0 && (
        <section>
          <h3>Those who stayed</h3>
          <Haunts list={d.haunts} />
        </section>
      )}
      {d.lands.length > 0 && (
        <section>
          <h3>Where the dead go</h3>
          {d.lands.map(l => (
            <details key={l.name} open={l.real}>
              <summary>
                <Rich s={l.name} />
              </summary>
              <p>{l.says.join('. ')}.</p>
              <p>{l.souls}.</p>
            </details>
          ))}
          {d.fell.length > 0 && (
            <p>
              Places that came apart when their god was gone: <Rich s={d.fell.join('; ')} />.
            </p>
          )}
        </section>
      )}
      {(d.past.length > 0 || d.rested.length > 0 || d.asleep.length > 0) && (
        <section>
          <h3>Over</h3>
          <Binders list={d.past} />
          <Haunts list={d.rested} />
          <Spirits list={d.asleep} />
        </section>
      )}
    </div>
  );
}
export function SpiritPage({ s }: { s: Sel }) {
  const d = useAnswer<SpiritD>('spirit', s.id, 1);
  if (!d) return <p>Whatever it was, it does not answer.</p>;
  return (
    <>
      <header>
        <h2>{d.name}</h2>
        <p>
          <Rich s={cap(d.says)} />.
        </p>
      </header>
      <p>{d.seen.join('. ')}.</p>
      {!d.gone && (
        <>
          <Bar n="How strong it is" v={d.might} />
          <Bar n="How kind it is" v={d.heart} />
        </>
      )}
      <section>
        <h3>Contracts</h3>
        {d.pact ? (
          <p>
            <Rich s={d.pact} />.
          </p>
        ) : (
          <p>
            {d.gone ? 'Nobody can ask it now' : 'It is free'}. It has signed {d.signed || 'none'} so far. What it can
            give: {d.gives.join('; ')}.
          </p>
        )}
      </section>
      <section>
        <h3>What is told of it</h3>
        <Log log={d.log} />
      </section>
    </>
  );
}
/** What the army of a realm is made of, where it is more than people with weapons. */
export function RealmHost({ id }: { id: number }) {
  const d = useAnswer<HostD>('madeOf', id, 3);
  if (!d || (d.plain && !d.pacts.length)) return null;
  return (
    <section>
      <h3>What its army is made of</h3>
      {d.parts.map(p => (
        <div key={p.name} className="turf">
          <Bar n={cap(p.name)} v={p.v} />
          {p.beats.length > 0 && <small>Good against {p.beats.join(', ')}.</small>}
        </div>
      ))}
      {d.pacts.map(p => (
        <p key={p}>
          Contract with <Rich s={p} />.
        </p>
      ))}
    </section>
  );
}
/** On the page of a ruler: who they were before this life, and who they were in the next one. */
export function Returned({ id, nth }: { id: number; nth: number }) {
  const d = useAnswer<ReturnedD>('returned', id * 4096 + nth, 5);
  if (!d) return null;
  return (
    <section>
      <h3>Not the only life</h3>
      {d.before && (
        <>
          <p>
            Before this one:{' '}
            <button className="link" onClick={() => E.select({ kind: 'ruler', id: d.before!.id })}>
              {d.before.name}
            </button>
            , who <Rich s={d.before.says} />.
          </p>
          <Log log={d.before.log} />
        </>
      )}
      {d.after && (
        <p>
          After this one: {d.after.name}, who <Rich s={d.after.says} />.
        </p>
      )}
    </section>
  );
}
