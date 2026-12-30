// What the pages say about a great beast: how it lives now, and what became of those who went to see it.
import type { Lair, Foe, Stance, Toll } from '../sim/beastmind';
import type { World } from '../sim/types';

export const STANCE: Record<Stance, string> = {
  alone: 'keeps to itself',
  raids: 'takes what it wants from those who live near',
  tribute: 'is paid to stay at home',
  guards: 'watches over the people around it',
  sleeps: 'is asleep',
};
export const TOLL: Record<Toll, string> = {
  gold: 'its weight in gold every year',
  lives: 'one young person every spring',
  company: 'a singer to keep it company, every winter',
  herds: 'the best of the herds every autumn',
};
const ENDS: Record<Foe['why'], Partial<Record<Foe['end'], string>>> = {
  kill: {
    slew: 'killed it',
    died: 'came to kill it and did not come back',
    fled: 'marched on it and was beaten',
  },
  talk: { friend: 'came to talk, and parted as a friend', refused: 'came to talk, and was sent home' },
  offer: { friend: 'was sent up to be eaten, and walked home' },
};
export interface BeastD {
  q: Lair;
  /** The realm that pays and the people it guards, by name, as links. */ payer: string;
  ward: string;
  foes: { y: number; who: string; from: string; end: string }[];
}
export function beastPage(w: World, id: number): BeastD | null {
  const q = w.lairs?.[id - 1];
  if (!q) return null;
  const realm = (n: number) => (w.pol[n] ? `[[p${n}|${w.pol[n].name}]]` : '');
  const ward = q.ward && w.cultures[q.ward.cul];
  return {
    q,
    payer: q.pact ? realm(q.pact.pol) : '',
    ward: ward ? `[[c${q.ward!.cul}|${ward.name}]]` : '',
    foes: q.foes.map(f => ({ y: f.y, who: f.who, from: realm(f.pol), end: ENDS[f.why][f.end] ?? '' })),
  };
}
