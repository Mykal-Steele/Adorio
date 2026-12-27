import { reading, seen } from './where';

const root = document.documentElement;
const all = <T extends Element>(q: string) => [...document.querySelectorAll<T>(q)];

// Panels with something that moves wait in their earlier state and play once
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const panels = all<SVGElement>('main svg').filter((s) => s.querySelector('.m'));
  const done = new Set<string>();
  const watch = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const part = Math.max(e.intersectionRatio, e.intersectionRect.height / (innerHeight * 1.2));
        if (!seen(String(panels.indexOf(e.target as SVGElement)), part, done)) continue;
        e.target.classList.add('on');
        watch.unobserve(e.target);
      }
    },
    { threshold: [0.25, 0.4, 0.55, 0.7, 0.85] },
  );
  for (const p of panels) {
    // What someone has already scrolled past stays finished
    if (p.getBoundingClientRect().bottom < 0) p.classList.add('on');
    else watch.observe(p);
  }
  root.classList.add('moves');
}

// The menu marks the part you're at, and which of the ten projects
const parts: Record<string, string> = { smaller: 'projects', certificates: 'skills' };
const sections = all<HTMLElement>('main > section');
const stories = all<HTMLElement>('.story');
const menu = all<HTMLAnchorElement>('.top nav a[href^="#"]');
const where = document.querySelector<HTMLElement>('.where')!;
let tops: [string, number][] = [];
let at = '';

const mark = () => {
  const now = reading(tops, scrollY, innerHeight);
  if (now === at) return;
  at = now;
  const story = stories.findIndex((s) => s.id === now);
  const part = story >= 0 ? 'projects' : (parts[now] ?? now);
  for (const a of menu)
    if (a.hash === `#${part}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  where.hidden = story < 0;
  where.textContent =
    story < 0 ? '' : ` ${story + 1} of ${stories.length}, ${stories[story].dataset.name}`;
};
const measure = () => {
  tops = sections.map((s) => [s.id, s.getBoundingClientRect().top + scrollY]);
  mark();
};
new ResizeObserver(measure).observe(document.body);
addEventListener('scroll', mark, { passive: true });
