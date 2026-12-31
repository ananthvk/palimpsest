// Parts of the game that are fetched only when first opened. A new version of the game takes the old files away, so a
// page left open may ask for one that is gone. It then says so, where it used to go blank.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { lazy, type ComponentType } from 'react';

function Gone({ close }: { close: () => void }) {
  return (
    <div className="veil">
      <div className="menu book" role="dialog" aria-label={PAGE.pageLost}>
        <h2>{PAGE.pageLost}</h2>
        <p>The game has probably been updated while you were away, or the network is out.</p>
        <p>
          <button onClick={() => location.reload()}>Load it again</button>{' '}
          <button onClick={close}>{SAY.close}</button>
        </p>
      </div>
    </div>
  );
}
/** Like React's lazy, for a part that can be closed. */
export function later<P extends { close: () => void }>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(() => load().catch(() => ({ default: Gone as ComponentType<P> })));
}
