import { pileUp } from '../shared/deck';
import { cut, ids } from './turn';
import { reading, seen } from './where';

const root = document.documentElement;
const all = <T extends Element>(q: string) => [...document.querySelectorAll<T>(q)];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const windows = all<HTMLElement>('[data-window]');

// Panels with something that moves wait in their earlier state and play when you get there
if (!calm) root.classList.add('moves');
const moving = all<SVGElement>('main svg').filter((s) => s.querySelector('.m'));
const button = (svg: Element) => svg.closest('.cell')?.querySelector<HTMLButtonElement>('.does');
const play = (svg: Element, on: boolean) => {
  svg.classList.toggle('on', on);
  const b = button(svg);
  if (b) b.textContent = (on ? b.dataset.undo : b.dataset.again)!;
};
// Undo what happened in a drawing, or let it happen again
for (const svg of moving) {
  const cell = svg.closest<HTMLElement>('.cell');
  if (!cell) continue;
  const turn = () => play(svg, !svg.classList.contains('on'));
  svg.addEventListener('click', turn);
  button(svg)?.addEventListener('click', turn);
  svg.closest('.art')!.classList.add('press-me');
}

const live = () => root.classList.contains('live');
if (calm) for (const svg of moving) play(svg, true);
else {
  const done = new Set<string>();
  const watch = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (live() && e.target.closest('.pin')) continue;
        const part = Math.max(e.intersectionRatio, e.intersectionRect.height / (innerHeight * 1.2));
        if (!seen(String(moving.indexOf(e.target as SVGElement)), part, done)) continue;
        play(e.target, true);
        watch.unobserve(e.target);
      }
    },
    { threshold: [0.25, 0.4, 0.55, 0.7, 0.85] },
  );
  for (const p of moving) watch.observe(p);
}

const fits = () =>
  windows.every((w) => {
    const page = w.querySelector<HTMLElement>('.page')!;
    const box = page.getBoundingClientRect();
    return [...page.querySelectorAll('h1, h2, p, dd, li, .art, .links, .does')].every((el) => {
      const { top, bottom, left, right, height } = el.getBoundingClientRect();
      if (!height) return true;
      return (
        bottom <= box.bottom + 1 &&
        top >= box.top + 50 &&
        left >= box.left &&
        right <= box.right + 1
      );
    });
  });

// The menu marks the part you're at, and which of the ten projects
const parts: Record<string, string> = { smaller: 'projects', certificates: 'skills' };
const sections = all<HTMLElement>('main section');
const stories = all<HTMLElement>('.story').map((s) => ({ id: s.id, name: s.dataset.name }));
const menu = all<HTMLAnchorElement>('.top nav a[href^="#"]');
const where = document.querySelector<HTMLElement>('.where')!;
let tops: [string, number][] = [];
let at = '';
let place = 0;
const names = ids();
const below = all('.read > section').map((s) => s.id);

const mark = () => {
  const read = tops.filter(([id]) => below.includes(id));
  const under = live() && (read[0]?.[1] ?? Infinity) > scrollY + innerHeight / 3;
  const now = under
    ? names.slice(0, place + 1).findLast(Boolean) || 'top'
    : reading(tops, scrollY, innerHeight);
  if (now === at) return;
  at = now;
  const story = stories.findIndex((s) => s.id === now);
  const part = story >= 0 ? 'projects' : (parts[now] ?? now);
  for (const a of menu)
    if (a.hash === `#${part}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  where.hidden = story < 0;
  where.textContent = story < 0 ? '' : ` ${story + 1} of ${stories.length}, ${stories[story].name}`;
};
const measure = () => {
  tops = sections.filter((s) => s.id).map((s) => [s.id, s.getBoundingClientRect().top + scrollY]);
  mark();
};
let shown = -1;
pileUp({
  ids,
  gap: 60,
  ms: 900,
  cards: windows,
  fits() {
    windows.forEach((w) => {
      w.style.removeProperty('--open');
      w.style.removeProperty('--gone');
      w.classList.remove('hidden');
    });
    return fits();
  },
  move(q) {
    const at = calm ? Math.round(q) : q;
    windows.forEach((w, k) => {
      const open = cut(at, k);
      const gone = cut(at, k + 1);
      const here = open > 0 && gone < 1;
      w.classList.toggle('hidden', !here);
      if (!here) return;
      w.style.setProperty('--open', open.toFixed(4));
      w.style.setProperty('--gone', gone.toFixed(4));
    });
    // What happens in a drawing happens when its window is nearly open, every time
    const now = Math.round(at);
    if (now !== shown) {
      shown = now;
      if (!calm)
        for (const svg of moving) {
          const k = windows.indexOf(svg.closest<HTMLElement>('[data-window]')!);
          if (k >= 0)
            setTimeout(() => shown === now && play(svg, k === now), k === now ? 380 : 700);
        }
    }
    place = now;
    mark();
  },
});

new ResizeObserver(measure).observe(document.body);
addEventListener('scroll', mark, { passive: true });
