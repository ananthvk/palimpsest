// Plants up close: what each part does, who found out, and what came of it. And the page of sicknesses and cures.
import { PAGE } from '../words/pages';
import { nature } from '../game/nature';
import type { HabitD, MedicineD, PlantD } from '../game/herbs';
import { plant as drawPlant } from '../render/life';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { Plate } from './Plate';
import { cap, millions } from './text';
import './css/herbs.css';

const find = (id: number) => nature(E.m!).plants.find(p => p.id === id);
const open = (id: number) => E.select({ kind: 'plant', id });
const FORCE = ['a little', 'clearly', 'strongly', 'more than any plant could'];
const force = (v: number) => FORCE[v < 0.4 ? 0 : v < 0.7 ? 1 : v <= 1.05 ? 2 : 3];
const Does = ({ does }: { does: [string, number][] }) => (
  <>
    {does.map(([s, v], i) => (
      <span key={s}>
        {i ? ', and ' : 'It '}
        {s} <small>({force(v)})</small>
      </span>
    ))}
    .
  </>
);
const need = (hook: number) =>
  hook > 0.6 ? ' Very few who start can stop.' : hook > 0.3 ? ' Some who start cannot stop.' : '';

export function PlantPage({ s }: { s: Sel }) {
  const p = find(s.id);
  const d = useAnswer<PlantD>('plantPage', s.id, 10);
  if (!p) return null;
  return (
    <>
      <header>
        <h2>{p.name}</h2>
        <p>{p.ways.join('. ')}.</p>
      </header>
      <Plate id={`sel${p.seed}`} w={320} h={240} label={p.name} draw={g => drawPlant(g, p, 320, 240)} />
      {d && (
        <section>
          <h3>Part by part</h3>
          {d.parts.length ? (
            <dl className="herbparts">
              {d.parts.map(q => (
                <div key={q.name}>
                  <dt>{cap(q.name)}</dt>
                  <dd>
                    <Does does={q.does} />
                    {need(q.hook)}
                    <small>
                      {q.first ? (
                        <>
                          Found out by the <Rich s={q.first} /> in year {q.y}, known to {q.known}{' '}
                          {q.known === 1 ? 'people' : 'peoples'} now.
                        </>
                      ) : (
                        'Nobody has tried it yet. You can see it, they cannot.'
                      )}
                    </small>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>It does nothing for anybody. It is a plant, and content with that.</p>
          )}
        </section>
      )}
      {d && (d.sacred.length > 0 || d.banned.length > 0 || d.asked || d.mixes.length > 0) && (
        <section>
          <h3>{PAGE.whatCame}</h3>
          {d.asked && (
            <p>
              <Rich s={d.asked} />.
            </p>
          )}
          {d.sacred.length > 0 && <List what="Prayed with by" all={d.sacred} />}
          {d.banned.length > 0 && <List what="Forbidden in" all={d.banned} />}
          {d.mixes.length > 0 && <p>It went into {d.mixes.slice(-8).join('; ')}.</p>}
        </section>
      )}
    </>
  );
}
const List = ({ what, all }: { what: string; all: string[] }) => (
  <p>
    {what}{' '}
    {all.slice(0, 8).map((x, i) => (
      <span key={x}>
        {i > 0 && ', '}
        <Rich s={x} />
      </span>
    ))}
    .
  </p>
);
/** On the page of a province: the plants that grow there, as pictures that can be pressed. */
export function GrowsHere({ id }: { id: number }) {
  const all = useAnswer<number[]>('growsAt', id, 1e6);
  if (!all?.length) return null;
  return (
    <section>
      <h3>What grows here</h3>
      <div className="herbs">
        {all.map(k => {
          const p = find(k);
          return p ? (
            <button key={k} onClick={() => open(k)}>
              <Plate id={`cell${p.seed}`} w={92} h={76} label={p.name} draw={g => drawPlant(g, p, 92, 76)} />
              {p.name}
            </button>
          ) : null;
        })}
      </div>
    </section>
  );
}
export function HabitPart({ id }: { id: number }) {
  const d = useAnswer<HabitD>('habit', id, 4);
  if (!d) return null;
  return (
    <section>
      <h3>What it cannot leave alone</h3>
      <p>
        About one in {Math.max(2, Math.round(1 / d.share))} people needs{' '}
        {d.plant >= 0 ? (
          <button className="ref" onClick={() => open(d.plant)}>
            {d.what}
          </button>
        ) : (
          d.what
        )}
        , a habit since {d.since}. <Does does={d.does} />
        {d.from ? (
          <>
            {' '}
            {PAGE.itComesFrom} <Rich s={d.from} />, which lives well from it.
          </>
        ) : (
          ' It is made at home.'
        )}
        {d.ban > 0 && ` It has been forbidden since ${d.ban}, so it is sold at night and costs double.`}
      </p>
    </section>
  );
}
export function SacredPlant({ id }: { id: number }) {
  const d = useAnswer<{ what: string; plant: number; y: number }>('sacredPlant', id, 10);
  if (!d) return null;
  return (
    <section>
      <h3>What it prays with</h3>
      <p>
        <button className="ref" onClick={() => open(d.plant)}>
          {cap(d.what)}
        </button>
        , in the holy rooms since {d.y}. Nobody else may pick it.
      </p>
    </section>
  );
}
export function MedicinePage() {
  const d = useAnswer<MedicineD>('medicine', 0, 5);
  if (!d) return null;
  return (
    <div className="medicine">
      <section>
        <h3>What makes people ill here</h3>
        <p>
          {d.found ? (
            <>
              {d.found.by} of the <Rich s={d.found.who} /> was the first to see what sickness really is, in{' '}
              {d.found.y} at <Rich s={d.found.at} />.
            </>
          ) : (
            'You can see the causes. Nobody down there knows them yet.'
          )}
        </p>
        <dl className="herbparts">
          {d.ills.map(q => (
            <div key={q.name}>
              <dt>{q.name}</dt>
              <dd>
                {q.true}.{' '}
                {q.n
                  ? `${q.n === 1 ? 'One outbreak' : `${q.n} outbreaks`}, ${millions(q.dead)} dead.`
                  : 'It has not broken out yet.'}
                <small>
                  <Rich s={q.best} />.
                </small>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h3>What people do about it</h3>
        {d.cares.length ? (
          <dl className="herbparts">
            {d.cares.map(q => (
              <div key={q.name}>
                <dt>{cap(q.name)}</dt>
                <dd>
                  Because {q.belief}. {q.who} {q.who === 1 ? 'people does' : 'peoples do'} it.
                  <small>
                    {q.works.length ? `It helps against ${q.works.join(', ')}.` : 'It helps against nothing.'}
                  </small>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>They bury the dead and hope.</p>
        )}
      </section>
      <section>
        <h3>Things that somebody mixed</h3>
        {d.mixes.length ? (
          <dl className="herbparts">
            {d.mixes.map(q => (
              <div key={q.name + q.y}>
                <dt>{q.name}</dt>
                <dd>
                  <Does does={q.does} />
                  {need(q.hook)}
                  <small>
                    {cap(q.of)}, {q.how}. By <Rich s={q.by} />, {q.y}.
                  </small>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>Nobody has put two plants into one pot yet, on purpose.</p>
        )}
      </section>
      {d.bans.length > 0 && (
        <section>
          <h3>Forbidden</h3>
          <dl className="herbparts">
            {d.bans.map((b, i) => (
              <div key={i}>
                <dt>
                  {b.y} to {b.to || 'now'}
                </dt>
                <dd>
                  {cap(b.what)}, in <Rich s={b.who} />
                  {b.why && ` (${b.why})`}.
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
