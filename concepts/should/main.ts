import { edge, verdict, type Ends } from './edge';

const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const flips = all<HTMLElement>('.flips').map((part) => ({
  part,
  stage: part.querySelector<HTMLElement>('.stage')!,
  mark: document.querySelector<HTMLElement>(`.marks a[href="#${part.id}"]`)!,
  shown: -1,
}));
const parts = all<HTMLElement>('main > section');
const marks = all<HTMLAnchorElement>('.marks a');
const links = all<HTMLAnchorElement>('nav a[href^="#"]').filter((a) => !a.closest('.marks'));
const said: Record<Ends, string> = { passes: 'Passes', fails: 'Fails', waits: 'Not run yet' };

const through = (part: HTMLElement) =>
  -part.getBoundingClientRect().top / (part.offsetHeight - innerHeight);

function show() {
  waiting = false;
  for (const f of flips) {
    const p = Math.min(Math.max(through(f.part), 0), 1);
    const red = edge(p);
    if (red === f.shown) continue;
    f.shown = red;
    f.stage.style.setProperty('--red', red.toFixed(4));
    const now = verdict('passes', p);
    if (f.mark.dataset.now !== now) {
      f.mark.dataset.now = now;
      f.mark.ariaLabel = f.mark.ariaLabel!.replace(/(Passes|Fails)\.$/, `${said[now]}.`);
    }
  }
  const here = parts.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.5)!;
  for (const m of marks) m.toggleAttribute('aria-current', m.hash === `#${here.id}`);
  const menu =
    here.classList.contains('flips') || here.id === 'stockfish' || here.id === 'smaller'
      ? 'projects'
      : here.id === 'certificates'
        ? 'skills'
        : here.id;
  for (const a of links)
    if (a.hash === `#${menu}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

let waiting = false;
const wake = () => {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(show);
};

// A button on the green side is only there once the edge has passed it
for (const { part } of flips)
  part.addEventListener('focusin', (e) => {
    if (!(e.target as Element).matches(':focus-visible')) return;
    scrollTo({
      top: scrollY + part.getBoundingClientRect().top + (part.offsetHeight - innerHeight) * 0.8,
      behavior: 'instant',
    });
  });

// On a very short window the words don't fit on one screen. Then both sides just follow each other.
function fit() {
  const root = document.documentElement;
  root.classList.add('live');
  const tight = flips.some(({ part }) => {
    const green = part.querySelector<HTMLElement>('.green')!;
    return green.scrollHeight > green.clientHeight + 1;
  });
  root.classList.toggle('live', !tight);
  for (const f of flips) f.shown = -1;
  show();
}

document.fonts.ready.then(fit);
fit();
addEventListener('scroll', wake, { passive: true });
let wide = innerWidth;
let high = innerHeight;
addEventListener('resize', () => {
  // A phone's address bar sliding away isn't a new size
  if (innerWidth === wide && Math.abs(innerHeight - high) < 120) return wake();
  wide = innerWidth;
  high = innerHeight;
  fit();
});
