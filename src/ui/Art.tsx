// Art on the page: one piece, the shelves of a town, a people or a ruler, and the gallery of the whole world.
import type { CardD, GalleryD, PieceD, SchoolD } from '../game/art';
import { drawPiece } from '../render/art';
import { E, useEngine, type Sel } from './engine';
import { useAnswer } from './extra';
import { Lines } from './Event';
import { Rich } from './Inspector';
import { Plate } from './Plate';
import { Words } from './Relics';
import { cap } from './text';
import './css/art.css';

const TALL = ['statue', 'glass', 'skin', 'pot'];
const size = (s: string): [number, number] => (TALL.includes(s) ? [240, 300] : [340, 240]);
const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

function Picture({ d, label }: { d: CardD['shown']; label: string }) {
  const [w, h] = size(d.surface);
  return <Plate id={`art${d.id}-${d.seed}`} w={w} h={h} label={label} draw={g => drawPiece(g, d, w, h)} />;
}
/** Pieces side by side, all of one height, as on a wall. */
export function Wall({ all }: { all: CardD[] }) {
  return (
    <div className="artwall">
      {all.map(x => {
        const [w, h] = size(x.shown.surface);
        return (
          <button
            key={x.id}
            className={x.gone ? 'gone' : ''}
            style={{ flex: `${w / h} 1 ${Math.round((150 * w) / h)}px`, maxWidth: (230 * w) / h }}
            onClick={() => E.select({ kind: 'piece', id: x.id })}
          >
            <Picture d={x.shown} label={x.title} />
            <b>{x.title}</b>
            <small>
              {x.by}, {x.y}
              {x.gone ? `. Lost in ${x.gone}` : ''}
            </small>
          </button>
        );
      })}
    </div>
  );
}
function School({ s }: { s: SchoolD }) {
  return (
    <article className="artschool">
      <h4>{cap(s.name)}</h4>
      <span className="pots">
        {s.hues.map((c, i) => (
          <i key={i} style={{ background: css(c) }} />
        ))}
      </span>
      <p>{s.manner}.</p>
      <p className="quiet">
        <Rich s={s.how} />, in {s.y}. {s.pieces === 1 ? 'One piece is' : `${s.pieces} pieces are`} known.
      </p>
    </article>
  );
}
export function PiecePage({ s }: { s: Sel }) {
  const e = useEngine();
  const d = useAnswer<PieceD>('piecePage', s.id, 5);
  if (!d) return <p>Nobody remembers this piece, or it has not been made yet.</p>;
  const told = e.evs.filter(x => x.s.includes(`[[a${s.id}|`));
  return (
    <div className="artpage">
      <header>
        <h2>{d.title}</h2>
        <p>
          {d.what} by {d.by}, made in <Rich s={d.made} /> in {d.y}.
        </p>
      </header>
      <Picture d={d.shown} label={`${d.title}: ${d.what}`} />
      <p>
        <Rich s={d.shows} />. {fame(d.fame)}
      </p>
      {d.runes && (
        <section>
          <h3>What is cut into its foot</h3>
          <Words r={d.runes} script={d.script} />
        </section>
      )}
      <section>
        <h3>What became of it</h3>
        <ul>
          {d.fate.map(([y, t]) => (
            <li key={`${y}${t}`}>
              {cap(t)}, in {y}.
            </li>
          ))}
          {!d.gone && (
            <li>
              It is in <Rich s={d.now} /> today.{d.note ? ` ${d.note}.` : ''}
            </li>
          )}
        </ul>
        {d.gone && <p>The picture above is how those who saw it describe it.</p>}
      </section>
      <section>
        <h3>The school</h3>
        <School s={d.school} />
      </section>
      {told.length > 0 && <Lines list={told} />}
    </div>
  );
}
const fame = (v: number) =>
  v > 0.9
    ? 'Children far away can draw it from memory.'
    : v > 0.7
      ? 'It is known in every town with a wall to hang things on.'
      : v > 0.4
        ? 'People who know about these things know about it.'
        : 'It is loved by a few people, who live nearby.';

export function CityArt({ id }: { id: number }) {
  const d = useAnswer<CardD[]>('cityArt', id, 5);
  if (!d?.length) return null;
  return (
    <section>
      <h3>Art in the town</h3>
      <Wall all={d} />
    </section>
  );
}
export function PeopleArt({ id }: { id: number }) {
  const d = useAnswer<{ school: SchoolD; pieces: CardD[] }>('peopleArt', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>How they paint and carve</h3>
      <School s={d.school} />
      <Wall all={d.pieces} />
    </section>
  );
}
export function RulerArt({ id }: { id: number }) {
  const d = useAnswer<CardD[]>('rulerArt', id, 5);
  if (!d?.length) return null;
  return (
    <section>
      <h3>How they were shown</h3>
      <Wall all={d} />
    </section>
  );
}
export function ArtPage() {
  const d = useAnswer<GalleryD>('gallery', 0, 10);
  if (!d?.best.length) return <p>Nobody has had an afternoon to spare yet.</p>;
  return (
    <div className="artgallery">
      <p>
        {d.made} pieces were made in this world, and the best remembered hang here. What they are made of
        comes from the country around each town. How they look is the fault of the school.
      </p>
      <Wall all={d.best} />
      {d.lost.length > 0 && (
        <>
          <h3>Lost</h3>
          <Wall all={d.lost} />
        </>
      )}
      <h3>Schools at work</h3>
      <div className="artschools">
        {d.schools.map(s => (
          <School key={s.id} s={s} />
        ))}
      </div>
    </div>
  );
}
