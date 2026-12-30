// People in a town, talking about what is on their minds.
import type { Voice } from '../game/voices';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/voices.css';

export function Overheard({ id }: { id: number }) {
  const d = useAnswer<Voice[]>('voices', id, 4);
  if (!d?.length) return null;
  return (
    <section className="voices">
      <h3>Overheard today</h3>
      {d.map(v => (
        <figure key={v.name + v.who}>
          <blockquote>
            <Rich s={v.says} />
          </blockquote>
          <figcaption>
            {v.name}, <Rich s={v.who} />
          </figcaption>
        </figure>
      ))}
    </section>
  );
}
