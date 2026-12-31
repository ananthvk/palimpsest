// Warmth, rain and wind: for one place on its page, and the key to the climate map.
import { PAGE } from '../words/pages';
import { weatherAt } from '../game/climates';
import { oldGround } from '../game/oldground';
import { E } from './engine';

export const degrees = (t: number) => `${Math.round(t) || 0}°C`;
export const rainy = (s: number) => (s > 0.5 ? ', mostly in summer' : s < -0.4 ? ', mostly in winter' : '');
/** Three or four words for a number, from least to most. */
const grade = (x: number, steps: number[], words: string[]) => words[steps.filter(s => x >= s).length];
/** What the ground does to whoever lives or marches there. The same numbers the simulation uses. */
export function GroundHere({ id }: { id: number }) {
  const m = E.m!;
  const reasons = [
    m.trees[id] > 0.5 ? 'trees' : '',
    m.elev[id] > 0.35 ? 'height' : '',
    m.temp[id] < 0.22 ? 'ice' : '',
    m.trees[id] < 0.05 && m.graze[id] < 0.15 && m.temp[id] > 0.4 ? 'sand and stone' : '',
  ].filter(Boolean);
  return (
    <dl className="facts">
      <div>
        <dt>Walking</dt>
        <dd>
          {grade(m.rough[id], [1.7, 2.4, 3.4], ['easy', 'fair', 'hard', 'terrible'])}
          {m.rough[id] >= 1.7 && reasons.length ? `, for the ${reasons.join(' and ')}` : ''}
        </dd>
      </div>
      <div>
        <dt>Building</dt>
        <dd>{grade(m.toil[id], [1.25, 1.7, 2.4], ['easy', 'fair', 'hard', 'terrible'])}</dd>
      </div>
      <div>
        <dt>Farming</dt>
        <dd>{grade(m.fert[id], [0.1, 0.35, 0.7], ['hopeless', 'thin', 'good', 'rich'])}</dd>
      </div>
      <div>
        <dt>Herding</dt>
        <dd>{grade(m.graze[id], [0.1, 0.35, 0.65], ['hopeless', 'thin', 'good', 'rich'])}</dd>
      </div>
      <div>
        <dt>Fevers</dt>
        <dd>
          {grade(m.sick[id], [0.05, 0.3, 0.65], ['none of note', 'some', 'many', 'deadly to strangers'])}
        </dd>
      </div>
    </dl>
  );
}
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
          <dt>{PAGE.rainInAYear}</dt>
          <dd>
            {(Math.round(t.rain / 10) * 10).toLocaleString('en')} mm{rainy(t.summer)}
          </dd>
        </div>
      </dl>
      <h3>The ground</h3>
      <GroundHere id={id} />
    </section>
  );
}
/** What the place was before there was anybody to see it. */
export function OldGround({ id }: { id: number }) {
  const m = E.m;
  const told = m && oldGround(m, id, E.f?.live.res[id] ?? 0);
  if (!told) return null;
  return (
    <section>
      <h3>Before anybody came</h3>
      <p>{told}</p>
    </section>
  );
}
