// The calamities page of the encyclopedia, and what towns have built against them.
import type { WoesD } from '../game/woes';
import { nature } from '../game/nature';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { E } from './engine';
import { cap, millions } from './text';
import './css/woes.css';

export function Woes() {
  const d = useAnswer<WoesD>('woes', 0, 5);
  if (!d) return null;
  const known = d.kinds.filter(k => k.n);
  const beasts = nature(E.m!).beasts;
  return (
    <div className="woes">
      <section>
        <h3>The worst of them</h3>
        {d.worst.length ? (
          <ol className="worst">
            {d.worst.map((b, i) => (
              <li key={i}>
                <time>{b.y}</time>
                <span>
                  {b.name}, <Rich s={b.at} />
                </span>
                <em>{b.dead < 0.05 ? 'few dead' : `${millions(b.dead)} dead`}</em>
              </li>
            ))}
          </ol>
        ) : (
          <p>Nothing yet. It will not last.</p>
        )}
      </section>
      <section>
        <h3>What this world is like</h3>
        <ul className="counts">
          {d.kinds.map(k => (
            <li key={k.name} className={k.n ? '' : 'none'}>
              {k.name}
              {k.own && <small> only here</small>}
              <em>{k.n ? (k.n > 1 ? `${k.n} times` : 'once') : 'not yet'}</em>
            </li>
          ))}
        </ul>
        {d.ships > 0 && <p>{d.ships.toLocaleString('en')} ships have been lost to the weather.</p>}
        {!known.length && <p className="hint">Where each can strike follows from the land and the sea.</p>}
      </section>
      {d.accidents.length > 0 && (
        <section>
          <h3>And what people did themselves</h3>
          <ul className="counts">
            {d.accidents.map(k => (
              <li key={k.name}>
                {k.name}
                <em>{k.n > 1 ? `${k.n} times` : 'once'}</em>
              </li>
            ))}
          </ul>
          {d.care.map(c => (
            <p key={c.cul}>
              <Rich s={`The [[c${c.cul}|${c.name}]] have learned to have ${c.what.join('; ')}.`} />
            </p>
          ))}
        </section>
      )}
      {d.gone.length > 0 && (
        <section>
          <h3>Animals that are gone</h3>
          <ul className="counts">
            {d.gone.map(g => (
              <li key={g.beast}>
                {cap(beasts[g.beast].name)}
                <em>
                  {g.why}, {g.y}
                </em>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
export function CityGuards({ id }: { id: number }) {
  const d = useAnswer<{ what: string; y: number }[]>('guards', id, 5);
  if (!d?.length) return null;
  return (
    <section>
      <h3>Lessons learned</h3>
      <p>After the last time it has {d.map(g => `${g.what} (${g.y})`).join(', ')}.</p>
    </section>
  );
}
