// Rich and poor: a page in the encyclopedia, how uneven a town is, and who in a realm has banded together.
import { RULES } from '../sim/rules/list';
import type { BandD, ClassesD, TownClassesD } from '../game/classes';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import './css/flight.css';

const RED = '#a8324a';
const Gap = ({ gap }: { gap: number }) => (
  <Bar n="How far apart they live" v={gap} c={gap > 0.5 ? RED : '#2f7f79'} />
);
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
function One({ b, home }: { b: BandD; home?: boolean }) {
  const past = [b.won && `won ${times(b.won)}`, b.lost && `lost ${times(b.lost)}`]
    .filter(Boolean)
    .join(' and ');
  return (
    <li>
      <b>{b.name}</b>
      <span className="quiet">
        , {b.they}
        {!home && (
          <>
            {' '}
            of <Rich s={b.town} />
          </>
        )}
        , since {b.y}
      </span>
      {b.end ? (
        <p>{b.end}.</p>
      ) : (
        <>
          {b.out && (
            <p>
              <b>They have stopped working.</b> They want {b.out}.
            </p>
          )}
          <p>
            {b.head.split(',')[0]} speaks for them, {b.head.split(', ').slice(1).join(', ')}.
            {past && ` They have ${past}.`}
            {b.dead > 0 && ` Soldiers have fired on them ${times(b.dead)}.`}
          </p>
          <Bar n="How many stand behind it" v={b.strong} c="#b98a2c" />
        </>
      )}
      {b.log.length > 1 && (
        <details>
          <summary>What it has been through</summary>
          {b.log.map(([y, s], k) => (
            <p key={k}>
              {y}: <Rich s={s} />.
            </p>
          ))}
        </details>
      )}
    </li>
  );
}
const Bands = ({ all, home }: { all: BandD[]; home?: boolean }) => (
  <ul className="quarters">
    {all.map(b => (
      <One key={`${b.town}${b.name}${b.y}`} b={b} home={home} />
    ))}
  </ul>
);
const Lines = ({ all }: { all: string[] }) =>
  all.map(s => (
    <p key={s}>
      <Rich s={s} />.
    </p>
  ));
export function TownClasses({ id }: { id: number }) {
  const d = useAnswer<TownClassesD>('townClasses', id, 3);
  if (!d) return null;
  return (
    <section>
      <h3>{RULES.classes.name}</h3>
      <p>
        {d.says}. {d.why.length > 0 && `${d.why.join('. ')}.`}
      </p>
      <Gap gap={d.gap} />
      {d.band && <Bands all={[d.band]} home />}
      {d.gone.length > 0 && (
        <details>
          <summary>Who held together before</summary>
          <Bands all={d.gone} home />
        </details>
      )}
    </section>
  );
}
export function RealmClasses({ id }: { id: number }) {
  const d = useAnswer<{ bands: BandD[]; still: string[] }>('realmClasses', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>Those who work</h3>
      <Lines all={d.still} />
      <Bands all={d.bands} />
    </section>
  );
}
const Towns = ({ all }: { all: ClassesD['far'] }) =>
  all.map(t => (
    <div key={t.town} className="row" style={{ maxWidth: 560 }}>
      <Rich s={t.town} />
      <span style={{ flex: '0 0 45%' }}>
        <Bar n="" v={t.gap} c={t.gap > 0.5 ? RED : '#2f7f79'} />
      </span>
    </div>
  ));
export function ClassesPage() {
  const d = useAnswer<ClassesD>('classesPage', 0, 5);
  if (!d) return null;
  return (
    <>
      <p>
        How far apart people live in a town follows from who owns the land and who only works on it. Where the
        distance grows, those who do the same work pay into a box, and one day they stop working.
      </p>
      <h3>Furthest apart</h3>
      <Towns all={d.far} />
      <h3>Closest together</h3>
      <Towns all={d.near} />
      {d.still.length > 0 && (
        <>
          <h3>When a whole realm stood still</h3>
          <Lines all={d.still} />
        </>
      )}
      <h3>Those who hold together</h3>
      {d.bands.length ? <Bands all={d.bands} /> : <p>Nobody has sworn anything yet.</p>}
    </>
  );
}
