// What one of a kind looks like, for whoever draws it.
import type { Folk } from '../../sim/life';
import type { Look } from '../../sim/race';

/** Humans, where a world has no looks of its own. */
const HUMAN: Look = {
  form: 'person',
  skin: [0xf0d2b6, 0xdba67c, 0xb67a50, 0x8a5636, 0x5e3a26],
  hair: [0x2a2220, 0x4b3021, 0x7a4a25, 0x1d1b22, 0xa9713a],
  hide: 'skin',
  ear: 'round',
  snout: 'none',
  horns: '',
  tusk: 0,
  beard: 0.55,
  wings: '',
  tail: 0,
  crest: 0,
  bulk: 1,
  eye: 2,
  glow: 0,
};
/** The older worlds describe a kind with a few numbers. This turns them into a look. */
export function lookOf(f: Folk | undefined): Look {
  if (!f) return HUMAN;
  if (f.race) return f.race.look;
  return {
    ...HUMAN,
    skin: f.skin,
    ear: f.ear > 0.75 ? 'long' : 'round',
    horns: (['', 'tall', 'curl', 'antler'] as const)[f.horn] ?? '',
    crest: f.brow,
    eye: Math.max(1, f.eye),
    beard: f.beast < 0 ? 0.5 : 0,
  };
}
