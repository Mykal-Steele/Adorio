import { hand, type Hand } from '../shared/hand';
import { layers, risen, verdicts, type Ends } from './edge';
import { tests } from './tests';

const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const one = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const root = document.documentElement;
const deck = one<HTMLElement>('.deck');
const pin = one<HTMLElement>('.pin');
const tag = pin.querySelector<HTMLButtonElement>('.edge')!;
const read = one<HTMLElement>('.read');
const first = one<HTMLElement>('.first');
const pile = layers(tests);
const sides = all<HTMLElement>('.pin .side');
const parts = all<HTMLElement>('.read > section');
const marks = all<HTMLAnchorElement>('.marks a');
const links = all<HTMLAnchorElement>('header a[href^="#"]');
const said: Record<Ends, string> = { passes: 'Passes', fails: 'Fails', waits: 'Not run yet' };

// Places to land on, one per side. A link to a project goes to its red side
const spots = pile.map((l, k) => {
  const at = document.createElement('i');
  at.className = 'at';
  at.style.top = `calc(var(--gap) * ${k})`;
  if (l.side === 'fails') at.dataset.id = l.id;
  return at;
});
deck.style.setProperty('--sides', String(pile.length));

let live = false;
let moves: Hand | undefined;
let gap = 1;
let top = 0;
let end = 0;
let shown = '';
let waiting = false;
const up = sides.map(() => -1);

function measure() {
  gap = spots.length > 1 ? spots[1].offsetTop - spots[0].offsetTop : 1;
  top = deck.offsetTop;
  end = read.offsetTop;
}
const stops = () => {
  const start = first.offsetHeight > innerHeight + 2 ? [0, first.offsetHeight - innerHeight] : [0];
  return [...start, ...pile.map((_, k) => top + k * gap), end];
};

function mark(id: string, menu: string, now: Record<string, Ends>) {
  const key = id + menu + JSON.stringify(now);
  if (key === shown) return;
  shown = key;
  for (const m of marks) {
    const t = m.hash.slice(1);
    m.toggleAttribute('aria-current', t === id);
    if (!now[t] || m.dataset.now === now[t]) continue;
    m.dataset.now = now[t];
    m.ariaLabel = m.ariaLabel!.replace(/(Passes|Fails)\.$/, `${said[now[t]]}.`);
  }
  for (const a of links)
    if (a.hash === `#${menu}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

function show() {
  waiting = false;
  if (!live) return;
  const q = Math.min(Math.max((scrollY - top) / gap, 0), pile.length - 1);
  sides.forEach((el, k) => {
    const now = k ? risen(q, k) : 1;
    if (now === up[k]) return;
    up[k] = now;
    el.style.setProperty('--up', now.toFixed(4));
  });
  // The tag hangs on the edge between red and green. On a red side it waits at the bottom
  const k = Math.ceil(q - 0.0005);
  const green = pile[k].side === 'passes';
  tag.style.setProperty('--red', green ? (1 - risen(q, k)).toFixed(4) : '1');
  tag.toggleAttribute('data-off', !green && risen(q, k) < 0.97);
  tag.disabled = !green && pile[k + 1]?.side !== 'passes';

  const now = verdicts(pile, q);
  if (scrollY < top - innerHeight / 2) mark('', 'projects', now);
  else if (scrollY < end - innerHeight / 2) mark(pile[Math.round(q)].id, 'projects', now);
  else {
    const here =
      parts.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.5) ?? parts[0];
    const menu = { smaller: 'projects', certificates: 'skills' }[here.id] ?? here.id;
    mark(here.id, menu, now);
  }
}
const wake = () => {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(show);
};

const sections = all<HTMLElement>('.pin .test');
const ids = sections.map((s) => s.id);
function pinned(on: boolean) {
  live = on;
  root.classList.toggle('live', on);
  sections.forEach((s, i) => (s.id = on ? '' : ids[i]));
  for (const at of spots) {
    if (at.dataset.id) at.id = on ? at.dataset.id : '';
    if (on) deck.append(at);
    else at.remove();
  }
  if (on) moves ??= hand(stops);
  else {
    moves?.stop();
    moves = undefined;
  }
}

// On a very short window the words don't fit on one screen. Then the sides just follow each other
function fit() {
  pinned(true);
  if (sides.some((s) => s.scrollHeight > s.clientHeight + 1)) return pinned(false);
  measure();
  up.fill(-1);
  show();
}

// Press the tag to turn the test over, or pull it up and down
let held: { red: number; moved: boolean } | null = null;
tag.addEventListener('pointerdown', (e) => {
  const q = (scrollY - top) / gap;
  const near = Math.round(q);
  held = { red: pile[near].side === 'passes' ? near - 1 : near, moved: false };
  tag.setPointerCapture(e.pointerId);
});
tag.addEventListener('pointermove', (e) => {
  if (!held || (!held.moved && Math.abs(e.movementY) < 2)) return;
  held.moved = true;
  root.dataset.hand = 'pull';
  const part = Math.min(Math.max(1 - e.clientY / innerHeight, 0), 1);
  scrollTo({ top: top + (held.red + part) * gap, behavior: 'instant' });
});
const drop = () => {
  if (!held) return;
  const { red, moved } = held;
  held = null;
  if (!moved) return;
  moves?.to(top + (red + ((scrollY - top) / gap - red > 0.5 ? 1 : 0)) * gap, 240);
  setTimeout(
    () => (root.dataset.hand = matchMedia('(hover: none)').matches ? 'finger' : 'wheel'),
    300,
  );
  pulled = performance.now();
};
let pulled = -Infinity;
tag.addEventListener('pointerup', drop);
tag.addEventListener('pointercancel', drop);
tag.addEventListener('click', () => {
  if (performance.now() - pulled < 60) return;
  const near = Math.round((scrollY - top) / gap);
  const before = root.dataset.hand;
  root.dataset.hand = 'pull';
  moves?.to(top + (near + (pile[near].side === 'passes' ? -1 : 1)) * gap);
  setTimeout(() => (root.dataset.hand = before), 540);
});

// A link in the page goes to its stop in one go
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  const goal = a && document.getElementById(a.hash.slice(1));
  if (!goal || !live || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  history.replaceState(null, '', a.hash);
  const y = goal.getBoundingClientRect().top + scrollY;
  scrollTo({ top: a.hash === '#projects' ? top : y, behavior: 'instant' });
});
// Tab reaches the buttons on every side, so the page has to go there too
sides.forEach((el, k) =>
  el.addEventListener('focusin', (e) => {
    if (live && (e.target as Element).matches(':focus-visible'))
      scrollTo({ top: top + k * gap, behavior: 'instant' });
  }),
);

const goal = location.hash.slice(1);
document.fonts.ready.then(() => {
  fit();
  if (goal) document.getElementById(goal)?.scrollIntoView({ behavior: 'instant' });
});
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
