// Who can do what, who taught them, and what died with whom.
import { END } from '../sim/words/endings';
import type { CraftsD, HandD, LearningD, MasterD, SchoolingD } from '../game/learning';
import type { Ev } from '../sim/types';
import { figure } from '../render/figure';
import { useEngine, type Sel } from './engine';
import { useAnswer } from './extra';
import { Lines } from './Event';
import { Bar, Rich } from './Inspector';
import { Plate } from './Plate';
import { FollowButton } from './Lives';
import { cap } from './text';
import './css/learning.css';

const RANK = [
  'still learning',
  'able',
  'good',
  'very good',
  'known far away',
  'the kind that comes once in an age',
];
const rank = (v: number) => RANK[v < 0.3 ? 0 : v < 0.5 ? 1 : v < 0.7 ? 2 : v < 0.95 ? 3 : v < 1.2 ? 4 : 5];
const Hand = ({ d }: { d: HandD }) => (
  <>
    <Rich s={d.name} />, {d.craft} in <Rich s={d.town} />
    <small>
      . {cap(rank(d.skill))}
      {d.died ? `, died in ${d.died}` : ''}
    </small>
  </>
);
function Teaching({ d, users }: { d: SchoolingD; users?: boolean }) {
  return (
    <article className="teaching">
      <h4>{cap(d.name)}</h4>
      <p>
        The young are taught {d.parts.who}, {d.parts.where}, and learn {d.parts.means}. To be called a master
        takes {d.parts.proof}. The price is {d.parts.price}.
      </p>
      <Bar n="Loses little" v={(d.good.keeps - 0.6) / 0.48} />
      <Bar n="Reaches many" v={d.good.wide / 1.2} />
      <Bar n="Tells secrets" v={d.good.tells} />
      <Bar n="Takes strangers" v={d.good.open} />
      <Bar n="Finds new things" v={d.good.fresh / 0.6} />
      <p className="quiet">
        Among the <Rich s={d.people} /> since {d.y}. {d.from && `${d.from}. `}
        {d.made === 1 ? 'One master' : `${d.made || 'No'} masters`} so far.
        {users && d.users.length > 1 && (
          <>
            {' '}
            Used today by the <Rich s={d.users.slice(0, 6).join(', ')} />.
          </>
        )}
      </p>
    </article>
  );
}
/** Old masters drop out of the records. What the chronicle said about them is still there to read. */
function Forgotten({ id, told }: { id: number; told: Ev[] }) {
  const name = new RegExp(`\\[\\[m${id}\\|([^\\]]+)`).exec(told[0]?.s ?? '')?.[1];
  if (!name) return <p>Nothing is written down about this master.</p>;
  return (
    <div className="masterpage">
      <header>
        <h2>{name}</h2>
        <p>Little is kept about this master now. This is what the chronicle says.</p>
      </header>
      <Lines list={told} />
    </div>
  );
}
export function MasterPage({ s }: { s: Sel }) {
  const e = useEngine();
  const d = useAnswer<MasterD>('masterPage', s.id, 5);
  const told = e.evs.filter(x => x.s.includes(`[[m${s.id}|`));
  if (!d) return <Forgotten id={s.id} told={told} />;
  const name = /\|([^\]]+)/.exec(d.name)![1];
  return (
    <div className="masterpage">
      <header>
        <h2>
          {name}
          {d.house && d.house !== name ? `, of the house of ${d.house}` : ''}
        </h2>
        <p>
          {cap(d.craft)} of the <Rich s={d.people} />, born in year {d.born}
          {d.died ? `, died in ${d.died} ${d.how === END.oldAge ? 'of old age' : d.how}` : ''}.{' '}
          {d.died ? 'Worked' : 'Works'} in <Rich s={d.town} />.
        </p>
      </header>
      {d.sitter && (
        <Plate id={`m${s.id}`} w={180} h={200} label={name} draw={g => figure(g, d.sitter!, 90, 188, 150)} />
      )}
      {!d.died && <FollowButton who={`master:${s.id}`} name={name} />}
      <Bar n="Skill" v={d.skill / 1.4} />
      <p>
        {cap(rank(d.skill))}, and {d.way}.
      </p>
      {d.secrets.length > 0 && (
        <section>
          <h3>Knows</h3>
          <ul>
            {d.secrets.map(x => (
              <li key={x.s}>
                {cap(x.s)}
                {x.alone && !d.died ? ', and is the only one alive who does' : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3>The line</h3>
        <ol className="line">
          {d.gap > 0 && (
            <li>{d.gap === 1 ? 'One teacher' : `${d.gap} teachers`} before, whose names are gone</li>
          )}
          {d.line.map(x => (
            <li key={x.id}>
              <Hand d={x} />
            </li>
          ))}
          <li>
            <b>{name}</b>
            {d.nth === 1 ? ', who began it' : `, number ${d.nth} in the line`}
          </li>
        </ol>
        {d.pupils.length > 0 ? (
          <>
            <h4>Pupils</h4>
            <ul>
              {d.pupils.map(x => (
                <li key={x.id}>
                  <Hand d={x} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            {d.taught
              ? 'Had pupils, whose names are gone.'
              : d.died
                ? 'Had no pupils.'
                : 'Has no pupils yet.'}
          </p>
        )}
      </section>
      {told.length > 0 && <Lines list={told} />}
    </div>
  );
}
export function PeopleLearn({ id }: { id: number }) {
  const d = useAnswer<CraftsD>('craftsOf', id, 5);
  if (!d || (!d.way && !d.crafts.length)) return null;
  return (
    <section>
      <h3>What they can do, and who teaches it</h3>
      <dl className="crafts">
        {d.crafts.map(x => (
          <div key={x.name}>
            <dt>
              <Bar n={cap(x.name)} v={x.v} />
            </dt>
            <dd>{x.best ? <Hand d={x.best} /> : 'Nobody is left to teach it, and it is being forgotten'}</dd>
          </div>
        ))}
      </dl>
      {d.way && <Teaching d={d.way} />}
    </section>
  );
}
export function TownHands({ id }: { id: number }) {
  const d = useAnswer<HandD[]>('townHands', id, 5);
  if (!d?.length) return null;
  return (
    <section>
      <h3>Masters in the town</h3>
      <ul>
        {d.map(x => (
          <li key={x.id}>
            <Rich s={x.name} />, {x.craft}. <small>{cap(rank(x.skill))}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
export function LearningPage() {
  const d = useAnswer<LearningD>('learningBook', 0, 5);
  if (!d?.alive) return <p>Nobody has pupils yet. Everybody learns everything from everybody.</p>;
  return (
    <div className="learningpage">
      <p>
        {d.alive} masters are alive. {d.parents} learned from a parent, {d.alone} from nobody, and the rest
        the way their people does it.
        {d.longest && (
          <>
            {' '}
            The longest line reaches <Rich s={d.longest.name} />, number {d.longest.nth} since somebody began
            it.
          </>
        )}
      </p>
      <div className="twocol">
        <section>
          <h3>The best alive</h3>
          <ul>
            {d.best.map(x => (
              <li key={x.id}>
                <Hand d={x} />
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Lost with the last who knew</h3>
          {d.lost.length ? (
            <ul>
              {d.lost.map(x => (
                <li key={x.y + x.what}>
                  {cap(x.what)}.{' '}
                  <small>
                    {x.by} of the <Rich s={x.people} />, {x.y}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nothing yet.</p>
          )}
        </section>
      </div>
      <h3>How the peoples teach</h3>
      <div className="teachings">
        {d.ways.map(x => (
          <Teaching key={x.id} d={x} users />
        ))}
      </div>
    </div>
  );
}
