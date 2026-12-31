// Why anyone has a flag. A valley where everybody knows everybody needs none. A realm needs one when its soldiers have to
// find each other in the dust, when its ships meet strangers at sea, or when it has grown too large for everyone in it to
// know the ruler's face. Some peoples never see the point.
import { P, ev, fresh, know } from './core';
import { clamp } from './dmath';
import { chance, hash } from './rng';
import { TK } from './tech';
import type { Polity, World } from './types';

export type BannerWhy = 'war' | 'sea' | 'size' | 'heir' | 'throne';
export interface Banner {
  y: number;
  why: BannerWhy;
}
export const WHY: Record<BannerWhy, string> = {
  war: 'soldiers could not tell friends from enemies in the dust',
  sea: 'ships had to say from a distance whose they were',
  size: 'most people in it would never see the ruler',
  heir: 'the realm it came from had one',
  throne: 'the neighbours had one, and it looked important',
};
/** Peoples whose faith or habit is against it. */
export const refuses = (w: World, p: Polity) =>
  !!w.religions[p.rel]?.teach?.includes('noimage') || hash(w.cfg.seed, p.cul, 4711) % 9 === 0;

export function banners(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.flag || (w.year + id) % 5 || refuses(w, p)) continue;
    const from = p.parent ? w.pol[p.parent] : null;
    const needs: [BannerWhy, number][] = [
      ['heir', from?.flag ? 0.7 : 0],
      ['war', p.wars ? 0.32 + 0.06 * Math.min(4, p.warsWon + 1) : 0],
      ['sea', w.m.coast[p.cap] && know(w, p.cap, TK.sailing) ? 0.12 + clamp(p.trade / 40, 0, 0.4) : 0],
      ['size', clamp((p.cells - 22) / 90, 0, 0.6)],
      ['throne', know(w, p.cap, TK.writing) ? 0.06 : 0.01],
    ];
    const [why, v] = needs.reduce((a, b) => (b[1] > a[1] ? b : a));
    if (!chance(w, v * 0.5)) continue;
    p.flag = { y: w.year, why };
    const first = !w.firsts.banner;
    if (first) w.firsts.banner = w.year;
    if (first) {
      ev(
        w,
        'state',
        1,
        `${P(p)} ties a painted cloth to a pole, because ${WHY[why]}. Nobody has done that before. By evening people are standing up straighter near it`,
        p.cap,
      );
    } else if (why !== 'heir') {
      ev(
        w,
        'state',
        0,
        fresh(w, [
          `${P(p)} takes a banner, because ${WHY[why]}`,
          `Because ${WHY[why]}, ${P(p)} has a banner sewn. The first one is upside down`,
          `Because ${WHY[why]}, ${P(p)} chooses a banner. Whoever chose the colours is thanked, and not asked again`,
          `${P(p)} hangs a cloth on a pole, because ${WHY[why]}. By evening people are ready to die for it`,
          `Three widows in ${P(p)} sew a banner, because ${WHY[why]}. One of them has sewn something small into the hem`,
          `${P(p)} has a banner now, because ${WHY[why]}. There is an argument about the colour`,
        ]),
        p.cap,
      );
    }
  }
}
