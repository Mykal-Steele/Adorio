const root = document.documentElement;
const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-ink]')];
for (const b of buttons)
  b.addEventListener('click', () => {
    root.dataset.ink = b.dataset.ink;
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === b));
  });

// Where the browser can't tie movement to scrolling by itself, the plates slide in once
if (!CSS.supports('animation-timeline: view()')) {
  root.classList.add('once');
  const seen = new IntersectionObserver(
    (list) => list.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
    { threshold: 0.35 },
  );
  document.querySelectorAll('.art .sheet, .strip .sheet').forEach((el) => seen.observe(el));
}

const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]')];
const parts = links.map((a) => document.querySelector(a.hash)!);
const mark = () => {
  let now = -1;
  parts.forEach((p, i) => p.getBoundingClientRect().top < innerHeight * 0.5 && (now = i));
  links.forEach((a, i) =>
    i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'),
  );
};
let asked = false;
addEventListener(
  'scroll',
  () => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      mark();
    });
  },
  { passive: true },
);
mark();
