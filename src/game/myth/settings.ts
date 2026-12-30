// What the maker of a world can choose about its stories. Read from cfg.myth. Anything left out keeps its usual value.
import type { World } from '../../sim/types';

/** The ways a world can be made. Each is a table in makings.ts. */
export const MAKINGS = {
  body: 'From the body of something that died',
  dive: 'Fetched up from under the water',
  quarrel: 'By a quarrel that got out of hand',
  word: 'By saying it',
  weave: 'Woven, with the ends left loose',
  egg: 'Out of an egg',
  theft: 'Stolen from someone who still wants it back',
  dream: 'Dreamed',
  mistake: 'By mistake',
  trade: 'Bought, and perhaps overpaid for',
  hunt: 'On a hunt that went on too long',
  clay: 'Shaped by hand, like a pot',
  song: 'Sung',
  birth: 'Born',
  seed: 'Grown from a seed',
  walk: 'Trodden into shape by someone passing through',
  cook: 'Boiled in a pot',
  wager: 'Won in a wager',
} as const;
export type Making = keyof typeof MAKINGS;
export type Tone = 'dry' | 'grave' | 'dark' | 'gentle';
export const TONES: { key: Tone; name: string; note: string }[] = [
  { key: 'dry', name: 'Dry', note: 'The tellers keep a straight face' },
  { key: 'grave', name: 'Grave', note: 'No jokes. This is how it was' },
  { key: 'dark', name: 'Dark', note: 'The gods are not on our side' },
  { key: 'gentle', name: 'Gentle', note: 'It was meant kindly' },
];
export interface MythSettings {
  /** Ways of making a world that nobody here has thought of. */ without: Making[];
  tone: Tone;
  /** How many gods a full family has, 1 to 9. A faith of one god has fewer. */ gods: number;
  /** 0: every people makes up its own story. 1: everyone tells nearly the same one. */ alike: number;
  /** Whether what really happened finds its way into the stories. */ deeds: boolean;
}
export const MYTH: MythSettings = { without: [], tone: 'dry', gods: 6, alike: 0.5, deeds: true };
export const mythSettings = (v?: Partial<MythSettings>): MythSettings => ({ ...MYTH, ...v });
export const mythOf = (w: World) => mythSettings(w.cfg.myth);
/** Reads the settings from a link somebody else made. Only what differs from the usual is kept. */
export function cleanMyth(x: unknown): Partial<MythSettings> | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const from = x as Record<string, unknown>;
  const out: Partial<MythSettings> = {};
  if (Array.isArray(from.without)) {
    const without = (Object.keys(MAKINGS) as Making[]).filter(k => (from.without as unknown[]).includes(k));
    if (without.length) out.without = without;
  }
  const tone = TONES.find(t => t.key === from.tone)?.key;
  if (tone && tone !== MYTH.tone) out.tone = tone;
  if (Number.isFinite(from.gods) && from.gods !== MYTH.gods) {
    out.gods = Math.min(9, Math.max(1, Math.round(from.gods as number)));
  }
  if (Number.isFinite(from.alike) && from.alike !== MYTH.alike) {
    out.alike = Math.min(1, Math.max(0, from.alike as number));
  }
  if (from.deeds === false) out.deeds = false;
  return Object.keys(out).length ? out : undefined;
}
