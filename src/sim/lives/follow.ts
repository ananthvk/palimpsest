// Following somebody who is already in a story: a mother, a rival, a pupil, or a ruler or master from the history. Two
// lives that know each other share one truth: who died in one is dead in the other, and a child of one marriage is born once.
import { PHRASE } from '../words/phrases';
import { NO } from '../words/answers';
import { clamp } from '../dmath';
import { gauss, pick } from '../rng';
import type { World } from '../types';
import type { Life, Person, Role } from './kinds';
import { lose, meet } from './laws';
import { look, tell, type Scene } from './scene';
import { TIES, type Sitter, type TieKind } from './ties';
import { takeUp } from './work';
import { fresh, room } from './index';

/** What the one who was followed is to the one who is followed now. */
const BACK: Record<Role, (l: Life) => Role> = {
  mother: () => 'child',
  father: () => 'child',
  sibling: () => 'sibling',
  friend: () => 'friend',
  rival: () => 'rival',
  love: () => 'love',
  spouse: () => 'spouse',
  child: l => (l.fem ? 'mother' : 'father'),
  teacher: () => 'pupil',
  pupil: () => 'teacher',
};
/** Whom two people have in common, and what they are to the second one. */
const SHARED: Partial<Record<Role, Partial<Record<Role, Role>>>> = {
  child: { spouse: 'mother', child: 'sibling' },
  spouse: { child: 'child' },
  sibling: { mother: 'mother', father: 'father', sibling: 'sibling' },
  mother: { father: 'spouse', sibling: 'child' },
  father: { mother: 'spouse', sibling: 'child' },
};
const find = (w: World, id: number) => w.lives?.find(l => l.id === id);
/** The same person in another story. */
function copy(from: Life, p: Person, to: Life, role: Role) {
  if (p.life === to.id || to.people.some(q => q.name === p.name && q.born === p.born)) return;
  const same: Person = { ...p, id: to.people.length + 1, role, warm: 0.6, of: [from.id, p.id] };
  if (role === 'mother' || role === 'father') same.role = p.fem ? 'mother' : 'father';
  to.people.push(same);
}
/** Turns to somebody out of a life that is already followed. Returns an error, or nothing. */
export function followRelation(w: World, lifeId: number, personId: number): string {
  const l = find(w, lifeId);
  const p = l?.people.find(q => q.id === personId);
  if (!l || !p) return NO.nobody;
  if (p.died) return `${p.name} is dead. The story of ${l.name} has what is left.`;
  if (p.tie) return followKnown(w, p.tie[0], p.tie[1]);
  const full = room(w);
  if (full) return full;
  const n = fresh(w, { name: p.name, fem: p.fem, born: p.born, cell: l.cell, cul: l.cul });
  const x = look(w, n);
  n.nature = n.nature.map(v => clamp(v + gauss(n) * 0.1, 0.05, 0.95));
  p.life = n.id;
  n.people.push({
    id: 1,
    name: l.name,
    fem: l.fem,
    role: BACK[p.role](l),
    born: l.born,
    died: l.died,
    warm: p.warm,
    note: `followed before, and the reason that ${p.name} is known`,
    near: p.near,
    life: l.id,
  });
  for (const [theirs, ours] of Object.entries(SHARED[p.role] ?? {}) as [Role, Role][]) {
    for (const q of l.people) if (q.role === theirs && q !== p) copy(l, q, n, ours);
  }
  if (x.age >= 12) {
    takeUp(x, p.role === 'pupil' || p.role === 'teacher' ? l.calling : '');
    n.skill = clamp((x.age - 14) * 0.02, 0.05, 0.8);
    n.last.calling = n.last.first = w.year;
  }
  if (x.age > 10 && !n.people.some(q => q.role === 'friend')) {
    meet(x, 'friend', PHRASE.sinceSmall, x.age, 0.5);
  }
  tell(
    x,
    0,
    `{n}, who ${ROLE_SAYS[p.role]} ${l.name}, is ${Math.floor(w.year - p.born)}${n.calling ? ', a {work}' : ''}, and has a whole life that nobody asked about until now`,
    undefined,
    true,
  );
  return '';
}
const ROLE_SAYS: Record<Role, string> = {
  mother: 'is the mother of',
  father: 'is the father of',
  sibling: 'grew up in the same bed as',
  friend: 'is a friend of',
  rival: 'cannot stand',
  love: 'is loved by',
  spouse: 'is married to',
  child: 'is a child of',
  teacher: 'taught',
  pupil: 'learned from',
};
/** Turns to somebody the history knows by name. */
export function followKnown(w: World, kind: TieKind, of: number): string {
  const s: Sitter | null = Object.hasOwn(TIES, kind) ? TIES[kind].find(w, of) : null;
  if (!s) return 'Nobody can be followed there. They are gone, or were never a person.';
  if (w.lives?.some(l => !l.died && l.tie?.[0] === kind && l.tie[1] === of && l.name === s.name)) {
    return `You are following ${s.name} already.`;
  }
  const full = room(w);
  if (full) return full;
  const l = fresh(w, s);
  Object.assign(l, {
    calling: s.calling,
    title: s.title,
    tie: [kind, of],
    fame: s.fame,
    money: s.money,
    skill: s.skill,
    since: w.year,
  });
  if (s.nature) l.nature = s.nature.map(v => clamp(v, 0.05, 0.95));
  // Whoever has a palace does not dream of a door.
  l.want = pick(l, ['known', 'peace', kind === 'master' ? 'master' : 'known']);
  l.last.calling = l.last.first = w.year;
  const x = look(w, l);
  const tie = TIES[kind];
  if ('circle' in tie) tie.circle(x, of);
  tie.year(x, of);
  meet(x, 'friend', 'known since they were small, and not afraid of them', x.age, 0.6);
  tell(
    x,
    0,
    `{n}, {work}, is ${w.year - l.born}. The chronicle has the dates. This is the rest of it`,
    undefined,
    true,
  );
  return '';
}
/** Brings two stories that share people back to one truth. Runs before the year of a life. */
export function agree(x: Scene) {
  const { w, l } = x;
  for (const p of l.people) {
    if (p.died) continue;
    const other = p.life ? find(w, p.life) : undefined;
    if (other?.died) lose(x, p, other.how);
    if (!p.of) continue;
    const home = find(w, p.of[0]);
    const same = home?.people.find(q => q.id === p.of![1]);
    if (same?.life && !p.life) p.life = same.life === l.id ? undefined : same.life;
    if (same?.died) lose(x, p, 'an illness');
    else if (!home || home.died) delete p.of;
  }
  const mate = l.people.find(p => p.role === 'spouse' && p.life && !p.died);
  const theirs = mate && find(w, mate.life!);
  if (theirs) for (const q of theirs.people) if (q.role === 'child' && !q.died) copy(theirs, q, l, 'child');
}
