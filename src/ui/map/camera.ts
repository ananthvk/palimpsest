// Where the map looks. Kept outside React, because it changes with every frame.
import { contest } from '../god';
import { E } from '../engine';
import { watching } from '../watching';
import { FILM } from '../../render/gl';
import type { Cam } from '../../render/overlay';
import { shorter } from '../../sim/around';
import type { StaticMap } from '../../sim/terrain';
import { current, setFollow } from './pick';

export const cam: Cam = { x: 88, y: 55, z: 6 };
Object.assign(window, { elsewhenCam: cam, elsewhenFilm: FILM }); // for scripts/clips.mjs
export const ZOOM = { most: 64, least: 2 };

/** How small the world may get. A round one fills the width before it would be seen twice, unless the window is very wide. */
const least = (m: StaticMap, W: number, H: number) =>
  m.round ? Math.min(W / m.w, (H / m.h) * 1.35) : Math.min(W / m.w, H / m.h) * 0.8;
/** The whole world in view, or filling the screen where that is better. */
export function frameWorld(m: StaticMap, W: number, H: number) {
  cam.x = m.w / 2;
  cam.y = m.h / 2;
  const fill = Math.max(W / m.w, H / m.h);
  cam.z =
    E.screen === 'title'
      ? fill * 1.15
      : W < 700
        ? fill
        : Math.max(least(m, W, H), Math.min(fill, Math.min(W / m.w, H / m.h) * 1.06));
}
/** A panel hides part of the map. The middle of what is left is a little to the side, or higher up on a phone. */
function aside(W: number): [number, number] {
  // The words at the bottom cover a fifth of the map.
  if (watching()) return [0, (innerHeight * 0.1) / cam.z];
  const open =
    E.screen === 'play' && (E.sel || E.f!.game || contest(E.f) || E.save?.mode === 'gods' || E.save?.trial);
  if (!open) return [0, 0];
  const low = innerHeight < 481;
  if (W > 860 || low) return [(low ? Math.min(340, W * 0.48) : 380) / 2 / cam.z, 0];
  return [0, E.busy ? 0 : (innerHeight * 0.2) / cam.z];
}
const FLIGHT = 1600;
/** Moves the camera by itself: a flight to a place, a followed traveller, the slow drift of the title. True if it moved. */
export function steer(m: StaticMap, W: number, H: number, now: number, dt: number, calm: boolean): boolean {
  if (E.screen === 'title') {
    if (E.pane) {
      // The world builder shows the whole world in the space its panel leaves.
      const f = E.pane;
      cam.z = Math.min(f.w / m.w, f.h / m.h);
      cam.x = m.w / 2 - (f.x + f.w / 2 - W / 2) / cam.z;
      cam.y = m.h / 2 - (f.y + f.h / 2 - H / 2) / cam.z;
      return false;
    }
    if (calm) return false;
    cam.x = m.w / 2 + Math.sin(now / 21000) * m.w * 0.05;
    cam.y = m.h / 2 + Math.cos(now / 26000) * m.h * 0.04;
    return true;
  }
  if (E.fly) {
    const [sx, sy] = aside(W);
    const k = calm ? 1 : 1 - Math.pow(0.87, Math.max(1, dt / 16));
    const tx = cam.x + shorter(m, E.fly.x + sx - cam.x);
    const ty = E.fly.y + sy;
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    const z = E.fly.z && (E.fly.out || E.fly.z > cam.z) ? E.fly.z : cam.z;
    cam.z += (z - cam.z) * k;
    const there = Math.abs(z - cam.z) < 0.1 && Math.abs(tx - cam.x) < 0.05 && Math.abs(ty - cam.y) < 0.05;
    if (there) E.fly = null;
    else if (now - E.fly.t > FLIGHT) {
      // A slow machine has drawn too few frames to glide all the way. It arrives all the same.
      [cam.x, cam.y, cam.z] = [tx, ty, z];
      E.fly = null;
    }
    return true;
  }
  const p = current();
  const at = p?.follow && !p.lost ? p.thing.at : undefined;
  if (at) {
    const [sx, sy] = aside(W);
    const k = calm ? 1 : 1 - Math.pow(0.93, Math.max(1, dt / 16));
    const dx = shorter(m, (((at[0] % m.w) + m.w) % m.w) + sx - cam.x);
    const dy = at[1] + sy - cam.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.4 / cam.z) return false;
    cam.x += dx * k;
    cam.y += dy * k;
    return true;
  }
  return false;
}
export function hold(m: StaticMap, W: number, H: number) {
  if (E.pane) return;
  cam.z = Math.max(least(m, W, H), Math.min(ZOOM.most, cam.z));
  cam.x = m.round ? ((cam.x % m.w) + m.w) % m.w : Math.max(0, Math.min(m.w, cam.x));
  cam.y = Math.max(0, Math.min(m.h, cam.y));
}
/** Zooms by `k` and keeps the place under the finger where it is. */
export function zoomAt(px: number, py: number, k: number) {
  const z = Math.max(ZOOM.least, Math.min(ZOOM.most, cam.z * k));
  cam.x += px / cam.z - px / z;
  cam.y += py / cam.z - py / z;
  cam.z = z;
  E.fly = null;
}
/** A hand on the map takes the camera back from whatever it followed. */
export function takeOver() {
  E.fly = null;
  setFollow(false);
}
