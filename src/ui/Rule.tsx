import './css/rule.css';
import type { RuleD } from '../game/lawbook';
import { RULERS } from '../render/rulers';
import { css } from '../render/paint';
import { E, useEngine } from './engine';
import { useAnswer } from './extra';
import { Rich } from './Inspector';

/** How a realm is ruled: five answers, what they cost, and who would like others. */
export function Rule({ id }: { id: number }) {
  const d = useAnswer<RuleD>('rule', id, 2);
  if (!d) return null;
  return (
    <section className="ruling">
      <h3>Rule</h3>
      <p>
        <b>{d.name}</b>, since year {d.since}. The reason: <Rich s={d.why} />.
      </p>
      <dl>
        {d.axes.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {d.does.length > 0 && <p className="soft">What it does here: {d.does.join(', ')}.</p>}
      {d.idea && (
        <p>
          Brought in by the readers of {d.idea.book}, “{d.idea.gloss}”, by {d.idea.by}.
        </p>
      )}
      {d.heard.length > 0 && (
        <>
          <h4>Ideas going round</h4>
          <ul className="notions">
            {d.heard.map(q => (
              <li key={q.name}>
                <b>
                  {q.name[0].toUpperCase()}
                  {q.name.slice(1)}
                </b>
                <meter min={0} max={1} value={q.how} aria-label="How many hold it" />
                <span>
                  {q.by} of {q.city} wrote {q.book}, “{q.gloss}”, in year {q.y}, because <Rich s={q.why} />.
                  What they want: {q.aim}
                  {q.won.length > 0 && ` It has won in ${[...new Set(q.won)].slice(0, 4).join(', ')}.`}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {d.past.length > 0 && (
        <details>
          <summary>How it was ruled before</summary>
          {d.past.map(q => (
            <div className="was" key={q.from}>
              <time>
                {q.from} to {q.to}
              </time>
              <span>
                {q.name}
                <small>
                  <Rich s={q.why} />
                </small>
              </span>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
/** Which colour is who, for the Rule map. Only those in power somewhere today. */
export function RuleKey() {
  useEngine();
  const now = new Set((E.f?.pols ?? []).filter(p => !p.died).map(p => p.who));
  const list = Object.entries(RULERS).filter(([k]) => now.has(k as never));
  return (
    <span className="rulekey">
      {list.map(([k, v]) => (
        <span key={k}>
          <i style={{ background: css(v.color) }} />
          {v.name}
        </span>
      ))}
    </span>
  );
}
