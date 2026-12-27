import { pileUp } from '../shared/deck';
import { plates, stops } from './press';

const root = document.documentElement;
const all = <T extends Element>(s: string, el: ParentNode = document) => [
  ...el.querySelectorAll<T>(s),
];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

const buttons = all<HTMLButtonElement>('button[data-ink]');
function print(ink: string) {
  root.dataset.ink = ink;
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.ink === ink));
}
for (const b of buttons) b.addEventListener('click', () => print(b.dataset.ink!));

// Where the browser can't tie movement to scrolling by itself, the plates slide in once
if (!CSS.supports('animation-timeline: view()')) {
  root.classList.add('once');
  const seen = new IntersectionObserver(
    (list) => list.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
    { threshold: 0.35 },
  );
  all('.art .sheet, .strip .sheet').forEach((el) => seen.observe(el));
}

const links = all<HTMLAnchorElement>('nav a[href^="#"]');
const parts = all<HTMLElement>('.read > section');
const inMenu: Record<string, string> = { smaller: 'projects', certificates: 'skills' };
function menu() {
  const id = parts.findLast((p) => p.getBoundingClientRect().top < innerHeight * 0.5)?.id;
  const now = id ? (inMenu[id] ?? id) : 'projects';
  for (const a of links)
    if (a.hash === `#${now}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

const sections = all<HTMLElement>('.pin > section');
const halves = sections.flatMap((el, card) =>
  all<HTMLElement>('.half', el).map((half, side) => ({ half, card, side })),
);
const fitsIn = (el: HTMLElement) =>
  el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;

pileUp({
  ids: () => stops(narrow.matches).map((s) => s.ids),
  ms: 850,
  cards: halves.map(({ half }) => half),
  shows(k) {
    const { card, side } = halves[k];
    const first = stops(narrow.matches).findIndex((s) => s.card === card);
    return narrow.matches ? first + side : first;
  },
  fits: () =>
    all<HTMLElement>('.pin .words, .pin .intro, .pin .index').every((el) => {
      const box = el.closest('section')!;
      const under = parseFloat(getComputedStyle(box).paddingBottom);
      const { top, bottom } = el.getBoundingClientRect();
      const home = box.getBoundingClientRect();
      return fitsIn(el) && bottom - home.top <= innerHeight - under + 1 && top - home.top >= 50;
    }) && all<HTMLElement>('.art').every((el) => el.clientHeight > 130),
  measure() {
    if (narrow.matches) print('both');
  },
  move(q) {
    const at = calm.matches ? Math.round(q) : q;
    sections.forEach((el, k) => {
      const { pink, blue, see, build, name } = plates(narrow.matches, at, k);
      const here = Math.min(Math.abs(pink), Math.abs(blue)) < 125 || see + build + name > 0;
      el.classList.toggle('gone', !here);
      if (!here) return;
      el.style.setProperty('--pink', `${pink.toFixed(2)}vw`);
      el.style.setProperty('--blue', `${blue.toFixed(2)}vw`);
      el.style.setProperty('--see', see.toFixed(3));
      el.style.setProperty('--build', build.toFixed(3));
      el.style.setProperty('--name', name.toFixed(3));
      for (const { half, card, side } of halves)
        if (card === k) half.classList.toggle('faded', (side ? build : see) < 0.5);
    });
    menu();
  },
});
menu();
addEventListener('scroll', menu, { passive: true });

// Pull the inks apart by hand. They go back into place when you let go
for (const el of all<HTMLElement>('.art, h1')) {
  let from: [number, number] | null = null;
  const put = (x: number, y: number) => {
    el.style.setProperty('--dx', `${x}px`);
    el.style.setProperty('--dy', `${y}px`);
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button || !root.classList.contains('live')) return;
    from = [e.clientX, e.clientY];
    el.classList.remove('back');
    el.classList.add('held');
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (from) put(e.clientX - from[0], e.pointerType === 'mouse' ? e.clientY - from[1] : 0);
  });
  const drop = () => {
    if (!from) return;
    from = null;
    el.classList.remove('held');
    if (!calm.matches) el.classList.add('back');
    put(0, 0);
  };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  el.addEventListener('transitionend', () => el.classList.remove('back'));
}
