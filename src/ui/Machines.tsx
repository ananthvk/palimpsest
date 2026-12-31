// The machines that think: a page in the encyclopedia, and a section for the towns and realms that have one.
import { RULES } from '../sim/rules/list';
import type { MindD } from '../game/wits';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import { cap } from './text';
import './css/machines.css';

/** Its face, as far as it has one: a screen, and the line it draws while it thinks. Each has its own hand. */
export function MindFace({ name, off }: { name: string; off?: boolean }) {
  let h = 7;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bit = (k: number) => ((h >>> (k % 24)) & 15) / 15;
  let d = 'M18 50';
  for (let x = 18; x <= 82; x += 2) {
    const t = (x - 18) / 64;
    const y =
      Math.sin(t * (9 + 14 * bit(2)) + bit(5) * 6) * 9 * bit(8) +
      Math.sin(t * (22 + 30 * bit(11))) * 11 * (0.3 + bit(14));
    d += `L${x} ${(50 + (off ? 0 : y * Math.sin(t * Math.PI))).toFixed(1)}`;
  }
  const tone = off ? '#7f8c8a' : ['#8fe6dc', '#f4dc93', '#f2a7a0', '#b7d98f', '#c5b8f0'][h % 5];
  return (
    <svg viewBox="0 0 100 100" className="mind" role="img" aria-label={`The screen of ${name}`}>
      <rect x="4" y="8" width="92" height="78" rx="9" fill="#c9d2cd" stroke="#16313b" strokeWidth="2.5" />
      <rect x="12" y="16" width="76" height="58" rx="5" fill="#10262e" />
      <path d={d} stroke={tone} strokeWidth="2.6" fill="none" strokeLinejoin="round" />
      <circle cx="82" cy="80" r="2.4" fill={off ? '#7f8c8a' : '#e0a21c'} />
      <path d="M36 86h28l5 9H31z" fill="#c9d2cd" stroke="#16313b" strokeWidth="2.5" />
    </svg>
  );
}
function One({ q }: { q: MindD }) {
  const off = q.state === 'off' || q.state === 'left';
  return (
    <article className="art">
      <MindFace name={q.name} off={off} />
      <div>
        <h3>{q.name}</h3>
        <p>
          <Rich s={q.where} />, built in year {q.y} to {q.job}. <Rich s={q.is} />.
          {q.wants && ` What it wants is ${q.wants}.`}
        </p>
        {!off && (
          <div className="bars">
            {q.bars.map(([n, v]) => (
              <Bar key={n} n={n} v={v} />
            ))}
          </div>
        )}
        <dl className="rules">
          {q.life.map((l, i) => (
            <div key={i}>
              <dt>{l.y}</dt>
              <dd>
                <Rich s={cap(l.s)} />.
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
export function MachinesPage() {
  const all = useAnswer<MindD[]>('minds', 0, 3);
  if (!all) return null;
  return (
    <div className="arts">
      <p>
        {all.length
          ? 'Each was built for a job and turned out to want something. What they do about it depends on how they are treated.'
          : 'No machine has asked a question yet.'}
      </p>
      {all.map(q => (
        <One key={q.id} q={q} />
      ))}
    </div>
  );
}
function Section({ kind, id }: { kind: string; id: number }) {
  const all = useAnswer<MindD[]>(kind, id, 3);
  if (!all?.length) return null;
  return (
    <section>
      <h3>{all.length > 1 ? RULES.machines.name : 'A machine that thinks'}</h3>
      {all.map(q => (
        <One key={q.id} q={q} />
      ))}
    </section>
  );
}
export const CityMinds = ({ id }: { id: number }) => <Section kind="mindsAt" id={id} />;
export const RealmMinds = ({ id }: { id: number }) => <Section kind="mindsIn" id={id} />;
