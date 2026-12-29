import type { Gov } from '../sim/types';
export const GOV_LABEL: Record<Gov, string> = { tribe: 'Tribal confederacy', 'city-state': 'City-state', chiefdom: 'Chiefdom', kingdom: 'Kingdom', empire: 'Empire', republic: 'Republic', theocracy: 'Theocracy', horde: 'Horde', nation: 'Nation-state', union: 'Union of republics' };
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** Populations are held in thousands. */
export const millions = (k: number) => (k >= 1e6 ? `${(k / 1e6).toFixed(2)} billion` : k >= 1e4 ? `${Math.round(k / 1e3)} million` : k >= 1e3 ? `${(k / 1e3).toFixed(1)} million` : k >= 1 ? `${Math.round(k)},000` : `${Math.max(0, Math.round(k * 1000))}`);
