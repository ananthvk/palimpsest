// What poets write about. A great work has a subject, and the subject is something that really happened to these people, or
// something they can see from the window. Which one is chosen depends on how much of it there was and how long ago.
import { P, V, the } from './core';
import { hash, wpick } from './rng';
import { look, somebody } from './trades';
import type { City, World } from './types';

/** A poem or a play that everybody knows. */
export interface Work {
  name: string;
  by: string;
  city: number;
  cul: number;
  y: number;
  about: string;
}
export interface Subject {
  /** The form it calls for, in order of preference. */ forms: string[];
  /** After "of": what the work is called after. */ of: string;
  /** What it is about, as a whole sentence without its full stop. */ about: string;
  weight: number;
}
/** How much is left of a thing after some years: it takes a while to become a poem, and then it fades. */
const ripe = (years: number) => (years < 3 ? 0.3 : years < 60 ? 1 : 60 / years);

function wars(w: World, cul: number): Subject[] {
  const out: Subject[] = [];
  for (let k = w.wars.length - 1; k >= 0 && k > w.wars.length - 60; k--) {
    const x = w.wars[k];
    if (!x || !x.to || x.dead < 8) continue;
    const [a, d] = [w.pol[x.a[0]], w.pol[x.d[0]]];
    const ours = a.cul === cul ? a : d.cul === cul ? d : null;
    if (!ours) continue;
    const other = ours === a ? d : a;
    const fell = ours.died && ours.died <= x.to + 1;
    const years = Math.max(1, x.to - x.from);
    out.push({
      forms: fell ? ['Lament', 'Last Song'] : years > 12 ? ['Long Song', 'Book'] : ['Song', 'Book'],
      of: fell ? the(ours.name) : years > 12 ? `the ${years} Years` : `the War with ${the(other.name)}`,
      about: fell
        ? `It is about how ${P(ours)} fell in ${x.to}`
        : `It is about the war of ${x.from} between ${P(a)} and ${P(d)}, and mostly about the people who did not come back from it`,
      weight: Math.sqrt(x.dead) * (fell ? 2 : 1) * ripe(w.year - x.to),
    });
  }
  return out;
}
const BLOWS: Partial<Record<string, [form: string, of: string, about: string]>> = {
  flood: ['Book', 'the High Water', 'the flood'],
  sunk: ['Lament', 'the Drowned', 'the night the ground sank'],
  quake: ['Song', 'the Cracked Bell', 'the earthquake'],
  volcano: ['Lament', 'the Black Snow', 'the mountain that broke open'],
  wave: ['Lament', 'the Morning Tide', 'the wave'],
  plague: ['Book', 'the Marked Doors', 'the plague'],
  drought: ['Song', 'the Empty Wells', 'the drought'],
  cold: ['Song', 'the Long Winter', 'the winter'],
  fire: ['Lament', 'the Red Hills', 'the fire'],
  star: ['Song', 'the Fallen Star', 'the stone that fell from the sky'],
  locusts: ['Song', 'the Eaten Fields', 'the locusts'],
};
function blows(w: World, cul: number): Subject[] {
  const out: Subject[] = [];
  for (const t of w.tales ?? []) {
    const it = BLOWS[t.k];
    if (!it || t.p !== cul) continue;
    out.push({
      forms: [it[0]],
      of: t.of ? w.cities[t.of].name : it[1],
      about: `It is about ${it[2]} of ${t.y}`,
      weight: (t.k === 'drought' || t.k === 'cold' ? 0.8 : 3) * ripe(w.year - t.y),
    });
  }
  return out;
}
function rulers(w: World, t: City): Subject[] {
  const p = w.own[t.cell] ? w.pol[w.own[t.cell]] : null;
  const out: Subject[] = [];
  for (const r of p?.reigns.slice(-12) ?? []) {
    const long = r.to - r.from;
    const much = (r.mad ? 3 : 0) + (r.ep ? 2 : 0) + (long > 35 ? 1.5 : 0) + (r.won > 2 ? 2 : 0);
    if (!much) continue;
    out.push({
      forms: r.mad ? ['Comedy', 'Tragedy'] : r.won > 2 ? ['Song', 'Deeds'] : ['Life', 'Book'],
      of: r.name,
      about: r.mad
        ? `It is about ${r.name}, who ruled ${P(p!)} until ${r.to} and was not well. It is careful to be set in another country`
        : `It is about ${r.name}, who ruled ${P(p!)} for ${Math.max(1, long)} years`,
      weight: much * ripe(w.year - r.to),
    });
  }
  return out;
}
function strangers(w: World, t: City): Subject[] {
  return (w.flight?.all ?? [])
    .filter(q => !q.end && q.to === t.id && q.came > 1)
    .map(q => ({
      forms: ['Journey', 'Road'],
      of: `Those from ${w.cities[q.from].name}`,
      about: `It is about the people who left ${V(w.cities[q.from])} in ${q.y} and live in ${V(t)} now. They say it gets the shoes right`,
      weight: Math.sqrt(q.came) * ripe(w.year - q.y),
    }));
}
function beasts(w: World, t: City): Subject[] {
  return (w.lairs ?? [])
    .filter(q => q.dead > 0.5 && !q.sea && Math.abs(w.m.sx[q.cell] - w.m.sx[t.cell]) < 14 && Math.abs(w.m.sy[q.cell] - w.m.sy[t.cell]) < 14)
    .map(q => ({
      forms: ['Song', 'Riddles'],
      of: q.name,
      about: q.gone ? `It is about ${q.name}, and what it was like before ${q.gone}` : `It is about ${q.name}, who is still alive, and has not been sent a copy`,
      weight: 2 + Math.sqrt(q.dead),
    }));
}
/** When nothing much has happened there is always the view, and somebody at work in it. */
function view(w: World, t: City): Subject[] {
  const s = look(w, t);
  const who = somebody(w, t).replace(/^an? /, '');
  const sight = s.sea ? 'the Harbour' : s.river ? 'the Slow River' : s.dry ? 'the Dust' : s.cold ? 'the Short Day' : s.wet ? 'the Rain' : 'the Low Hills';
  return [
    { forms: ['Song', 'Year', 'Book'], of: sight, about: `Nothing happens in it, for ${200 + (hash(w.year, t.id, 3) % 700)} pages, and people cry at the end`, weight: 0.8 },
    { forms: ['Loves', 'Complaint', 'Day'], of: `the ${who.replace(/(^|\s)\S/g, x => x.toUpperCase())}`, about: `It is about one ${who} of ${V(t)}, whom several people claim to have known`, weight: 1.2 },
  ];
}
const MOST = 160;
/** Writes it down in the memory of the world. */
export function publish(w: World, t: City, by: string): Work {
  const s = subject(w, t);
  const x: Work = { name: s.name, by, city: t.id, cul: w.cul[t.cell], y: w.year, about: s.about };
  const all = (w.works ??= []);
  all.push(x);
  if (all.length > MOST) all.shift();
  return x;
}
/** What somebody who writes in this town today would write about. Drawn by weight, so that great things are not the only ones. */
function subject(w: World, t: City): Subject & { name: string } {
  const cul = w.cul[t.cell];
  const all = [...wars(w, cul), ...blows(w, cul), ...rulers(w, t), ...strangers(w, t), ...beasts(w, t), ...view(w, t)];
  const taken = new Set((w.works ?? []).map(x => x.name));
  const named = all.flatMap(x => x.forms.map(f => ({ ...x, name: `the ${f} of ${x.of}`, weight: x.weight / x.forms.length }))).filter(x => !taken.has(x.name));
  return wpick(w, named, x => x.weight) ?? { ...all[all.length - 1], name: `the Second Book of ${t.name}` };
}
