// The whole story of a town on its page: one chapter for each realm that held it, and for a ruin also why it ended and
// what has happened to it since.
import type { TownStory as Story, Chapter } from '../game/townstory';
import { useAnswer } from './extra';
import { Rich } from './Inspector';

function Part({ c, open }: { c: Chapter; open: boolean }) {
  return (
    <details open={open}>
      <summary>
        <Rich s={c.title} />, {c.from} to {c.to}
      </summary>
      {c.lines.length ? (
        <ol className="ev told">
          {c.lines.map(([year, text], k) => (
            <li key={k}>
              <span className="when">{year}</span>
              <span>
                <Rich s={text} />.
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p>Nobody wrote anything down in these years.</p>
      )}
    </details>
  );
}
const Said = ({ title, list }: { title: string; list: string[] }) =>
  list.length > 0 ? (
    <>
      <h3>{title}</h3>
      {list.map(s => (
        <p key={s}>
          <Rich s={s} />.
        </p>
      ))}
    </>
  ) : null;

export function TownStory({ id, dead }: { id: number; dead?: boolean }) {
  const d = useAnswer<Story>('townStory', id, 5);
  if (!d) return null;
  // Few chapters are read at once. Many are a list to choose from.
  const few = d.chapters.length < 4;
  return (
    <section className="story">
      <h3>{dead ? 'The story of this place' : 'Its story so far'}</h3>
      <p>{d.sum}</p>
      {d.chapters.map((c, k) => (
        <Part key={`${c.from}${c.realm}`} c={c} open={few || k === d.chapters.length - 1} />
      ))}
      <Said title="How it ended" list={d.end} />
      <Said title="Since then" list={d.since} />
    </section>
  );
}
