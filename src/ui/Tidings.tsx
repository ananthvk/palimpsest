// What a town has heard of the wide world, how late, and what it had become on the way.
import { PHRASE } from '../sim/words/phrases';
import { useState } from 'react';
import type { TidingsD } from '../game/tidings';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/hearsay.css';

const passed = (n: number) => (n === 0 ? '' : n === 1 ? ', through the hands of one other people' : `, through ${n} peoples`);

export function TownHears({ id }: { id: number }) {
  const d = useAnswer<TidingsD>('tidings', id, 2);
  const [truth, setTruth] = useState(false);
  if (!d || (!d.came.length && !d.coming.length && !d.never && !d.far)) return null;
  return (
    <section className="hearsay">
      <h3>News from far away</h3>
      <p>
        {d.how}.
        {d.far && (
          <>
            {' '}
            The farthest place it comes from is <Rich s={d.far.town} />, and it is {d.far.after === PHRASE.sameDay ? 'here the same day' : `${d.far.after} old when it gets here`}.
          </>
        )}
      </p>
      {d.came.some(t => t.heard) && (
        <button aria-pressed={truth} onClick={() => setTruth(!truth)}>
          {truth ? 'Only what they heard' : 'What really happened?'}
        </button>
      )}
      {d.came.map(t => (
        <blockquote key={`${t.y}${t.s}`}>
          <Rich s={t.heard ?? t.s} />
          <small>
            {t.heard && truth && (
              <>
                In truth: <Rich s={t.s.replace(/\.?$/, '.')} />{' '}
              </>
            )}
            {t.after === PHRASE.sameDay ? `Heard the same day, in ${t.y}` : `From ${t.y}. It took ${t.after}${passed(t.mouths)}`}.
          </small>
        </blockquote>
      ))}
      {!!d.coming.length && (
        <div>
          <p className="quiet">Still on the road</p>
          {d.coming.map(t => (
            <blockquote key={`${t.y}${t.s}`}>
              <Rich s={t.s} />
              <small>Nobody here knows yet. It will be here in {t.left}.</small>
            </blockquote>
          ))}
        </div>
      )}
      {!!d.never && (
        <p className="quiet">
          {d.never === 1 ? 'One great thing happened' : `${d.never} great things happened`} in these years that nobody here will ever hear about. No road or ship leads there.
        </p>
      )}
    </section>
  );
}
