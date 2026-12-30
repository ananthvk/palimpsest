// The rules of a faith on its own page.
import type { TeachingsD } from '../game/teachings';
import { useAnswer } from './extra';
import { cap } from './text';
import './css/teachings.css';

export function Teachings({ id }: { id: number }) {
  const d = useAnswer<TeachingsD>('teachings', id, 10);
  if (!d?.rules.length) return null;
  return (
    <section>
      <h3>What it asks of people</h3>
      <dl className="rules">
        {d.rules.map(r => (
          <div key={r.side}>
            <dt>{r.side}</dt>
            <dd>
              {r.say}.{r.does.length > 0 && <small> {cap(r.does.join(', '))}.</small>}
            </dd>
          </div>
        ))}
      </dl>
      {d.sum.length > 0 && (
        <p className="hint">
          Among those who keep it there is{' '}
          {d.sum.map(x => `${x.much > 0.09 ? 'far ' : ''}${x.what}`).join(', ')}.
        </p>
      )}
    </section>
  );
}
