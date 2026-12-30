// The key to a map layer that a system answers for on its own: the commonest things on it, with their colours.
import { css } from '../render/paint';
import { overlay } from './overlays';
import { useEngine } from './engine';

export function SheetKey({ most }: { most: number }) {
  useEngine();
  return (
    <span className="rulekey">
      {(overlay()?.list ?? []).slice(0, most).map(q => (
        <span key={q.id}>
          <i style={{ background: css(q.color) }} />
          {q.name}
        </span>
      ))}
    </span>
  );
}
