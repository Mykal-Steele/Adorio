import { paint } from './paint';
import { FACES, FRAMES, LOOKS, person } from './person';
import { isPhone, near, NEAREST, people, room, stand, type Face, type Spot } from './places';
import { pair, walk, WALK_MAX } from './walk';

const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const canvas = document.querySelector('canvas')!;
const c = canvas.getContext('2d')!;
const parts = all<HTMLElement>('main > section');
const links = all<HTMLAnchorElement>('nav a[href^="#"]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const z = { w: 0, h: 0 };
let sharp = 1;
let scene = '';
let before = '';
let began = 0;
// How big people are, now and when they set off
let big = 1;
let was = 1;
let from: { x: number; y: number }[] = [];
let to: Spot[] = [];
// Where each one is now, and how far they stepped aside for the pointer
const now = Array.from({ length: people }, () => ({
  x: 0,
  y: 0,
  ax: 0,
  ay: 0,
  face: 'front' as Face,
  step: 0,
}));
// Everybody has their own look and their own moment to start walking
const look = now.map((_, i) => (i * 13 + (i >> 3)) % LOOKS);
const late = now.map((_, i) => ((i * 61) % 100) / 100);
const hand = { x: -999, y: -999, on: false };

const sheet = document.createElement('canvas');
const cell = { w: 0, h: 0 };
function drawEveryone() {
  const tall = room(z).tall * NEAREST;
  cell.w = Math.ceil(tall * 0.7 * sharp);
  cell.h = Math.ceil(tall * 1.12 * sharp);
  sheet.width = cell.w * FACES.length * FRAMES;
  sheet.height = cell.h * LOOKS;
  const s = sheet.getContext('2d')!;
  for (let l = 0; l < LOOKS; l++)
    FACES.forEach((f, i) => {
      for (let k = 0; k < FRAMES; k++) {
        s.setTransform(
          tall * sharp,
          0,
          0,
          tall * sharp,
          (i * FRAMES + k + 0.5) * cell.w,
          (l + 0.955) * cell.h,
        );
        person(s, l, f, [0, 1, 0, -1][k]);
      }
    });
}

function floor(id: string, seen: number) {
  if (!paint[id] || seen <= 0) return;
  const { x, y, q } = room(z);
  c.save();
  c.globalAlpha = seen;
  c.setTransform(q * sharp, 0, 0, q * sharp, x * sharp, y * sharp);
  paint[id](c);
  c.restore();
}

function draw(t: number) {
  const tall = room(z).tall * big;
  c.setTransform(sharp, 0, 0, sharp, 0, 0);
  c.clearRect(0, 0, z.w, z.h);
  floor(before, 1 - t / 0.35);
  floor(scene, Math.min(Math.max((t - 0.25) / 0.45, 0), 1));
  const row = now.map((_, i) => i).sort((a, b) => now[a].y + now[a].ay - now[b].y - now[b].ay);
  c.fillStyle = 'rgb(18 48 90 / 0.2)';
  c.beginPath();
  for (const p of now) {
    c.moveTo(p.x + p.ax + tall * 0.24, p.y + p.ay);
    c.ellipse(p.x + p.ax, p.y + p.ay, tall * 0.24, tall * 0.08, 0, 0, 7);
  }
  c.fill();
  const w = (cell.w / sharp / NEAREST) * big;
  const h = (cell.h / sharp / NEAREST) * big;
  for (const i of row) {
    const p = now[i];
    const at = (FACES.indexOf(p.face) * FRAMES + p.step) * cell.w;
    c.drawImage(
      sheet,
      at,
      look[i] * cell.h,
      cell.w,
      cell.h,
      p.x + p.ax - w / 2,
      p.y + p.ay - h * 0.955,
      w,
      h,
    );
  }
}

let frame = 0;
function move(ms: number) {
  frame = 0;
  const t = calm.matches ? WALK_MAX : (ms - began) / 1000;
  big = was + (near(scene) - was) * Math.min(t / 1.4, 1);
  const tall = room(z).tall * big;
  const space = tall * 1.7;
  let busy = t < WALK_MAX;
  now.forEach((p, i) => {
    const a = from[i];
    const b = to[i];
    const at = walk(a, b, late[i], t);
    p.x = at.x;
    p.y = at.y;
    // People make room for the pointer, and go back when it leaves
    const dx = at.x - hand.x;
    const dy = at.y - tall * 0.4 - hand.y;
    const far = Math.hypot(dx, dy);
    const push = hand.on && far < space ? (space - far) / (far || 1) : 0;
    const wx = dx * push;
    const wy = dy * push * 0.8;
    const mx = (wx - p.ax) * 0.16;
    const my = (wy - p.ay) * 0.16;
    const stepping = Math.abs(mx) + Math.abs(my) > 0.12;
    if (stepping) {
      p.ax += mx;
      p.ay += my;
      busy = true;
    }
    if (!at.there && at.gone > 0) {
      p.face =
        Math.abs(b.x - a.x) > Math.abs(b.y - a.y) * 0.8
          ? b.x > a.x
            ? 'right'
            : 'left'
          : b.y > a.y
            ? 'front'
            : 'back';
      p.step = Math.floor(at.gone / (tall * 0.3) + i) % FRAMES;
    } else {
      p.face = b.face;
      p.step = stepping ? Math.floor(ms / 90 + i) % FRAMES : 0;
    }
  });
  draw(t);
  if (busy) wake();
}
const wake = () => (frame ||= requestAnimationFrame(move));

function go(id: string) {
  if (id === scene) return;
  before = scene;
  scene = id;
  was = big;
  from = now.map(({ x, y }) => ({ x, y }));
  const places = stand(id, z);
  to = pair(from, places).map((i) => places[i]);
  began = performance.now();
  wake();
}

function where() {
  const here =
    parts.findLast(
      (s) => s.getBoundingClientRect().top < innerHeight * (isPhone(z) ? 0.72 : 0.5),
    ) ?? parts[0];
  go(here.id);
  const menu =
    here.id === 'smaller' || (here.classList.contains('part') && here.id !== 'contact')
      ? 'projects'
      : here.id === 'certificates'
        ? 'skills'
        : here.id;
  for (const a of links)
    if (a.hash === `#${menu}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

function size(first = false) {
  z.w = document.documentElement.clientWidth;
  z.h = innerHeight;
  sharp = Math.min(devicePixelRatio, 2);
  canvas.width = z.w * sharp;
  canvas.height = z.h * sharp;
  canvas.style.height = `${z.h}px`;
  drawEveryone();
  if (first)
    // Everybody comes in from around the edges of the name
    stand('top', z).forEach((s, i) => {
      now[i].x = s.x + (late[i] - 0.5) * z.w * 0.7;
      now[i].y = s.y - (((i * 37) % 100) / 100) * z.h * 0.25;
    });
  else {
    const id = scene;
    scene = '';
    go(id);
    began -= WALK_MAX * 1000;
  }
}

document.documentElement.classList.add('live');
size(true);
where();
document.fonts.load('800 100px Parkinsans').then(wake);
addEventListener('scroll', where, { passive: true });
addEventListener('resize', () => {
  // A phone's address bar sliding away isn't a new size
  if (document.documentElement.clientWidth === z.w && Math.abs(innerHeight - z.h) < 120) return;
  size();
  where();
});
addEventListener(
  'pointermove',
  (e) => {
    Object.assign(hand, { x: e.clientX, y: e.clientY, on: true });
    wake();
  },
  { passive: true },
);
for (const kind of ['pointerleave', 'pointercancel', 'blur'] as const)
  (kind === 'pointerleave' ? document.documentElement : window).addEventListener(kind, () => {
    hand.on = false;
    wake();
  });
addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') return;
  hand.on = false;
  wake();
});
