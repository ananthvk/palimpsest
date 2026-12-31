// The life of one great beast: what it is, what it is like, how it lives, and everybody who went up there.
import { ASKS } from '../sim/words/names';
import { SAY } from '../words/screen';
import { STANCE, type BeastD } from '../game/bestiary';
import { character } from '../sim/beastmind';
import type { Mind } from '../sim/beastmind';
import { beast } from '../render/life';
import { PastOf } from './Event';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import { Plate } from './Plate';
import { BeastRelics } from './Relics';
import { E, type Sel } from './engine';
import { cap } from './text';
import { nature } from '../game/nature';

const MIND: [keyof Mind, string][] = [
  ['wrath', 'Anger'],
  ['hunger', 'Gluttony'],
  ['greed', 'Greed'],
  ['pride', 'Pride'],
  ['heart', 'Kindness'],
  ['wit', 'Wits'],
  ['sloth', 'Sloth'],
  ['envy', 'Envy'],
  ['lust', 'Longing'],
];
const killed = (n: number) =>
  n >= 1
    ? `about ${Math.round(n).toLocaleString('en')},000 people`
    : n > 0.05
      ? 'some hundreds'
      : 'a few people';

export function BeastPage({ s }: { s: Sel }) {
  const d = useAnswer<BeastD>('beast', s.id);
  if (!d) return <p>{SAY.loading}</p>;
  const { q } = d;
  const kind = nature(E.m!).beasts[q.beast];
  const wild = kind.monster!;
  return (
    <>
      <header>
        <h2>{q.name}</h2>
        <p className="sub">
          {cap(kind.name)}, {q.gone ? `year ${q.since} to ${q.gone}` : `here since year ${q.since}`}
        </p>
      </header>
      <Plate id={`q${q.id}`} w={420} h={250} label={kind.name} draw={g => beast(g, kind, 420, 250, 0.92)} />
      <p>
        {q.gone
          ? q.by
            ? `It was killed by ${q.by} after ${q.gone - q.since} years.`
            : 'Nobody has seen it for a long time.'
          : `It ${STANCE[q.stance]}. It is ${character(q)}.`}{' '}
        It {wild.does}. Those who studied it say that it {wild.weak}.
      </p>
      {d.payer && q.pact && (
        <p>
          <Rich s={d.payer} /> has given it {ASKS[q.pact.takes]} since year {q.pact.since}.
        </p>
      )}
      {d.ward && q.ward && (
        <p>
          It has stood by the <Rich s={d.ward} /> since year {q.ward.since}. Armies that camp near it do not
          stay long.
        </p>
      )}
      {(q.raids > 0 || q.sunk > 0 || q.hoard > 1) && (
        <p>
          {q.raids > 0 &&
            `It has struck ${q.raids === 1 ? 'once' : `${q.raids} times`} and killed ${killed(q.dead)}. `}
          {q.sunk > 0 && `It has taken ${q.sunk} ships. `}
          {q.hoard > 1 && !q.gone && 'It sleeps on gold.'}
        </p>
      )}
      {!q.gone && (
        <>
          <h3>Its nature</h3>
          {MIND.map(([k, n]) => (
            <Bar key={k} n={n} v={q.mind[k]} />
          ))}
        </>
      )}
      <h3>Who went to see it</h3>
      {d.foes.length ? (
        <ul className="lairs">
          {[...d.foes].reverse().map((f, i) => (
            <li key={i}>
              Year {f.y}. {f.who}
              {f.from && (
                <>
                  {' '}
                  of <Rich s={f.from} />
                </>
              )}
              {f.who.includes(',') ? ', ' : ' '}
              {f.end}.
            </li>
          ))}
        </ul>
      ) : (
        <p>Nobody has dared yet.</p>
      )}
      <BeastRelics id={q.id} />
      <h3>Its life</h3>
      <ul className="lairs">
        {[...q.life].reverse().map((x, i) => (
          <li key={i}>
            Year {x.y}
            {x.to ? ` to ${x.to}` : ''}. <Rich s={x.s} />
            {x.n ? `, ${x.n} times` : ''}.
          </li>
        ))}
      </ul>
      <PastOf tag={`b${q.id}`} />
      <div className="rowbtn">
        <button onClick={() => E.select({ kind: 'cell', id: q.cell })}>The land it lives in</button>
      </div>
    </>
  );
}
