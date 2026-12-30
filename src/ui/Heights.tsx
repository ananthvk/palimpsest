// The part of a city's page that says how it stays where it is, with a picture of it.
import { useEffect, useRef } from 'react';
import { nature } from '../game/nature';
import type { HeightD } from '../game/heights';
import { drawHeight } from '../render/highview';
import { Rich } from './Inspector';
import { useAnswer } from './extra';
import { E } from './engine';

export function Heights({ id }: { id: number }) {
  const d = useAnswer<HeightD>('cityHeight', id, 5);
  const ref = useRef<HTMLCanvasElement>(null);
  const city = E.cities.get(id);
  const owner = city ? E.layers()?.own[city.cell] : 0;
  const flag = (owner && E.pols.get(owner)?.color) || 0xa8324a;
  const key = `${d?.kind}${d?.by}${city?.high?.deep}${Math.round((city?.pop ?? 0) / 5)}${flag}`;
  useEffect(() => {
    if (!ref.current || !d || !city) return;
    const n = E.m ? nature(E.m) : null;
    drawHeight(ref.current, {
      kind: d.kind,
      seed: city.id * 977 + (E.save?.cfg.seed ?? 0),
      size: city.pop,
      deep: city.high?.deep ?? 1,
      flag,
      beast: n?.beasts.find(b => b.name === d.by),
      tree: n?.plants.find(p => p.name === d.by),
    });
  }, [key]);
  if (!d) return null;
  return (
    <section>
      <h3>{d.title}</h3>
      <figure className="view">
        <canvas ref={ref} role="img" aria-label={d.title} />
      </figure>
      {d.lines.map(line => (
        <p key={line}>
          <Rich s={line} />.
        </p>
      ))}
    </section>
  );
}
