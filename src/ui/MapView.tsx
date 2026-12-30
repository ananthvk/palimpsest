// The map on the page: its sheets, fingers and mouse, and the card of whatever was pressed. What is drawn is decided in
// map/loop.ts and map/scenes.ts, where the camera looks in map/camera.ts, what can be pressed in map/pick.ts.
import { useEffect, useRef, useState } from 'react';
import { E, useEngine } from './engine';
import type { Thing } from './layers';
import { cellAt } from '../sim/terrain';
import { MapLoop } from './map/loop';
import { cam, takeOver, zoomAt } from './map/camera';
import { find, pick } from './map/pick';
import { pressLand, townAt } from './map/press';
import * as spade from './map/spade';
import { Card } from './map/Card';
import { LandTip, ThingTip } from './map/Tip';

export { cam };
interface Drag {
  x: number;
  y: number;
  cx: number;
  cy: number;
  moved: boolean;
  /** The realm that grows under the finger, while that power is in hand. */ brush: number;
  last: number;
}
const SLOP = 5;
type Tip = { x: number; y: number; c: number; t: Thing | null };

export function MapView() {
  const e = useEngine();
  const box = useRef<HTMLDivElement>(null);
  const land = useRef<HTMLCanvasElement>(null);
  const soft = useRef<HTMLCanvasElement>(null);
  const low = useRef<HTMLCanvasElement>(null);
  const mid = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const loop = useRef<MapLoop | null>(null);
  const hand = useRef({
    drag: null as Drag | null,
    fingers: new Map<number, { x: number; y: number }>(),
    pinch: 0,
  });
  const [tip, setTip] = useState<Tip | null>(null);
  useEffect(() => {
    const l = new MapLoop({
      box: box.current!,
      land: land.current!,
      low: low.current!,
      mid: mid.current!,
      top: top.current!,
      soft: soft.current!,
      card: () => card.current,
    });
    loop.current = l;
    void document.fonts?.ready.then(() => {
      l.dirty = true;
    });
    return () => l.stop();
  }, []);
  // A new world has none of the old things in it.
  useEffect(() => pick(null), [e.mapVer, e.screen]);

  const local = (x: number, y: number): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    return [x - r.left, y - r.top];
  };
  const cellUnder = (x: number, y: number) => {
    const l = loop.current;
    if (!E.m || !l) return -1;
    const [px, py] = local(x, y);
    return cellAt(E.m, (px - l.W / 2) / cam.z + cam.x, (py - l.H / 2) / cam.z + cam.y);
  };
  const thingUnder = (x: number, y: number, finger: boolean): Thing | null => {
    const l = loop.current;
    if (!l || E.busy || E.screen !== 'play') return null;
    return find(l.pressable(), ...local(x, y), finger);
  };
  const zoom = (x: number, y: number, k: number) => {
    const l = loop.current;
    if (!l) return;
    const [px, py] = local(x, y);
    zoomAt(px - l.W / 2, py - l.H / 2, k);
    l.dirty = true;
  };
  useEffect(() => {
    const b = box.current!;
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      if (E.screen === 'title') return;
      zoom(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0016)));
    };
    b.addEventListener('wheel', wheel, { passive: false });
    return () => b.removeEventListener('wheel', wheel);
  }, []);

  const down = (ev: React.PointerEvent) => {
    if (E.screen === 'title') return;
    box.current!.setPointerCapture(ev.pointerId);
    const h = hand.current;
    h.fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (loop.current) loop.current.held = true;
    let brush = 0;
    if (E.power === 'grant' && E.view === null) {
      const c = cellUnder(ev.clientX, ev.clientY);
      brush = c >= 0 ? E.f!.live.own[c] : 0;
      if (!brush) E.note('Start inside the realm that should grow, then drag outward.', 'bad');
    }
    h.drag = { x: ev.clientX, y: ev.clientY, cx: cam.x, cy: cam.y, moved: false, brush, last: -1 };
    if (h.fingers.size === 2) {
      h.pinch = spread();
      spade.lift();
    } else if (E.spade) {
      if (E.view === null) spade.start(cellUnder(ev.clientX, ev.clientY));
      else E.note('You are looking at the past. Return to the present to move the ground.', 'bad');
    }
  };
  const spread = () => {
    const [a, b] = [...hand.current.fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const pinch = () => {
    const h = hand.current;
    const [a, b] = [...h.fingers.values()];
    const d = spread();
    if (h.pinch) zoom((a.x + b.x) / 2, (a.y + b.y) / 2, d / h.pinch);
    h.pinch = d;
    if (h.drag) h.drag.moved = true;
  };
  const drag = (ev: React.PointerEvent, d: Drag, c: number) => {
    const dx = ev.clientX - d.x;
    const dy = ev.clientY - d.y;
    if (Math.hypot(dx, dy) > SLOP) d.moved = true;
    if (E.spade) {
      loop.current!.dirty = true;
      spade.move(c);
    } else if (d.brush) {
      if (c >= 0 && c !== d.last && E.m!.land[c]) {
        d.last = c;
        E.cast('grant', c, d.brush);
      }
    } else if (d.moved) {
      takeOver();
      cam.x = d.cx - dx / cam.z;
      cam.y = d.cy - dy / cam.z;
      loop.current!.dirty = true;
    }
    setTip(null);
  };
  const move = (ev: React.PointerEvent) => {
    const l = loop.current;
    if (E.screen === 'title' || !l) return;
    const h = hand.current;
    const c = cellUnder(ev.clientX, ev.clientY);
    if (c !== l.hover) {
      l.hover = c;
      // Only a power in hand marks the land under the pointer.
      if (E.busy) l.dirty = true;
    }
    if (h.fingers.has(ev.pointerId)) h.fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (h.fingers.size === 2) pinch();
    else if (h.drag) drag(ev, h.drag, c);
    else if (ev.pointerType === 'mouse') {
      const [x, y] = local(ev.clientX, ev.clientY);
      const t = thingUnder(ev.clientX, ev.clientY, false);
      setTip(c >= 0 || t ? { x, y, c, t } : null);
    }
  };
  const press = (ev: React.PointerEvent) => {
    const c = cellUnder(ev.clientX, ev.clientY);
    const t = thingUnder(ev.clientX, ev.clientY, ev.pointerType !== 'mouse');
    const [x, y] = local(ev.clientX, ev.clientY);
    // People stand so close to their town that the town wins, unless they were hit squarely.
    const squarely = t && Math.hypot(t.x - x, t.y - y) < Math.min(9, t.r);
    if (t && (squarely || !E.f || !E.m?.land[c] || !townAt(c))) {
      setTip(null);
      if (t.straight && t.page) {
        pick(null);
        E.select(t.page.sel);
      } else pick(t);
      return;
    }
    pick(null);
    pressLand(c);
  };
  const up = (ev: React.PointerEvent) => {
    const h = hand.current;
    const d = h.drag;
    h.fingers.delete(ev.pointerId);
    h.pinch = 0;
    spade.lift();
    if (ev.type === 'pointerup' && d && !d.moved && h.fingers.size === 0 && !d.brush && !E.spade) press(ev);
    if (h.fingers.size === 0) {
      h.drag = null;
      if (loop.current) loop.current.held = false;
    }
  };
  const leave = () => {
    setTip(null);
    const l = loop.current;
    if (!l) return;
    l.hover = -1;
    if (E.busy) l.dirty = true;
  };
  const W = loop.current?.W ?? 0;
  return (
    <div
      ref={box}
      className={`map ${e.busy ? 'armed' : tip?.t ? 'over' : ''}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={leave}
    >
      <canvas ref={land} aria-label="World map" />
      <canvas ref={soft} aria-label="World map" hidden />
      <canvas ref={low} aria-hidden="true" />
      <canvas ref={mid} aria-hidden="true" />
      <canvas ref={top} aria-hidden="true" />
      {tip?.t ? (
        <ThingTip x={tip.x} y={tip.y} t={tip.t} W={W} />
      ) : (
        tip && tip.c >= 0 && <LandTip {...tip} W={W} />
      )}
      <Card at={card} />
    </div>
  );
}
