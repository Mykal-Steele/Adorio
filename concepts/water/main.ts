import { createDraw } from './draw';
import { Ground } from './ground';
import { spell } from './spell';
import { aim } from './aim';
import { ROOM, Water } from './water';

const root = document.documentElement;
const one = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const all = <T extends Element>(q: string) => [...document.querySelectorAll<T>(q)];
const canvas = one<HTMLCanvasElement>('canvas');
const tap = one<HTMLButtonElement>('.tap');
const wheel = one<SVGGElement>('.wheel');
const basin = one<HTMLElement>('.basin');
const parts = all<HTMLElement>('section');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Where you are, in the menu
const marks = all<HTMLAnchorElement>('nav a[href^="#"]').map((a) => ({
  a,
  el: one<HTMLElement>(a.hash),
}));
function menu() {
  let now = marks[0];
  for (const m of marks) if (m.el.getBoundingClientRect().top < innerHeight * 0.4) now = m;
  if (scrollY + innerHeight >= root.scrollHeight - 4) now = marks[marks.length - 1];
  for (const m of marks) m.a.toggleAttribute('aria-current', m === now);
}
addEventListener('scroll', menu, { passive: true });
menu();

const LETTER = 23;
const MOUTH = 56; // From the bottom of the menu to where the water leaves the tap
const SPEED = 560;

function start() {
  const letters = [
    ...new Set(parts.map((s) => (s.dataset.says ?? '').replace(/[|\s]/g, '')).join('')),
  ];
  const draw = createDraw(canvas, letters, 'Bagel');
  if (!draw) return;
  const number = new Map(letters.map((l, i) => [l, i]));
  const spells = parts.map((s) => spell((s.dataset.says ?? 'Oo').split('|')));

  let width = 0;
  let view = 0;
  let tall = 0;
  let from = 0;
  let ground: Ground;
  let places: number[] = [];
  let sink = { from: 0, to: 0, top: 0 };
  let first = 0; // On the first screen it's over the dip between the k and the a
  let want = 0;
  let looked = -1e9;
  const small = innerWidth < 820;
  const WIDE = small ? 24 : 36;
  const water = new Water(small ? 480 : 900, () => 999);
  const pipe = one<HTMLElement>('header').offsetHeight;

  let until = 0; // The tap is open until then
  let always = false;
  let flow = 0;
  let owed = 0;
  let x = 0;
  let turn = 0;
  let here = scrollY;
  let last = 0;
  let asked = 0;
  let ended = false;

  function measure() {
    width = root.clientWidth;
    view = innerHeight;
    tall = Math.round(view * 1.7);
    draw!.size(width, tall);
    ground = new Ground(all<HTMLElement>('[data-solid]'), width);
    water.far = ground.far;
    places = parts.map((s) => s.getBoundingClientRect().top + scrollY);
    const name = document.createRange();
    name.selectNodeContents(one('h1'));
    const at = name.getBoundingClientRect();
    first = at.left + at.width * 0.424;
    const b = basin.getBoundingClientRect();
    sink = { from: b.left + 44, to: b.right - 44, top: b.top + scrollY };
    from = -1e9;
  }
  // The tap goes to where the water falls furthest before it lands on something you can see
  function look() {
    looked = here;
    const top = here + pipe + MOUTH + 6;
    const deep = view - pipe - MOUTH;
    if (here < view * 0.25) want = first;
    else if (here + view > sink.top + 120)
      want = aim(ground.far, want, top, deep, width, WIDE, sink.from, sink.to);
    else want = aim(ground.far, want, top, deep, width, WIDE);
  }
  const part = (y: number) => {
    let n = 0;
    places.forEach((p, i) => (p <= y ? (n = i) : 0));
    return n;
  };

  function frame(now: number) {
    asked = 0;
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const moved = scrollY - here;
    here = scrollY;
    if (moved) until = Math.max(until, now + 900);
    const end = here + view >= root.scrollHeight - 6;
    if (end && !ended) until = now + 9000;
    ended = end;
    if (end && water.n >= water.most * 0.96 && !always) until = Math.min(until, now);
    const open = always || now < until;
    flow += ((open ? 1 : 0) - flow) * Math.min(1, dt * (open ? 14 : 9));
    if (!open && flow < 0.03) flow = 0;

    const n = part(here + pipe + view * 0.22);
    if (Math.abs(here - looked) > 40) look();
    if (open) x += (want - x) * Math.min(1, dt * 9);
    turn += (flow * 150 + Math.abs(moved) * 0.4) * dt * (moved < 0 ? -1 : 1);
    tap.style.transform = `translateX(${x.toFixed(1)}px)`;
    wheel.style.transform = `scaleX(${Math.cos(turn * 0.05).toFixed(3)})`;

    const mouth = here + pipe + MOUTH;
    const chase = Math.min(700, Math.max(0, moved / dt));
    owed += ((flow * SPEED * WIDE) / ROOM) * dt;
    while (owed >= 1) {
      owed--;
      const px = x + (Math.random() - 0.5) * WIDE * flow;
      const py = mouth + Math.random() * SPEED * dt;
      if (ground.far(px, py) > 6)
        water.add(px, py, (Math.random() - 0.5) * 20, SPEED + chase, number.get(spells[n]())!);
    }
    water.step(dt, here - view * 0.45, here + view * 1.25);

    // The canvas is a part of the page, so it scrolls along with the letters. It only moves when you get near its edge.
    if (here < from || here + view > from + tall) {
      from = Math.max(0, Math.min(here - view * 0.35, root.scrollHeight - tall));
      canvas.style.transform = `translateY(${from}px)`;
    }
    draw!.draw(water, from, LETTER);
    if (water.moving || flow || open || moved) ask();
  }
  function ask() {
    if (asked || document.hidden) return;
    if (performance.now() - last > 200) last = performance.now() - 16;
    asked = requestAnimationFrame(frame);
  }

  measure();
  want = first;
  look();
  x = want;
  tap.hidden = false;
  until = performance.now() + 2600;
  ask();

  addEventListener('scroll', ask, { passive: true });
  tap.addEventListener('click', () => {
    always = !always;
    if (!always) until = 0;
    tap.setAttribute('aria-pressed', String(always));
    ask();
  });
  let soon = 0;
  addEventListener('resize', () => {
    // A phone's own bar coming and going isn't a new size
    if (root.clientWidth === width && Math.abs(innerHeight - view) < 130) return;
    clearTimeout(soon);
    soon = window.setTimeout(() => {
      water.n = 0;
      measure();
      look();
      ask();
    }, 160);
  });

  // The mouse holds the water back
  let hx = 0;
  let hy = 0;
  let ht = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    const d = Math.max(8, now - ht) / 1000;
    const y = e.clientY + scrollY;
    Object.assign(water.hand, {
      x: e.clientX,
      y,
      vx: Math.max(-900, Math.min(900, (e.clientX - hx) / d)),
      vy: Math.max(-900, Math.min(900, (y - hy) / d)),
      size: 58,
    });
    [hx, hy, ht] = [e.clientX, y, now];
    for (let i = 0; i < water.n; i++)
      if (Math.abs(water.x[i] - hx) < 58 && Math.abs(water.y[i] - y) < 58) {
        water.wake();
        ask();
        break;
      }
  });
  document.addEventListener('pointerleave', () => (water.hand.size = 0));

  // Work out the ground a bit ahead while nothing else is going on
  const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 60));
  const ahead = () => {
    if (!ground.ready(scrollY - view, scrollY + view * 3)) idle(ahead);
  };
  idle(ahead);
  addEventListener('scrollend', () => idle(ahead));
}

if (!calm.matches)
  Promise.all([document.fonts.load('40px Bagel'), document.fonts.load('18px Onest')])
    .then(() => document.fonts.ready)
    .then(start);
