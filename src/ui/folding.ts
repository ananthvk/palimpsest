// Long pages on a small screen. Every section with a heading folds up to that heading, and a press opens it. What was
// opened stays open on every page with that heading, also after closing the game. Sections come from many files and know
// nothing of this: the page is watched, and marks are set on it. On a wide screen everything is open.
import { useEffect, type RefObject } from 'react';
import { recall, remember } from './settings';
import './css/folding.css';

const KEPT = 'open-sections';
const narrow = matchMedia('(max-width: 860px)');
const opened = new Set<string>(recall<string[]>(KEPT, []));

/** The heading without names and numbers, so that it is the same on the next page. */
const nameOf = (h: Element) => (h.textContent ?? '').replace(/[\d,.]+/g, '').trim();
const headings = (page: Element) => page.querySelectorAll<HTMLElement>('section > h3:first-child');

function mark(page: Element) {
  let first = true;
  for (const h of headings(page)) {
    const box = h.parentElement!;
    // Nothing to fold away under it, or it stands inside another section.
    if (box.childElementCount < 2 || box.parentElement?.closest('section')) continue;
    const open = !narrow.matches || opened.has(nameOf(h)) || (first && !opened.has(`shut ${nameOf(h)}`));
    first = false;
    const state = narrow.matches ? (open ? 'open' : 'shut') : '';
    if (box.dataset.fold === state) continue;
    box.dataset.fold = state;
    if (!state) {
      h.removeAttribute('role');
      h.removeAttribute('tabindex');
      continue;
    }
    h.setAttribute('role', 'button');
    h.setAttribute('tabindex', '0');
    h.setAttribute('aria-expanded', `${open}`);
  }
}
/** Makes the sections of a page fold on small screens. */
export function useFolding(page: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    const again = () => mark(el);
    const press = (e: Event) => {
      if (!narrow.matches) return;
      if (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as Element;
      const h = target.closest('section > h3:first-child');
      const fold = h?.parentElement?.dataset.fold;
      if (!h || !fold || target.closest('a, button')) return;
      e.preventDefault();
      const name = nameOf(h);
      if (fold === 'open') {
        opened.delete(name);
        opened.add(`shut ${name}`);
      } else {
        opened.add(name);
        opened.delete(`shut ${name}`);
      }
      remember(KEPT, [...opened]);
      again();
    };
    again();
    // Sections arrive one by one, as their answers come in.
    const watch = new MutationObserver(again);
    watch.observe(el, { childList: true, subtree: true });
    narrow.addEventListener('change', again);
    el.addEventListener('click', press);
    el.addEventListener('keydown', press);
    return () => {
      watch.disconnect();
      narrow.removeEventListener('change', again);
      el.removeEventListener('click', press);
      el.removeEventListener('keydown', press);
    };
  }, [page, key]);
}
