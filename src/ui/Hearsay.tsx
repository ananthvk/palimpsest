// What a people says about the others, with what there is to it.
import { useState } from 'react';
import type { Hearsay } from '../game/hearsay';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/hearsay.css';

export function PeopleSay({ id }: { id: number }) {
  const all = useAnswer<Hearsay[]>('hearsayOf', id, 10);
  const [grain, setGrain] = useState(false);
  if (!all) return null;
  const about = [...new Set(all.map(q => q.of))];
  return (
    <section className="hearsay">
      <h3>What they say about the others</h3>
      <button aria-pressed={grain} onClick={() => setGrain(!grain)}>
        {grain ? 'Only what they say' : 'What is there to it?'}
      </button>
      {about.map(of => (
        <div key={of}>
          <p className="quiet">
            Of <Rich s={of} />
          </p>
          {all
            .filter(q => q.of === of)
            .map(q => (
              <blockquote key={q.s}>
                “{q.s}.”
                {grain && (
                  <small>
                    <Rich s={q.grain} />.
                  </small>
                )}
              </blockquote>
            ))}
        </div>
      ))}
    </section>
  );
}
