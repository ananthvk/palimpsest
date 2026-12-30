// A realm's court, its friends and enemies, and its quarrel with the temple. A faith's head and those before.
import { upper } from '../sim/core';
import './css/court.css';
import { useState } from 'react';
import type { CourtD, FaceD, FriendsD, PactD, SeeD, TempleD } from '../game/intrigue';
import { useAnswer } from './extra';
import { Rich, show } from './Inspector';
import { Portrait } from './Heraldry';
import { cap } from './text';

const KIND: Record<string, string> = {
  house: 'Great house',
  merchants: 'Merchants',
  soldiers: 'Soldiers',
  priests: 'Priests',
  poor: 'The poor',
  foreign: 'A people within',
  reformers: 'Reformers',
  pretender: 'Claimants',
};
const TINT: Record<string, string> = {
  house: '#7a5a9c',
  merchants: '#c08a1e',
  soldiers: '#a8324a',
  priests: '#4d7fa8',
  poor: '#8a7355',
  foreign: '#3f8a63',
  reformers: '#2b8f96',
  pretender: '#5b6470',
};
const feeling = (m: number) =>
  m > 0.35 ? 'loyal' : m > 0.08 ? 'content' : m > -0.12 ? 'watchful' : m > -0.3 ? 'bitter' : 'hostile';
const pct = (x: number) => `${Math.max(1, Math.round(x * 100))}%`;

function Face({ f, house, color, era }: { f: FaceD; house: string; color: number; era: number }) {
  return (
    <Portrait
      s={{
        name: f.name,
        house,
        people: f.people,
        fem: f.fem,
        age: f.age,
        gov: 'none',
        era,
        color,
        mad: false,
        blessed: false,
        traits: [
          ['War', f.war],
          ['Charm', f.charm],
        ],
      }}
    />
  );
}
function Log({ a, title }: { a: [number, string][]; title: string }) {
  if (!a.length) return null;
  return (
    <details>
      <summary>{title}</summary>
      <ol className="ev">
        {a.map(([y, s], i) => (
          <li key={i}>
            <time>{y}</time>
            <span>
              <Rich s={upper(s)} />
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}

function PartyCard({ d, f }: { d: CourtD; f: CourtD['parties'][number] }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="party" style={{ borderColor: TINT[f.kind] }}>
      <button className="partyhead" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Face f={f.head} house={f.name} color={d.color} era={d.era} />
        <span>
          <b>{cap(f.name)}</b>
          <small>
            {KIND[f.kind]}, {feeling(f.mood)}
          </small>
          <i className="weight" title={`${pct(f.power)} of the weight at court`}>
            <s style={{ width: pct(Math.min(1, f.power * 2)), background: TINT[f.kind] }} />
          </i>
        </span>
        <em>{pct(f.power)}</em>
      </button>
      <p>
        Wants <Rich s={f.wish} />.
        {f.plot && (
          <b className="secret">
            {' '}
            {f.plot.s} since {f.plot.y}. The ruler does not know.
          </b>
        )}
      </p>
      {open && (
        <div className="partymore">
          <p>
            Led by {f.head.name}, aged {f.head.age}: {f.head.manner}.
            {f.seat && (
              <>
                {' '}
                Its seat is <Rich s={f.seat} />.
              </>
            )}
          </p>
          <p>
            <Rich s={f.how} />.{f.kin ? ` Married into the ruling house in ${f.kin}.` : ''}
            {f.office ? ' It holds office now.' : ''}
            {f.bought ? ' It is quiet because it is paid to be.' : ''}
          </p>
          {f.sore && (
            <p>
              It has not forgiven <Rich s={f.sore.s} /> in {f.sore.y}.
            </p>
          )}
          {f.past.length > 0 && (
            <p className="was">Before: {f.past.map(q => `${q.name} (${q.how}, ${q.to})`).join(', ')}.</p>
          )}
        </div>
      )}
    </li>
  );
}
const odds = (x: number) =>
  x > 0.95
    ? 'first in line'
    : x > 0.4
      ? 'likely'
      : x > 0.2
        ? 'possible'
        : x > 0.08
          ? 'a chance'
          : 'a long shot';
export function CourtPart({ id }: { id: number }) {
  const d = useAnswer<CourtD>('court', id, 2);
  if (!d) return null;
  return (
    <section className="court">
      <h3>Court</h3>
      <div className="strip" role="img" aria-label="Who holds how much weight at court">
        <i
          title={`${d.ruler}, ${pct(d.crown)}`}
          style={{ width: `${d.crown * 100}%`, background: '#d9a322' }}
        />
        {d.parties.map(f => (
          <i
            key={f.id}
            title={`${f.name}, ${pct(f.power)}`}
            style={{ width: `${f.power * 100}%`, background: TINT[f.kind] }}
          />
        ))}
      </div>
      <p className="hint">
        {d.ruler} holds {pct(d.crown)} of the weight, in gold.{' '}
        {d.parties.length ? 'The rest is shared.' : 'Nobody else has any.'}
      </p>
      <ul className="parties">
        {d.parties.map(f => (
          <PartyCard key={f.id} d={d} f={f} />
        ))}
      </ul>
      {d.feuds.length > 0 && (
        <>
          <h4>Feuds</h4>
          {d.feuds.map((q, i) => (
            <p key={i}>
              {cap(q.a)} and {q.b}, since {q.y}, because <Rich s={q.why} />.
              {q.dead ? ` ${q.dead} dead so far.` : ' No blood yet.'}
            </p>
          ))}
        </>
      )}
      {d.claims.length > 0 && (
        <>
          <h4>{d.votes ? `Who may win the vote in ${d.votes}` : 'Who may rule next'}</h4>
          <ol className="claims">
            {d.claims.map((c, i) => (
              <li key={i}>
                <span>
                  <b>{c.who}</b>
                  <small>
                    <Rich s={c.why} />
                  </small>
                </span>
                <em>{odds(c.odds)}</em>
              </li>
            ))}
          </ol>
        </>
      )}
      <Log a={d.log} title="What was said at court" />
    </section>
  );
}

const AIM = { against: 'Sworn against', trade: 'For trade', faith: 'For one faith' };
export function Pact({ b, plain }: { b: PactD; plain?: boolean }) {
  return (
    <div className={`pact ${b.kind}`}>
      <b>{b.name}</b>
      <small>
        {AIM[b.kind]}
        {b.foe && (
          <>
            {' '}
            <Rich s={b.foe} />
          </>
        )}
        . {b.to ? `Year ${b.from} to ${b.to}.` : `Since year ${b.from}.`}
      </small>
      {b.names.length > 0 && (
        <p>
          {b.names.map((n, i) => (
            <span key={i}>
              {i ? ', ' : ''}
              <Rich s={i ? n : cap(n)} />
              {b.members[i] === b.lead ? ' (leads)' : ''}
            </span>
          ))}
          .
        </p>
      )}
      <p>
        <Rich s={cap(b.end || b.why)} />.
      </p>
      {!plain && !b.to && (
        <ul className="terms">
          {b.terms.map(t => (
            <li key={t}>
              <Rich s={t} />
            </li>
          ))}
        </ul>
      )}
      {!plain && b.past.length > 0 && <Log a={b.past} title="What happened in it" />}
    </div>
  );
}
type RingD = FriendsD['abroad'][number];
const Ring = ({ r, home }: { r: RingD; home: boolean }) => (
  <p>
    <b>{r.name}</b>, {r.cover}, {home ? 'has worked for' : 'has lived in'} <Rich s={r.other} /> since year {r.from}.{' '}
    {r.jobs ? `${r.jobs} ${r.jobs > 1 ? 'jobs' : 'job'} done.` : 'Nothing done yet.'}
    {r.turned > 0 && (
      <b className="secret">
        {' '}
        {home ? 'Caught and turned' : 'Turned'} in {r.turned}.{' '}
        {home ? 'Now lies to the old master.' : 'Its masters here do not know.'}
      </b>
    )}
  </p>
);
export function FriendsPart({ id }: { id: number }) {
  const d = useAnswer<FriendsD>('friends', id, 2);
  if (!d || (!d.pacts.length && !d.ties.length && !d.before.length && !d.abroad.length && !d.here.length)) {
    return null;
  }
  return (
    <section className="court">
      <h3>Friends and enemies</h3>
      {d.pacts.map(b => (
        <Pact key={b.id} b={b} />
      ))}
      {d.against.length > 0 && (
        <>
          <h4>Sworn against it</h4>
          {d.against.map(b => (
            <Pact key={b.id} b={b} plain />
          ))}
        </>
      )}
      {d.ties.length > 0 && (
        <ul className="ties">
          {d.ties.slice(0, 9).map(t => (
            <li key={t.id}>
              <div className="row">
                <span>
                  <Rich s={cap(t.name)} />
                </span>
                <span className={t.war || t.op < -0.12 ? 'bad' : t.op > 0.08 ? 'good' : ''}>
                  {t.war
                    ? 'at war'
                    : t.ally
                      ? 'allies'
                      : t.op < -0.3
                        ? 'enemies'
                        : t.op > 0.2
                          ? 'friends'
                          : 'uneasy'}
                  {t.kin ? ', married' : ''}
                  {t.truce ? `, truce to ${t.truce}` : ''}
                </span>
              </div>
              {t.griefs.slice(0, 3).map((g, i) => (
                <small key={i}>
                  {g.y}: <Rich s={g.s} />.
                  {g.truly && (
                    <b className="secret">
                      {' '}
                      It was really <Rich s={g.truly} />.
                    </b>
                  )}
                </small>
              ))}
            </li>
          ))}
        </ul>
      )}
      {!d.died && (d.abroad.length > 0 || d.here.length > 0 || d.cells.length > 0 || d.log.length > 0) && (
        <>
          <h4>Spies</h4>
          <p className="hint">
            You see what the realms do not.{d.means ? ` Its secrets travel by ${d.means}.` : ''}
          </p>
          {d.abroad.length > 0 && <b className="sub">Its own, abroad</b>}
          {d.abroad.map(r => (
            <Ring key={r.id} r={r} home={false} />
          ))}
          {d.here.length > 0 && <b className="sub">Others, living here</b>}
          {d.here.map(r => (
            <Ring key={r.id} r={r} home />
          ))}
          {d.cells.map((c, i) => (
            <p key={i}>
              {c.name} of <Rich s={c.by} /> has sat in a cell in <Rich s={c.held} /> since {c.y}.
            </p>
          ))}
          <Log a={d.log.map(x => [x.y, x.s])} title="Secret deeds" />
        </>
      )}
      {d.before.length > 0 && (
        <details>
          <summary>Pacts of the past</summary>
          <ol className="kings">
            {d.before.map((b, i) => (
              <li key={i}>
                <time>
                  {b.from} to {b.to}
                </time>
                <span>
                  {b.name}
                  <small>
                    <Rich s={b.how} />
                  </small>
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

const MODE = {
  old: 'Neither has written down who comes first.',
  state: 'By law, the priests answer to the crown.',
  apart: 'By law, temple and state leave each other alone.',
};
const balance = (g: number) =>
  g > 0.3
    ? 'The throne commands the temple'
    : g > 0.08
      ? 'The throne has the upper hand'
      : g > -0.08
        ? 'Neither can move the other'
        : g > -0.3
          ? 'The temple has the upper hand'
          : 'The temple commands the throne';
export function TemplePart({ id }: { id: number }) {
  const d = useAnswer<TempleD>('temple', id, 2);
  if (!d) return null;
  const at = Math.max(4, Math.min(96, 50 - d.grip * 70));
  return (
    <section className="court">
      <h3>Temple and throne</h3>
      <div className="scales" role="img" aria-label={balance(d.grip)}>
        <span>Throne</span>
        <i>
          <s style={{ left: `${at}%` }} />
        </i>
        <span>Temple</span>
      </div>
      <p>
        {balance(d.grip)}. {MODE[d.mode]}
        {d.since ? ` So it has been since ${d.since}.` : ''}
      </p>
      <p>
        {Math.round(d.share * 100)}% of the people keep the faith of the court,{' '}
        <button className="ref" onClick={() => show({ kind: 'religion', id: d.faith.id })}>
          {d.faith.name}
        </button>
        . Its temples own land worth{' '}
        {d.land < 0.01 ? 'next to nothing' : `${Math.round(d.land * 100)}% of what the realm earns`}.
      </p>
      {d.head && (
        <p>
          It looks to {d.head.name}, the {d.head.gloss}, in <Rich s={d.head.seat} />
          {d.head.here ? ', inside its own borders' : ''}.
          {d.blessed && !d.cursed ? ` ${d.ruler} rules with that blessing.` : ''}
        </p>
      )}
      {d.anti && (
        <p className="callout">
          It keeps a head of the faith of its own, {d.anti}, and calls the other one false.
        </p>
      )}
      {d.cursed && (
        <p className="callout">
          {d.ruler} has been cursed since {d.cursed.y}, for {d.cursed.s}.
        </p>
      )}
      {d.hurt && !d.cursed && (
        <p>
          The priests still speak of {d.hurt.s} in {d.hurt.y}.
        </p>
      )}
    </section>
  );
}

export function SeePart({ id }: { id: number }) {
  const d = useAnswer<SeeD>('see', id, 2);
  if (!d) return null;
  return (
    <section className="court">
      <h3>The {d.title}</h3>
      <div className="sitter">
        <Face f={d.head} house={d.title} color={d.color} era={0} />
        <p>
          <b>{d.name}</b>, aged {d.head.age}, {d.head.manner}. {d.title} means {d.gloss}. In office since{' '}
          {d.from}, {d.how}. Sits in <Rich s={d.seat} />.
        </p>
      </div>
      {d.captive && (
        <p className="callout">
          Held by <Rich s={d.captive.by} /> since {d.captive.from}.
        </p>
      )}
      {d.anti && (
        <p className="callout">
          <Rich s={d.anti.by} /> says the real one is {d.anti.name}, in <Rich s={d.anti.at} />, since{' '}
          {d.anti.from}.
        </p>
      )}
      {d.realms.length > 0 && (
        <>
          <h4>Its rulers</h4>
          {d.realms.map(r => (
            <div className="row" key={r.id}>
              <span>
                <Rich s={r.name} />
              </span>
              <span className={r.cursed ? 'bad' : ''}>
                {r.cursed
                  ? 'cursed'
                  : r.mode === 'apart'
                    ? 'kept apart by law'
                    : r.grip > 0.08
                      ? 'does as it likes'
                      : r.grip > -0.08
                        ? 'argues'
                        : 'listens'}
              </span>
            </div>
          ))}
        </>
      )}
      <Log a={d.log} title="What its heads have done" />
      {d.past.length > 0 && (
        <details>
          <summary>
            {d.past.length} who held it before, since {d.born}
          </summary>
          <ol className="kings">
            {d.past.map((q, i) => (
              <li key={i}>
                <time>
                  {q.from} to {q.to}
                </time>
                <span>
                  {d.title} {q.name}
                  <small>
                    {q.at}, {q.how}
                  </small>
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
