// The page about a world of fiction, drawn from whatever its pack and its laws report.
import type { FictionD } from '../game/fiction';
import { UNOFFICIAL } from '../sim/fiction';
import type { Page } from '../sim/fiction/page';
import { Bar, Rich } from './Inspector';
import { useAnswer } from './extra';
import './css/fiction.css';

const Rows = ({ rows }: { rows: Page['rows'] }) => (
  <dl className="tellrows">
    {rows.map(([name, says]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>
          <Rich s={says} />
        </dd>
      </div>
    ))}
  </dl>
);
const Law = ({ page }: { page: Page }) => (
  <section>
    <h4>{page.name}</h4>
    {page.says && <p>{page.says}.</p>}
    {page.bar && (
      <>
        <Bar n={page.name} v={page.bar.of} c="var(--red, #8a3a3a)" />
        <p>{page.bar.says}.</p>
      </>
    )}
    <Rows rows={page.rows} />
    {!!page.log?.length && (
      <ul className="houselog">
        {page.log.map(([y, line], i) => (
          <li key={i}>
            <time>{y}</time>
            <span>
              <Rich s={line} />
            </span>
          </li>
        ))}
      </ul>
    )}
  </section>
);
export function FictionPage() {
  const d = useAnswer<FictionD>('fiction', 0, 5);
  if (!d) return null;
  return (
    <div className="tellpage">
      <h3>{d.name}</h3>
      <p>
        {d.note} It is {d.today}.
      </p>
      <p className="unofficial">
        From {d.from}. {UNOFFICIAL}
      </p>
      {d.laws.map(p => (
        <Law key={p.name} page={p} />
      ))}
      {d.lore.map(p => (
        <details key={p.name}>
          <summary>{p.name}</summary>
          <Rows rows={p.rows} />
        </details>
      ))}
    </div>
  );
}
