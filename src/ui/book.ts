// Binds the chronicle into a book: one chapter for each age, each with a map of its day. One file, no scripts, ready to print.
import { E } from './engine';
import { cityWords, drawCity } from '../render/skyline';
import type { CityD, CultureD, RecordD, ReligionD } from '../protocol';
import type { Ev } from '../sim/types';
const esc = (s: string) =>
  s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const rich = (s: string) => esc(s).replace(/\[\[\w+\|([^\]]+)\]\]/g, '<b>$1</b>');
const the = (n: string) => (/ /.test(n) ? `the ${n}` : n);
function plate(y: number): string {
  const m = E.m!;
  const k = Math.max(0, E.ar.index(y));
  const l = E.ar.at(k);
  const S = 4;
  const c = document.createElement('canvas');
  const small = document.createElement('canvas');
  small.width = m.w;
  small.height = m.h;
  const g = small.getContext('2d')!;
  const im = g.createImageData(m.w, m.h);
  const edge = new Uint8Array(m.n);
  for (let i = 0; i < m.n; i++) {
    const o = l.own[i];
    const v = o ? (E.pols.get(o)?.color ?? 0xcccccc) : 0xe6ddc6;
    const sea = !m.land[i];
    const q = sea ? 0x9dbcc4 : v;
    const sh = sea ? 1 : 0.9 + Math.min(0.12, m.elev[i] * 0.12);
    im.data[i * 4] = Math.min(255, ((q >> 16) & 255) * sh);
    im.data[i * 4 + 1] = Math.min(255, ((q >> 8) & 255) * sh);
    im.data[i * 4 + 2] = Math.min(255, (q & 255) * sh);
    im.data[i * 4 + 3] = 255;
    const r = i + 1;
    const d = i + m.w;
    if (
      (r % m.w && (l.own[r] !== o || m.land[r] !== m.land[i])) ||
      (d < m.n && (l.own[d] !== o || m.land[d] !== m.land[i]))
    ) {
      edge[i] = 1;
    }
  }
  g.putImageData(im, 0, 0);
  c.width = m.w * S;
  c.height = m.h * S;
  const o = c.getContext('2d')!;
  o.imageSmoothingEnabled = false;
  o.drawImage(small, 0, 0, c.width, c.height);
  o.strokeStyle = 'rgba(22,49,59,.75)';
  o.lineWidth = 1;
  o.beginPath();
  for (let i = 0; i < m.n; i++) {
    if (!edge[i]) continue;
    const x = i % m.w;
    const yy = Math.floor(i / m.w);
    const a = l.own[i];
    const q = m.land[i];
    if (x + 1 < m.w && (l.own[i + 1] !== a || m.land[i + 1] !== q)) {
      o.moveTo((x + 1) * S, yy * S);
      o.lineTo((x + 1) * S, (yy + 1) * S);
    }
    if (i + m.w < m.n && (l.own[i + m.w] !== a || m.land[i + m.w] !== q)) {
      o.moveTo(x * S, (yy + 1) * S);
      o.lineTo((x + 1) * S, (yy + 1) * S);
    }
  }
  o.stroke();
  const sum = new Map<number, [number, number, number]>();
  for (const i of m.landCells) {
    const p = l.own[i];
    if (!p) continue;
    const t = sum.get(p) ?? [0, 0, 0];
    t[0] += i % m.w;
    t[1] += Math.floor(i / m.w);
    t[2]++;
    sum.set(p, t);
  }
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  o.lineJoin = 'round';
  const put: number[][] = [];
  for (const [p, t] of [...sum].sort((a, b) => b[1][2] - a[1][2]).slice(0, 12)) {
    if (t[2] < 40) continue;
    const s = Math.min(30, 9 + Math.sqrt(t[2]) * 0.8);
    o.font = `700 ${s}px Georgia, serif`;
    o.lineWidth = 4;
    o.strokeStyle = 'rgba(247,246,238,.85)';
    o.fillStyle = '#16313b';
    const X = (t[0] / t[2]) * S;
    const Y = (t[1] / t[2]) * S;
    const n = E.polName(p, y);
    const hw = o.measureText(n).width / 2 + 3;
    const x = Math.max(hw, Math.min(c.width - hw, X));
    const box = [x - hw, Y - s * 0.6, x + hw, Y + s * 0.6];
    if (put.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
    put.push(box);
    o.strokeText(n, x, Y);
    o.fillText(n, x, Y);
  }
  return c.toDataURL('image/jpeg', 0.86);
}
/** A paragraph on how things stood when an age opened. */
function scene(y: number): string {
  const k = E.ar.index(y);
  const a = E.ar.pols[k];
  const m = E.m!;
  if (!a) return '';
  const all: [number, number][] = [];
  for (let i = 0; i < a.length; i += 3) all.push([a[i], a[i + 1]]);
  all.sort((p, q) => q[1] - p[1]);
  if (!all.length) return 'No one ruled anyone. There were only fields, and the people in them.';
  const L = m.landCells.length;
  const l = E.ar.at(k);
  const rel = new Map<number, number>();
  for (const i of m.landCells) rel.set(l.rel[i], (rel.get(l.rel[i]) ?? 0) + l.pop[i]);
  const f = [...rel].filter(([r]) => !E.rels.get(r)?.folk).sort((p, q) => q[1] - p[1])[0];
  const pc = (n: number) => {
    const v = (100 * n) / L;
    return v < 1 ? 'a sliver of the land' : `${Math.round(v)}% of the land`;
  };
  let s =
    all.length === 1
      ? `There was one realm in the world, ${the(E.polName(all[0][0], y))}.`
      : `There were ${all.length} realms. The largest, ${the(E.polName(all[0][0], y))}, held ${pc(all[0][1])}, and ${the(E.polName(all[1][0], y))} came next.`;
  if (f && f[1] > 0) s += ` The most followed of the great faiths was ${the(E.rels.get(f[0])?.name ?? '')}.`;
  return s;
}
/** What the living peoples say and sing, and what the living faiths believe. */
async function voices(): Promise<string> {
  const big = <T extends { pop: number }>(a: Iterable<T>, ok: (x: T) => boolean, n: number) =>
    [...a]
      .filter(ok)
      .sort((p, q) => q.pop - p.pop)
      .slice(0, n);
  const hue = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
  const head = (n: string, c: number) => `<h3 style="border-color:${hue(c)}">${esc(n)}</h3>`;
  const cu = (
    await Promise.all(big(E.culs.values(), c => !c.died, 7).map(c => E.ask<CultureD>('culture', c.id)))
  ).filter(x => !!x);
  const re = (
    await Promise.all(
      big(E.rels.values(), r => !r.died && !r.folk, 6).map(r => E.ask<ReligionD>('religion', r.id)),
    )
  ).filter(x => x !== null && x !== undefined && !!x.creed);
  const a = cu.map(
    d =>
      `<article>${head(`The ${d.v.name}`, d.v.color)}${d.lore.sayings
        .slice(0, 3)
        .map(q => `<p><q>${rich(q.s)}</q><br><small>${rich(q.m)}.</small></p>`)
        .join(
          '',
        )}${d.lore.song ? `<p>They sing about ${rich(d.lore.song.about)}:</p><blockquote>${d.lore.song.lines.map(([x, y]) => `<p><i>${esc(x)}</i><br><small>${esc(y)}</small></p>`).join('')}</blockquote>` : ''}</article>`,
  );
  const b = re.map(
    d =>
      d &&
      `<article>${head(d.v.name, d.v.color)}<p>${esc(d.creed!.story)}</p>${d.creed!.days.map(q => `<p><b>${esc(q.n)}.</b> ${rich(q.s)}.</p>`).join('')}</article>`,
  );
  const towns = (
    await Promise.all(
      [...E.cities.values()]
        .filter(c => !c.dead)
        .sort((p, q) => q.pop - p.pop)
        .slice(0, 5)
        .map(c => E.ask<CityD>('city', c.id)),
    )
  ).filter(x => x !== null && x !== undefined);
  const views = towns.map(d => {
    if (!d) return '';
    const c = document.createElement('canvas');
    drawCity(c, d.view, 3);
    return `<article>${head(d.v.name, d.view.color)}<img src="${c.toDataURL('image/png')}" alt="${esc(cityWords(d.view))}"><p>${esc(cityWords(d.view))}. Founded in year ${d.v.founded}${d.v.past.length ? `, and once called ${esc(d.v.past[d.v.past.length - 1].name)}` : ''}.</p></article>`;
  });
  return `${views.length ? `<section><h2>The greatest cities</h2>${views.join('')}</section>` : ''}${a.length ? `<section><h2>What the peoples say and sing</h2>${a.join('')}</section>` : ''}${b.length ? `<section><h2>What the faiths believe</h2>${b.join('')}</section>` : ''}`;
}
export async function saveBook() {
  const f = E.f;
  if (!f || !E.m || E.ar.years.length < 3) {
    E.note('Let some history happen first.', 'bad');
    return;
  }
  const recs = (await E.ask<RecordD[]>('records', 0)) ?? [];
  const told = await voices();
  const ages = E.eras.length ? E.eras.map(e => ({ y: e.y, n: e.n })) : [];
  const y0 = E.ar.years[0];
  if (!ages.length || ages[0].y > y0 + 30) ages.unshift({ y: y0, n: 'Before the Ages' });
  const seed = E.save?.cfg.seed ?? 0;
  const chapters = ages.map((a, i) => {
    const end = ages[i + 1]?.y ?? f.year + 1;
    const all = E.evs.filter(e => e.y >= a.y && e.y < end && e.k !== 'era' && e.i >= 2);
    const mid = Math.min(a.y + Math.floor((Math.min(end, f.year) - a.y) / 2), f.year);
    const seen = new Set<Ev>([...all].sort((p, q) => q.i - p.i || p.y - q.y).slice(0, 16));
    const list = all.filter(e => seen.has(e));
    return `<section><h2><small>Chapter ${i + 1}</small>${esc(a.n)}</h2><p class="y">Year ${a.y} to ${Math.min(end, f.year)}</p><img src="${plate(mid)}" alt="Map of the realms in this age"><p class="scene">${`${`In year ${mid}, `}${esc(
      scene(mid),
    )
      .replace(/^There/, 'there')
      .replace(
        /^No one/,
        'no one',
      )}`}</p>${list.length ? `<dl>${list.map(e => `<dt>${e.y}</dt><dd>${rich(e.s.replace(/\.$/, ''))}.</dd>`).join('')}</dl>` : '<p>The chroniclers found nothing worth the ink.</p>'}</section>`;
  });
  const top = [...E.pols.values()].sort((a, b) => b.peak - a.peak)[0];
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>The history of world ${seed}</title><style>body{font:18px/1.55 "Alegreya",Georgia,serif;color:#16313b;background:#eef3ef;max-width:42rem;margin:0 auto;padding:8vh 22px}header{min-height:60vh;display:grid;align-content:center;gap:14px}h1{font-size:clamp(2.6rem,9vw,4.4rem);line-height:1;margin:0}h2{font-size:2rem;line-height:1.1;margin:4.5rem 0 .2rem}h2 small{display:block;font:italic 1.05rem Georgia,serif;color:#5b7279;margin-bottom:.3rem}.y{margin:0 0 1rem;font-style:italic;color:#5b7279}img{width:100%;border-radius:4px;display:block}.scene{font-size:1.1rem}dl{display:grid;grid-template-columns:3.2rem 1fr;gap:.45rem .8rem}dt{color:#a8324a;font-weight:700;font-variant-numeric:lining-nums}dd{margin:0}.rec{grid-template-columns:11rem 1fr}h3{font-size:1.35rem;margin:2.4rem 0 .6rem;padding-left:.6rem;border-left:7px solid}article p{margin:.5rem 0}small{color:#5b7279}q{font-size:1.1rem}blockquote{margin:.8rem 0;padding-left:1.1rem;border-left:3px solid #d9a322}@media print{article{break-inside:avoid}body{background:#fff;padding:0}section{break-before:page}}@media(max-width:560px){.rec{grid-template-columns:1fr;gap:.1rem}.rec dd{margin-bottom:.6rem}}</style><header><h1>The History of World ${seed}</h1><p>From the first fields to year ${f.year}, in ${ages.length} ${ages.length === 1 ? 'age' : 'ages'}. ${E.pols.size} realms rose in it${top ? `, and none stood larger than ${esc(the(top.name))}` : ''}.</p></header>${chapters.join('')}${told}<section><h2>The book of records</h2><dl class="rec">${recs.map(r => `<dt>${esc(r.t)}</dt><dd>${rich(r.s)}.</dd>`).join('')}</dl><p>None of this was written by anyone. It happened in a world made by Elsewhen.</p></section></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `elsewhen-${seed}-history.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  E.note(`The book is bound: ${ages.length} chapters.`, 'good');
}
