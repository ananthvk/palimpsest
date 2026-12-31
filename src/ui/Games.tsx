// Games on the page: one game, the games of a people, the meetings a town holds, and the list of them all.
import { useState } from 'react';
import type { GameCard, GameD, GamesD, MeetD } from '../game/games';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Field } from './Field';
import { Bar, Rich } from './Inspector';
import { millions } from './text';
import './css/games.css';

const What = ({ g }: { g: GameCard }) => (
  <p>
    {g.sides}. {g.is[0].toUpperCase() + g.is.slice(1)}. {g.odd.map(s => `${s}. `)}
  </p>
);
export function Cards({ all }: { all: GameCard[] }) {
  return (
    <div className="games">
      {all.map(g => (
        <article key={g.id}>
          <button className="case" onClick={() => E.select({ kind: 'game', id: g.id })}>
            <Field g={g} />
            <b>{g.name}</b>
          </button>
          <What g={g} />
        </article>
      ))}
    </div>
  );
}
function Meeting({ m, where }: { m: MeetD; where: 'town' | 'game' }) {
  const [all, setAll] = useState(false);
  return (
    <div className="meeting">
      <p>
        <Rich s={where === 'town' ? m.game : m.town} />, every {m.every} years since {m.since}, because{' '}
        <Rich s={m.why} />. {m.held === 1 ? 'Held once.' : `Held ${m.held} times.`}
        {m.over && (
          <>
            {' '}
            {m.over}.
          </>
        )}
      </p>
      {!!m.best.length && (
        <p>
          Most often won by{' '}
          {m.best.map((b, i) => (
            <span key={b.who}>
              {i > 0 && ', '}
              <Rich s={b.who} /> ({b.n})
            </span>
          ))}
          .
        </p>
      )}
      <ul className="results">
        {m.last.slice(0, all ? 12 : 3).map(r => (
          <li key={r.y}>
            <time>{r.y}</time>
            <span>
              {r.who} of <Rich s={r.of} />, before {r.came} realms{r.s ? '. ' : ''}
              {r.s && <Rich s={r.s} />}.
            </span>
          </li>
        ))}
      </ul>
      {m.last.length > 3 && !all && <button onClick={() => setAll(true)}>Earlier winners</button>}
    </div>
  );
}
export function GamePage({ s }: { s: Sel }) {
  const g = useAnswer<GameD>('gamePage', s.id, 2);
  if (!g) return <p>Nobody plays this yet.</p>;
  return (
    <div className="gamepage">
      <h2>{g.name}</h2>
      <p className="quiet">
        A game of the <Rich s={g.by} />, since year {g.y}. The name means {g.gloss}.
        {g.gone ? ` Nobody has played it since year ${g.gone}.` : ''}
      </p>
      <Field g={g} />
      <What g={g} />
      {g.from && (
        <p>
          It comes from <Rich s={g.from.name} />. {g.from.bent}.
        </p>
      )}
      {!!g.loved.length && (
        <>
          <h3>Who loves it</h3>
          <p>About {millions(g.fans)} people play it or shout at those who do.</p>
          {g.loved.map(x => (
            <Bar key={x.who} n={x.who.replace(/\[\[\w+\|([^\]]+)\]\]/, '$1')} v={x.v} />
          ))}
        </>
      )}
      {g.bans.map(b => (
        <p key={b}>
          <Rich s={b} />. It is played there all the same, after dark.
        </p>
      ))}
      {!!g.meets.length && <h3>Where realms meet for it</h3>}
      {g.meets.map(m => (
        <Meeting key={m.id} m={m} where="game" />
      ))}
      {!!g.children.length && (
        <>
          <h3>What others made of it</h3>
          <ul className="results">
            {g.children.map(c => (
              <li key={c.name}>
                <time>{c.y}</time>
                <span>
                  <Rich s={c.name} />. {c.bent}.
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
export function PeoplePlay({ id }: { id: number }) {
  const all = useAnswer<GameCard[]>('gamesHere', id, 5);
  if (!all?.length) return null;
  return (
    <>
      <h3>What they play</h3>
      <Cards all={all} />
    </>
  );
}
export function TownMeets({ id }: { id: number }) {
  const all = useAnswer<MeetD[]>('meetsIn', id, 2);
  if (!all?.length) return null;
  return (
    <>
      <h3>The games held here</h3>
      {all.map(m => (
        <Meeting key={m.id} m={m} where="town" />
      ))}
    </>
  );
}
export function GamesTab() {
  const d = useAnswer<GamesD>('gamesPage', 0, 5);
  if (!d?.made) return <p>Nobody has time to play yet. A game needs full barns and a long evening.</p>;
  return (
    <>
      <p>
        {d.made === 1 ? 'One game has' : `${d.made} games have`} been made up in this world, each from the ground its
        people live on. Neighbours copy them and get a rule wrong. The most played come first.
      </p>
      {!!d.meets.length && <h3>Where realms meet</h3>}
      {d.meets.map(m => (
        <div key={m.id}>
          <h4>
            <Rich s={m.town} />
          </h4>
          <Meeting m={m} where="town" />
        </div>
      ))}
      <h3>The games</h3>
      <Cards all={d.all} />
    </>
  );
}
