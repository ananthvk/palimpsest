// Houses of trade: a page in the encyclopedia, who has an office in a town, and whom a realm owes.
import { RULES } from '../sim/rules/list';
import type { HouseD, TradersD } from '../game/traders';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import './css/flight.css';

const TRUSTED = ['Hardly trusted', 'Doubted', 'Trusted', 'Good as gold'];
const trusted = (t: number) => TRUSTED[Math.min(3, Math.floor(t * 4))];
function One({ h }: { h: HouseD }) {
  return (
    <li>
      <b>{h.name}</b>
      <span className="quiet">
        , {h.deals}, since {h.since}
      </span>
      {h.end ? (
        <p>
          <Rich s={h.end} />.
        </p>
      ) : (
        <>
          <p>
            It sits in <Rich s={h.seat} />
            {h.offices.length > 0 && (
              <>
                , with offices in <Rich s={h.offices.slice(0, 6).join(', ')} />
                {h.offices.length > 6 && ` and ${h.offices.length - 6} more towns`}
              </>
            )}
            . At its head is {h.head}.
          </p>
          {h.loans.length > 0 && (
            <p>
              It has lent money to <Rich s={h.loans.join('; ')} />.
            </p>
          )}
          <Bar n="Fortune" v={h.rich} c="#b98a2c" />
          <Bar n={trusted(h.trust)} v={h.trust} c={h.trust < 0.45 ? '#a8324a' : '#2f7f79'} />
        </>
      )}
      {h.log.length > 1 && (
        <details>
          <summary>From its books</summary>
          {h.log.map(([y, s]) => (
            <p key={`${y}${s}`}>
              {y}: <Rich s={s} />.
            </p>
          ))}
        </details>
      )}
    </li>
  );
}
export function TradersPage() {
  const d = useAnswer<TradersD>('tradersPage', 0, 5);
  if (!d) return null;
  return (
    <>
      <p>
        Families who found out that money can travel without anybody carrying it. Most of what they lend
        belongs to other people, so they live as long as they are trusted.
      </p>
      {d.now.length ? (
        <ul className="quarters">
          {d.now.map(h => (
            <One key={h.id} h={h} />
          ))}
        </ul>
      ) : (
        <p>There is none at the moment. It takes coins, writing and a rich market.</p>
      )}
      {d.gone.length > 0 && (
        <details>
          <summary>Those that are gone</summary>
          <ul className="quarters">
            {d.gone.map(h => (
              <One key={h.id} h={h} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
export function TownHouses({ id }: { id: number }) {
  const all = useAnswer<HouseD[]>('townHouses', id, 5);
  if (!all?.length) return null;
  return (
    <section>
      <h3>{RULES.traders.name}</h3>
      <ul className="quarters">
        {all.map(h => (
          <One key={h.id} h={h} />
        ))}
      </ul>
    </section>
  );
}
export function RealmDebts({ id }: { id: number }) {
  const all = useAnswer<string[]>('realmDebts', id, 5);
  if (!all?.length) return null;
  return (
    <section>
      <h3>Whom it owes</h3>
      {all.map(s => (
        <p key={s}>
          <Rich s={s} />.
        </p>
      ))}
    </section>
  );
}
