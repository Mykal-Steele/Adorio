import { place } from './cut';
import { clock, LONG, onTwos, sceneAt, scenes, type Scene } from './film';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const film = $<HTMLElement>('#film');
const stage = $<HTMLElement>('.stage');
const art = $<SVGElement>('.art');
const [title, line] = [$('.caption h1'), $('.caption p')];
const button = $<HTMLButtonElement>('#play');
const time = $('.player output');
const marks = all<HTMLElement>('.player i');
const bar = $<HTMLMetaElement>('meta[name=theme-color]');

let shown: Scene | undefined;
let pieces: SVGGElement[] = [];
let last = -1;

function show(t: number) {
  const frame = onTwos(t);
  if (frame === last) return;
  last = frame;
  const scene = sceneAt(frame);
  if (scene !== shown) {
    shown = scene;
    art.innerHTML = scene.parts.map((p) => `<g>${p.svg}</g>`).join('');
    pieces = [...art.querySelectorAll<SVGGElement>(':scope > g')];
    stage.style.setProperty('--ground', scene.ground);
    stage.style.setProperty('--words', scene.words);
    title.textContent = scene.title;
    line.textContent = scene.line;
    bar.content = scene.ground;
  }
  const own = frame - scene.from;
  scene.parts.forEach((p, i) => {
    const at = p.until !== undefined && own >= p.until ? null : place(p.keys, own);
    pieces[i].style.display = at ? '' : 'none';
    if (at)
      pieces[i].setAttribute(
        'transform',
        `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${at.r.toFixed(1)}) scale(${at.s.toFixed(3)})`,
      );
  });
  marks.forEach((m, i) => {
    const s = scenes[i];
    m.style.scale = `${Math.min(Math.max((t - s.from) / (s.to - s.from), 0), 1)} 1`;
    m.closest('button')!.toggleAttribute('aria-current', s === scene);
  });
  time.textContent = clock(t);
}

// Where you are on the page is where you are in the film
const span = () => film.offsetHeight - innerHeight;
const now = () => Math.min(Math.max(((scrollY - film.offsetTop) / span()) * LONG, 0), LONG);
const goTo = (t: number) =>
  scrollTo({ top: film.offsetTop + (t / LONG) * span() + 1, behavior: 'instant' });

let playing = 0;
let spot = 0;
let before = 0;
let left = 0;
function label() {
  button.textContent = playing ? 'Pause' : now() >= LONG - 0.1 ? 'Again' : 'Play';
}
function stop() {
  cancelAnimationFrame(playing);
  playing = 0;
  label();
}
function run(ms: number) {
  // Find-in-page, the scrollbar or a screen reader moved the page
  if (Math.abs(scrollY - left) > 2) return stop();
  spot += Math.min(ms - before, 100) / 1000;
  before = ms;
  goTo(Math.min(spot, LONG));
  left = scrollY;
  if (spot >= LONG) return stop();
  playing = requestAnimationFrame(run);
}
function play() {
  spot = now() >= LONG - 0.1 ? 0 : now();
  before = performance.now();
  left = scrollY;
  playing = requestAnimationFrame(run);
  label();
}

button.addEventListener('click', () => (playing ? stop() : play()));
all<HTMLElement>('[data-from]').forEach((b) =>
  b.addEventListener('click', () => {
    stop();
    goTo(Number(b.dataset.from));
    play();
  }),
);
// Anyone who starts to move the page takes over
for (const kind of ['wheel', 'touchstart', 'keydown'] as const)
  addEventListener(
    kind,
    (e) => {
      if (!playing || (e.target as Element).closest?.('.player')) return;
      if (e instanceof KeyboardEvent && e.key === 'Tab') return;
      stop();
    },
    { passive: true },
  );
addEventListener('pointerdown', (e) => {
  if (playing && e.pointerType === 'mouse' && e.clientX >= document.documentElement.clientWidth)
    stop();
});
addEventListener('click', (e) => {
  if (playing && (e.target as Element).closest('nav a')) stop();
});
addEventListener('visibilitychange', () => document.hidden && playing && stop());

const links = all<HTMLAnchorElement>('nav a[href^="#"]');
function where() {
  let id = '';
  for (const a of links)
    if ($<HTMLElement>(a.hash).getBoundingClientRect().top < innerHeight * 0.4) id = a.hash;
  for (const a of links)
    if (a.hash === id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

addEventListener(
  'scroll',
  () => {
    if (scrollY <= film.offsetTop + span() + innerHeight) show(now());
    if (!playing) label();
    where();
  },
  { passive: true },
);

document.fonts.ready.then(() => {
  show(now());
  label();
  where();
  if (scrollY < 4 && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    play();
});
