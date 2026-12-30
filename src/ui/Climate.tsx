// Warmth, rain and wind: for one place on its page, and the key to the climate map.
import { weatherAt } from '../game/climates';
import { css } from '../render/paint';
import { E, useEngine } from './engine';
import { overlay } from './overlays';

const degrees = (t: number) => `${Math.round(t) || 0}°C`;
const rainy = (s: number) => (s > 0.5 ? ', mostly in summer' : s < -0.4 ? ', mostly in winter' : '');
export function ClimateHere({ id }: { id: number }) {
  const m = E.m;
  if (!m?.land[id]) return null;
  const t = weatherAt(m, id);
  return (
    <section>
      <h3>Climate</h3>
      <p>
        <b>{t.name}</b> ({t.code}). {t.says}.{' '}
        {t.wind ? `The wind comes mostly from the ${t.wind}.` : 'The air is often still.'}
      </p>
      <dl className="facts">
        <div>
          <dt>Warmest month</dt>
          <dd>{degrees(t.hot)}</dd>
        </div>
        <div>
          <dt>Coldest month</dt>
          <dd>{degrees(t.cold)}</dd>
        </div>
        <div>
          <dt>Rain in a year</dt>
          <dd>
            {(Math.round(t.rain / 10) * 10).toLocaleString('en')} mm{rainy(t.summer)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
export function ClimateKey() {
  useEngine();
  return (
    <span className="rulekey">
      {(overlay()?.list ?? []).slice(0, 5).map(q => (
        <span key={q.id}>
          <i style={{ background: css(q.color) }} />
          {q.name}
        </span>
      ))}
    </span>
  );
}
