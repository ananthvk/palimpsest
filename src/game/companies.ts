// What the page of a realm says about soldiers for hire: whom it pays now, and who came out of its own army.
import { P } from '../sim/core';
import { hiredBy, hiredSwords, type Company } from '../sim/companies';
import type { World } from '../sim/types';

export interface CompanyD {
  id: number;
  name: string;
  captain: string;
  men: number;
  since: number;
  /** What it is doing, in words with references. */ now: string;
  log: [number, string][];
}
export interface CompaniesD {
  hired: CompanyD[];
  /** How much stronger the army is for it, in parts of a hundred. */ help: number;
  /** Companies that this realm sent home without wages. */ ours: CompanyD[];
}
function companyD(w: World, c: Company): CompanyD {
  const s = c.serves;
  const owed = s?.owed ? `, and has not been paid for ${s.owed === 1 ? 'a year' : `${s.owed} years`}` : '';
  return {
    id: c.id,
    name: `The ${c.name}`,
    captain: c.captain.name,
    men: Math.max(100, Math.round(c.men * 10) * 100),
    since: c.y,
    now: c.end
      ? c.end.how
      : s
        ? `In the service of ${P(w.pol[s.pol])} against ${P(w.pol[s.foe])} since ${s.y}${owed}`
        : 'Looking for work',
    log: c.log.slice(-8),
  };
}
export function realmCompanies(w: World, pol: number): CompaniesD | null {
  const p = w.pol[pol];
  if (!w.companies || !p) return null;
  const hired = p.died ? [] : hiredBy(w, pol).map(c => companyD(w, c));
  const ours = w.companies.all
    .filter(c => c.from === pol)
    .slice(-5)
    .reverse()
    .map(c => companyD(w, c));
  if (!hired.length && !ours.length) return null;
  return { hired, ours, help: Math.round(hiredSwords(w, p) * 100) };
}
