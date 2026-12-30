// On the page of a people: what they are born with, and who minds.
import type { BirthD } from '../game/birth';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/birth.css';

const FROM: Record<string, string> = { poison: 'Out of bad ground', mana: 'Out of the lines in the ground' };
export function Birth({ id }: { id: number }) {
  const d = useAnswer<BirthD>('birth', id, 10);
  if (!d || !(d.traits.length || d.low)) return null;
  return (
    <section>
      <h3>In their blood</h3>
      {d.low && (
        <p>
          <Rich s={d.low} />.{' '}
          {d.lands.map((s, i) => (
            <span key={i}>
              <Rich s={s} />.{' '}
            </span>
          ))}
        </p>
      )}
      <ul className="blood">
        {d.traits.map(t => (
          <li key={t.say}>
            <b>{Math.round(t.share * 100)}%</b>
            <span>
              {t.say}
              {t.from && <small>{FROM[t.from]}</small>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
