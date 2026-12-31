// The life of one ruler, on the throne or long buried: who they were, what they did, and what their realm became under them.
import { SAY } from '../words/screen';
import type { PolityD } from '../protocol';
import type { Ev } from '../sim/types';
import { Lines } from './Event';
import { RulerArt } from './Art';
import { Portrait } from './Heraldry';
import { Bar, Rich, useDetail } from './Inspector';
import { Returned } from './Afterlife';
import { FollowButton } from './Lives';
import { E, useEngine, type Sel } from './engine';
import { cap, millions, nature, vice } from './text';

/** A ruler is a realm and a place in its line. */
const LINE = 4096;
export const rulerId = (pol: number, nth: number) => pol * LINE + nth;

const TRAITS = ['War', 'Rule', 'Charm', 'Faith', 'Ambition'];
function sizeAt(pol: number, year: number) {
  const a = E.ar.pols[E.ar.index(year)];
  for (let i = 0; a && i < a.length; i += 3) if (a[i] === pol) return { cells: a[i + 1], pop: a[i + 2] };
  return null;
}
const inSize = (realm: { cells: number; pop: number }) => `${realm.cells} provinces and ${millions(realm.pop)} people`;
/** What the reign did to the realm, in a sentence. */
function mark(pol: number, name: string, from: number, to: number): string {
  const [a, b] = [sizeAt(pol, from), sizeAt(pol, to)];
  if (!a?.cells || !b) return '';
  const more = b.cells / a.cells;
  const size = inSize(a);
  if (!b.cells) return `${name} was given ${size}, and left nothing.`;
  const left = inSize(b);
  if (more > 1.15) return `${name} was given ${size}, and left ${left}.`;
  if (more < 0.85) return `${name} was given ${size}, and left only ${left}.`;
  return `The realm held about ${left} from the first day of the reign to the last.`;
}
/**
 * How old the ruler was on the first day, and how long it lasted. A god who anoints a ruler also makes them young
 * again, which leaves a birth year later than the crowning. No age is given then.
 */
function accession(r: { born: number; from: number; to: number }): string {
  const age = r.from - r.born;
  const reign = r.to ? `ruled for ${r.to - r.from} years` : '';
  if (age >= 0) return `Came to rule at the age of ${age}${reign && `, and ${reign}`}`;
  const young = 'Was made young again while on the throne';
  return reign ? `${young}, and ${reign}` : young;
}
export function RulerPage({ s }: { s: Sel }) {
  const e = useEngine();
  const [pol, nth] = [Math.floor(s.id / LINE), s.id % LINE];
  const d = useDetail<PolityD>({ kind: 'polity', id: pol });
  if (!d) return <p>{SAY.loading}</p>;
  const now = nth >= d.reigns.length;
  const past = d.reigns[nth];
  if (now && d.v.died) return <p>Nobody of that number ever ruled.</p>;
  const r = now
    ? { ...d.ruler, ep: '', to: 0, how: '', born: Math.round(e.year) - d.ruler.age, house: d.ruler.dyn }
    : {
        ...past,
        house: d.dyns[past.dyn],
        traits: TRAITS.map((n, i) => [n, past.tr[i]] as [string, number]),
      };
  const until = r.to || Math.round(e.f?.year ?? 0);
  const bare = r.name.split(' ')[0];
  const words = (x: Ev) => x.s.includes(`[[p${pol}|`) || (d.seat && x.s.includes(`[[t${d.seat.id}|`));
  const reign = e.evs.filter(x => x.y >= r.from && x.y <= until && x.k !== 'era' && words(x));
  const named = reign.filter(x => x.s.includes(bare));
  const told = [...new Set([...named, ...[...reign].sort((a, b) => b.i - a.i).slice(0, 16)])]
    .sort((a, b) => a.y - b.y)
    .slice(0, 24);
  const [before, after] = [d.reigns[nth - 1], d.reigns[nth + 1]];
  return (
    <>
      <header>
        <h2>
          {r.name} {r.ep}
        </h2>
        <p>
          {cap(r.title)} of <Rich s={E.realm(pol, r.from)} />, from year {r.from}{' '}
          {r.to ? `to ${r.to}` : 'until now'}.
        </p>
      </header>
      <div className="sitter">
        <Portrait
          s={{
            name: r.name,
            house: r.house,
            people: d.v.cul,
            fem: r.fem,
            age: until - r.born,
            gov: now ? d.v.gov : past.gov,
            era: now ? d.era : past.era,
            color: d.v.color,
            mad: r.mad,
            blessed: r.blessed,
            traits: r.traits,
          }}
        />
        <p>
          {r.house}. {accession(r)}. {nature(bare, r.traits)}.
          {r.vice ? ` The great vice was ${vice(r.vice)}.` : ''}
          {r.virtue ? ` The great virtue was ${vice(r.virtue)}.` : ''}
          {r.mad ? ' Mad, by the end.' : ''}
          {r.blessed ? ' Touched by heaven.' : ''}
        </p>
      </div>
      <div className="bars">
        {r.traits.map(([n, x]) => (
          <Bar key={n} n={n} v={x} />
        ))}
      </div>
      <section>
        <h3>The reign</h3>
        <p>
          {mark(pol, bare, r.from, until)}
          {r.deeds.length ? ` ${bare} ${r.deeds.join(', and ')}.` : ''}
          {!now && past.won + past.lost > 0 ? ` ${tally(past.won, past.lost)}` : ''}
        </p>
        {!now && past.how && <p>The end: {past.how}.</p>}
        {told.length > 0 && <Lines list={told} />}
      </section>
      {now && <FollowButton who={`ruler:${pol}`} name={bare} />}
      {!now && E.f?.rules?.goingback === 1 && !E.save?.cfg.real && past.to - past.from > 1 && (
        <section>
          <h3>A second try</h3>
          <p>
            {bare} wakes up in {r.from} again and remembers all of it. Everything after that day is written
            anew.
          </p>
          <button onClick={() => E.again(pol, r.from, r.to, past.how)}>Let {bare} go back</button>
        </section>
      )}
      <Returned id={pol} nth={nth} />
      <RulerArt id={s.id} />
      <div className="rowbtn">
        {before && <Next pol={pol} nth={nth - 1} say={`Before: ${before.name}`} />}
        {after ? (
          <Next pol={pol} nth={nth + 1} say={`After: ${after.name}`} />
        ) : (
          !now && !d.v.died && <Next pol={pol} nth={nth + 1} say={`After: ${d.ruler.name}`} />
        )}
      </div>
      {r.to > 0 && (
        <button
          onClick={() => {
            E.scrub(r.to);
            E.go(d.v.cap, 9);
          }}
        >
          See the realm at the end of the reign
        </button>
      )}
    </>
  );
}
const tally = (won: number, lost: number) =>
  `${won === 1 ? 'One war was' : `${won || 'No'} wars were`} won and ${lost || 'none'} lost.`;
const Next = ({ pol, nth, say }: { pol: number; nth: number; say: string }) => (
  <button onClick={() => E.select({ kind: 'ruler', id: rulerId(pol, nth) })}>{say}</button>
);
