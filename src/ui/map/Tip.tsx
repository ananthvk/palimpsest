// What the mouse is over: a line on a thing, or who rules, lives and prays on that land.
import { payer } from '../god';
import { E } from '../engine';
import type { Thing } from '../layers';
import { AT_SEA, HERE } from './here';
import { PW, fee } from '../../sim/powers';
import { css } from '../../render/paint';

/** Beside the pointer, on the side with room for it. An open page on the right takes room away. */
const place = (x: number, y: number, W: number) => {
  const page = document.querySelector<HTMLElement>('aside.right');
  const room = page && page.offsetLeft > 0 ? Math.min(W, page.offsetLeft) : W;
  const right = x > room - 270;
  return { left: right ? undefined : x + 16, right: right ? W - x + 16 : undefined, top: y + 14 };
};
export function ThingTip({ x, y, t, W }: { x: number; y: number; t: Thing; W: number }) {
  return (
    <div className="tip" style={place(x, y, W)}>
      <b>{t.name}</b>
      <span>Press to read more</span>
    </div>
  );
}
/** What the power in hand would cost here, and whether distance makes it dearer. */
function price(c: number): { cost: number; far: boolean } {
  const l = E.layers()!;
  const pan = E.f?.pan;
  const pw = E.power ? PW[E.power] : null;
  const me = payer(E.f);
  if (!pw || !pan || !me) return { cost: 0, far: false };
  const mine = (i: number) =>
    pan.of[l.rel[i]] === me.id || (!!l.rel2?.[i] && (l.rmix?.[i] ?? 0) > 21 && pan.of[l.rel2[i]] === me.id);
  const realm = pw.target !== 'cell' ? E.pols.get(E.first ?? l.own[c]) : null;
  if (pw.target !== 'cell' && !realm) return { cost: 0, far: false };
  const far = !(mine(c) && pw.target !== 'realm') && !(realm && mine(realm.cap));
  return { cost: fee(me, pw.key) * (far ? 2 : 1), far };
}
export function LandTip({ x, y, c, W }: { x: number; y: number; c: number; W: number }) {
  const l = E.layers();
  const m = E.m;
  const says = HERE[E.mode];
  if (!l || !m || !(m.land[c] || AT_SEA.includes(E.mode))) return null;
  const p = E.pols.get(l.own[c]);
  const k = E.culs.get(l.cul[c]);
  const r = E.rels.get(l.rel[c]);
  const k2 = l.cul2?.[c] ? E.culs.get(l.cul2[c]) : null;
  const oc = l.occ?.[c] ? E.pols.get(l.occ[c]) : null;
  const r2 = l.rel2?.[c] ? E.rels.get(l.rel2[c]) : null;
  const { cost, far } = price(c);
  return (
    <div className="tip" style={place(x, y, W)}>
      {says && <b>{says(c)}</b>}
      {says ? p && <span>{E.polName(p.id)}</span> : <b>{p ? E.polName(p.id) : 'No ruler'}</b>}
      {oc && <span>held by the army of {oc.name}</span>}
      {!says && (
        <>
          <span>
            <i style={{ background: k ? css(k.color) : '' }} />
            {k?.name}
            {k2 && l.mix && l.mix[c] > 26 ? ` and ${k2.name}` : ''}
          </span>
          <span>
            <i style={{ background: r ? css(r.color) : '' }} />
            {r?.name}
            {r2 && l.rmix && l.rmix[c] > 26 ? ` and ${r2.name}` : ''}
          </span>
        </>
      )}
      {cost > 0 && (
        <span className={(payer(E.f)?.power ?? 0) < cost ? 'dear' : 'cost'}>
          Costs {cost} power here{far ? ', double: no one prays to you' : ''}
        </span>
      )}
    </div>
  );
}
