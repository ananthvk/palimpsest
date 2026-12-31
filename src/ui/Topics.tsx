// Finding one's way on a long page: a row of its topics that stays in sight, and on a phone a button that gives the page
// more of the screen.
import { useEffect, useState, type RefObject } from 'react';
import { recall, remember } from './settings';
import './css/topics.css';

const parts = (page: Element) => [...page.querySelectorAll<HTMLElement>('.topic')].filter(t => t.querySelector('section'));

/** The topics that have something to say on this page. A press goes there. */
export function Topics({ page }: { page: RefObject<HTMLElement | null> }) {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    const again = () => {
      const now = parts(el).map(t => t.dataset.topic!);
      setNames(old => (old.join() === now.join() ? old : now));
    };
    again();
    // Sections arrive one by one, as their answers come in.
    const watch = new MutationObserver(again);
    watch.observe(el, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [page]);
  if (names.length < 2) return null;
  const go = (name: string) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const to = parts(page.current!).find(t => t.dataset.topic === name);
    to?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  };
  return (
    <nav className="topics" aria-label="Topics on this page">
      {names.map(n => (
        <button key={n} onClick={() => go(n)}>
          {n}
        </button>
      ))}
    </nav>
  );
}
const KEPT = 'tall-page';
/** Gives the page most of a small screen, or gives the map its place back. */
export function Taller() {
  const [tall, setTall] = useState(() => recall<boolean>(KEPT, false));
  useEffect(() => {
    document.documentElement.toggleAttribute('data-tall', tall);
    remember(KEPT, tall);
    return () => document.documentElement.removeAttribute('data-tall');
  }, [tall]);
  return (
    <button className="taller" aria-pressed={tall} onClick={() => setTall(!tall)}>
      {tall ? 'Shrink' : 'Enlarge'}
    </button>
  );
}
