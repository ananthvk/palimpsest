// People outside the law: a page for each gang, the list of all of them, and who runs the streets of a town.
import { PAGE } from '../words/pages';
import type { GangCard, GangD, Underworld } from '../game/outlaws';
import { E, useEngine, type Sel } from './engine';
import { useAnswer } from './extra';
import { Lines } from './Event';
import { Bar, Rich } from './Inspector';
import { FollowButton } from './Lives';
import { cap } from './text';
import './css/family.css';

export function GangPage({ s }: { s: Sel }) {
  const e = useEngine();
  const d = useAnswer<GangD>('gang', s.id, 1);
  if (!d) return <p>Nobody by that name is known to the watch.</p>;
  const told = e.evs.filter(x => x.s.includes(`[[o${s.id}|`));
  return (
    <>
      <header>
        <h2>{cap(d.name)}</h2>
        <p>
          <Rich s={d.what} />. <Rich s={d.lives} />.
        </p>
      </header>
      {!d.died && (
        <>
          <p>
            {d.boss}, called {d.alias}, is <Rich s={d.who} />.
          </p>
          <FollowButton who={`boss:${s.id}`} name={d.boss} />
          <Bar n="How badly the law wants them" v={d.heat} />
        </>
      )}
      <section>
        <h3>What they live off</h3>
        {d.lines.map(l => (
          <p key={l.name}>
            {cap(l.name)}. {l.says}.
          </p>
        ))}
        {d.code && <p>{d.code}.</p>}
      </section>
      {!d.died && d.towns.length > 0 && (
        <section>
          <h3>Where they have a hand in things</h3>
          {d.towns.slice(0, 12).map(t => (
            <div key={t.town} className="turf">
              <Rich s={t.town} />
              <Bar n="Their share of the streets" v={t.v} />
            </div>
          ))}
        </section>
      )}
      {!d.died && d.bought.length > 0 && (
        <p>
          They pay officials of <Rich s={d.bought.join('; ')} />.
        </p>
      )}
      {!d.died && d.feud && (
        <p>
          They are at war with <Rich s={d.feud} />.
        </p>
      )}
      {d.past.length > 0 && (
        <section>
          <h3>Who ran it before</h3>
          {d.past.map(p => (
            <p key={`${p.name}${p.to}`}>
              {p.name}, until {p.to}, <Rich s={p.how} />.
            </p>
          ))}
        </section>
      )}
      <section>
        <h3>What is known</h3>
        <ul className="houselog">
          {d.log.map(([y, t], i) => (
            <li key={i}>
              <time>{y}</time>
              <span>
                <Rich s={t} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      {told.length > 0 && <Lines list={told} />}
    </>
  );
}
const Card = ({ g }: { g: GangCard }) => (
  <li>
    <button onClick={() => E.select({ kind: 'gang', id: g.id })}>{cap(g.name)}</button>
    <span>
      {g.what}. <Rich s={g.lives} />.
    </span>
  </li>
);
export function OutlawsPage() {
  const d = useAnswer<Underworld>('underworld', 0, 5);
  if (!d) return null;
  if (!d.now.length && !d.gone.length) {
    return (
      <p>
        Nobody has made a living from breaking the law yet. There has to be a law first, and something to
        take.
      </p>
    );
  }
  return (
    <div className="gangs">
      <section>
        <h3>At work today</h3>
        {d.now.length ? (
          <ul>
            {d.now.map(g => (
              <Card key={g.id} g={g} />
            ))}
          </ul>
        ) : (
          <p>Nobody, as far as the watch is willing to say.</p>
        )}
      </section>
      {d.gone.length > 0 && (
        <section>
          <h3>Remembered</h3>
          <ul>
            {d.gone.map(g => (
              <Card key={g.id} g={g} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
export function TownStreets({ id }: { id: number }) {
  const d = useAnswer<{ name: string; v: number; how: string }[]>('streets', id, 3);
  if (!d?.length) return null;
  return (
    <section>
      <h3>Who runs the streets</h3>
      {d.map(g => (
        <div key={g.name} className="turf">
          <Rich s={`${g.name}: ${g.how}`} />
          <Bar n="Their share" v={g.v} />
        </div>
      ))}
    </section>
  );
}
export function RealmShadows({ id }: { id: number }) {
  const d = useAnswer<string[]>('shadows', id, 3);
  if (!d?.length) return null;
  return (
    <section>
      <h3>{PAGE.outsideTheLaw}</h3>
      {d.map(s => (
        <p key={s}>
          <Rich s={cap(s)} />.
        </p>
      ))}
    </section>
  );
}
