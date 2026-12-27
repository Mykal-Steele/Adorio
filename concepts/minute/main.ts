import { pileUp } from '../shared/deck';
import { place } from './cut';
import {
  clock,
  covered,
  LONG,
  onTwos,
  rests,
  sceneAt,
  scenes,
  stopAt,
  timeAt,
  type Scene,
} from './film';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const stage = $<HTMLElement>('.stage');
const art = $<SVGElement>('.art');
const sheet = $<HTMLElement>('.next');
const caption = $<HTMLElement>('.caption');
const [title, line] = [$('.caption h1'), $('.caption p')];
const button = $<HTMLButtonElement>('#play');
const time = $('.player output');
const chapters = $<HTMLElement>('.player ol');
const marks = all<HTMLElement>('.player i');
const bar = $<HTMLMetaElement>('meta[name=theme-color]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let shown: Scene | undefined;
let pieces: SVGGElement[] = [];
let last = -1;
// The moment on screen, in seconds
let at = rests[0];
const END = rests[rests.length - 1];

function show(t: number) {
  at = t;
  const frame = onTwos(t);
  if (frame !== last) {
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
      const now = p.until !== undefined && own >= p.until ? null : place(p.keys, own);
      pieces[i].style.display = now ? '' : 'none';
      if (now)
        pieces[i].setAttribute(
          'transform',
          `translate(${now.x.toFixed(1)} ${now.y.toFixed(1)}) rotate(${now.r.toFixed(1)}) scale(${now.s.toFixed(3)})`,
        );
    });
  }
  marks.forEach((m, i) => {
    const s = scenes[i];
    m.style.scale = `${Math.min(Math.max((t - s.from) / (s.to - s.from), 0), 1)} 1`;
    m.closest('button')!.toggleAttribute('aria-current', s === shown);
  });
  time.textContent = clock(t);
}

// The next scene's paper, coming up over this one
function lift(q: number) {
  const part = calm.matches ? 0 : covered(q);
  sheet.hidden = !part;
  if (!part) return;
  sheet.style.background = scenes[Math.floor(q) + 1].ground;
  sheet.style.translate = `0 ${((1 - part) * 100).toFixed(2)}%`;
}

let playing = 0;
let until = 0;
// The whole film moves the page along. One scene plays where it is
let whole = false;
let before = 0;
// The page follows the film, and the film doesn't answer that
let led = false;

const links = all<HTMLAnchorElement>('nav a[href^="#"]');
function move(q: number, deep: number) {
  let id = '';
  if (deep > 0)
    for (const a of links)
      if (document.getElementById(a.hash.slice(1))!.getBoundingClientRect().top < innerHeight * 0.4)
        id = a.hash;
  for (const a of links)
    if (a.hash === id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  if (playing || led) return lift(0);
  show(timeAt(q));
  lift(q);
  label();
}

const film = pileUp({
  ids: scenes.map(() => ''),
  ms: 1000,
  fits() {
    // Every scene's words have to fit where they stand, and leave room for the picture
    const room = stage.clientHeight - 180;
    const was = [title.textContent, line.textContent];
    const ok = scenes.every((s) => {
      title.textContent = s.title;
      line.textContent = s.line;
      const phone = innerWidth <= 860;
      return caption.scrollHeight <= (phone ? 230 : room) && (!phone || room > 370);
    });
    [title.textContent, line.textContent] = was;
    return ok;
  },
  move,
});

function label() {
  button.textContent = playing ? 'Pause' : at >= END - 0.05 ? 'Again' : 'Play';
}
function lead() {
  led = true;
  if (film.live) film.pull(stopAt(at));
  requestAnimationFrame(() => (led = false));
}
function stop() {
  cancelAnimationFrame(playing);
  playing = 0;
  label();
}
function run(ms: number) {
  at += Math.min(ms - before, 100) / 1000;
  before = ms;
  if (at >= until) {
    show(until);
    if (whole) lead();
    stop();
    // On a stop the page rests, so the next scroll goes on from there
    if (film.live) film.rest(Math.round(stopAt(at)));
    return;
  }
  show(at);
  if (whole) lead();
  playing = requestAnimationFrame(run);
}
function play(from: number, to = END) {
  cancelAnimationFrame(playing);
  until = to;
  whole = to === END && from < scenes[scenes.length - 1].from;
  at = from;
  before = performance.now();
  playing = requestAnimationFrame(run);
  label();
}
// One scene from its start to its finished picture, without moving the page
function again(k: number) {
  if (film.live) film.pull(k);
  else stage.scrollIntoView({ behavior: 'instant' });
  if (calm.matches) return show(rests[k]);
  play(scenes[k].from, rests[k]);
}

button.addEventListener('click', () => {
  if (playing) return stop();
  play(at >= END - 0.05 ? 0 : at);
});
all<HTMLElement>('.links [data-from]').forEach((b) =>
  b.addEventListener('click', () => {
    again(scenes.findIndex((s) => s.from === Number(b.dataset.from)));
  }),
);
art.addEventListener('click', () => again(scenes.indexOf(sceneAt(at))));

// The bar: press a scene to see it, or drag through the film
let held: { x: number; moved: boolean } | null = null;
const under = (x: number) => {
  const { left, width } = chapters.getBoundingClientRect();
  return Math.min(Math.max((x - left) / width, 0), 1) * LONG;
};
chapters.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  held = { x: e.clientX, moved: false };
  chapters.setPointerCapture(e.pointerId);
});
chapters.addEventListener('pointermove', (e) => {
  if (!held || (!held.moved && Math.abs(e.clientX - held.x) < 4)) return;
  held.moved = true;
  stop();
  show(under(e.clientX));
  label();
  lead();
});
function drop(e: PointerEvent) {
  if (!held) return;
  const { moved } = held;
  held = null;
  const k = scenes.indexOf(sceneAt(moved ? at : under(e.clientX)));
  if (e.type === 'pointerup' && !moved) again(k);
  else if (film.live) film.rest(k);
  else show(rests[k]);
}
chapters.addEventListener('pointerup', drop);
chapters.addEventListener('pointercancel', drop);
// Enter and Space on a scene. A mouse click has already been answered above
chapters.addEventListener('click', (e) => {
  const mark = (e.target as Element).closest<HTMLElement>('[data-from]');
  if (e.detail === 0 && mark) again(scenes.findIndex((s) => s.from === Number(mark.dataset.from)));
});

// Anyone who moves the page takes over
for (const kind of ['wheel', 'touchstart', 'keydown'] as const)
  addEventListener(
    kind,
    (e) => {
      // A press on the picture or the bar means something else, scrolling over them doesn't
      if (!playing || (e.type !== 'wheel' && (e.target as Element).closest?.('.player, .art')))
        return;
      if (e instanceof KeyboardEvent && e.key === 'Tab') return;
      stop();
      film.free();
    },
    { passive: true, capture: true },
  );
addEventListener('click', (e) => {
  if (playing && (e.target as Element).closest('nav a')) stop();
});
addEventListener('visibilitychange', () => document.hidden && playing && stop());

show(at);
label();
document.fonts.ready.then(() => scrollY < 4 && !document.hidden && again(0));
