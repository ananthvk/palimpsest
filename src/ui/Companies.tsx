// Soldiers for hire, on the page of a realm.
import { RULES } from '../sim/rules/list';
import type { CompaniesD, CompanyD } from '../game/companies';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/flight.css';

function One({ c }: { c: CompanyD }) {
  return (
    <li>
      <b>{c.name}</b>
      <span className="quiet">
        , {c.men.toLocaleString('en')} under {c.captain}
      </span>
      <p>
        <Rich s={c.now} />.
      </p>
      {c.log.length > 1 && (
        <details>
          <summary>What became of them since {c.since}</summary>
          {c.log.map(([y, s]) => (
            <p key={`${y}${s}`}>
              {y}: <Rich s={s} />.
            </p>
          ))}
        </details>
      )}
    </li>
  );
}
export function RealmCompanies({ id }: { id: number }) {
  const d = useAnswer<CompaniesD | null>('realmCompanies', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>{RULES.companies.name}</h3>
      {d.hired.length > 0 && (
        <>
          <p>It pays strangers to fight. They make its army stronger by {d.help} parts of a hundred.</p>
          <ul className="quarters">
            {d.hired.map(c => (
              <One key={c.id} c={c} />
            ))}
          </ul>
        </>
      )}
      {d.ours.length > 0 && (
        <>
          <p>These were its own soldiers once, and were sent home without their wages.</p>
          <ul className="quarters">
            {d.ours.map(c => (
              <One key={c.id} c={c} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
