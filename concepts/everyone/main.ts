import { pileUp } from '../shared/deck';
import { paint } from './paint';
import { FACES, FRAMES, LOOKS, person } from './person';
import { isPhone, near, NEAREST, people, room, stand, zone, type Face, type Spot } from './places';
import { stops } from './stops';
import { around, cast, walk } from './walk';

const one = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const root = document.documentElement;
const canvas = one<HTMLCanvasElement>('canvas');
const c = canvas.getContext('2d')!;
const cards = all<HTMLElement>('.card');
const leaves = [one<HTMLElement>('.hello'), ...all<HTMLElement>('.index, .card .words')];
const parts = all<HTMLElement>('.read > section');
const links = all<HTMLAnchorElement>('nav a[href^="#"]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Seconds a jump takes, when the page didn't come there step by step
const JUMP = 0.7;

const z = { w: 0, h: 0 };
let sharp = 1;
let last = 0;
let row: string[] = [];
let places: Spot[][] = [];
// Where the page is in the row of scenes, with everything in between
let aim = 0;
let way = 1;
let big = 1;
let jump: { began: number; from: { x: number; y: number }[]; scene: string; big: number } | null =
  null;
const now = Array.from({ length: people }, () => ({
  x: 0,
  y: 0,
  // How far they are from their place because of the hand
  ax: 0,
  ay: 0,
  face: 'front' as Face,
  step: 0,
}));
// Everybody has their own look and their own moment to start walking
const look = now.map((_, i) => (i * 13 + (i >> 3)) % LOOKS);
const late = now.map((_, i) => ((i * 61) % 100) / 100);
const hand = { x: -999, y: -999, on: false };
// Who comes to which place around the hand, while it holds the floor
let called: Map<number, { x: number; y: number }> | null = null;

const seen = () => ({ w: root.clientWidth, h: innerHeight });
const clamp = (n: number, from = 0, to = 1) => Math.min(Math.max(n, from), to);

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

function crowd() {
  const tall = room(z).tall * big;
  const order = now.map((_, i) => i).sort((a, b) => now[a].y + now[a].ay - now[b].y - now[b].ay);
  c.fillStyle = 'rgb(18 48 90 / 0.2)';
  c.beginPath();
  for (const p of now) {
    c.moveTo(p.x + p.ax + tall * 0.24, p.y + p.ay);
    c.ellipse(p.x + p.ax, p.y + p.ay, tall * 0.24, tall * 0.08, 0, 0, 7);
  }
  c.fill();
  const w = (cell.w / sharp / NEAREST) * big;
  const h = (cell.h / sharp / NEAREST) * big;
  for (const i of order) {
    const p = now[i];
    const at = (FACES.indexOf(p.face) * FRAMES + p.step) * cell.w;
    const [x, y] = [p.x + p.ax - w / 2, p.y + p.ay - h * 0.955];
    c.drawImage(sheet, at, look[i] * cell.h, cell.w, cell.h, x, y, w, h);
  }
}

const toward = (dx: number, dy: number): Face =>
  Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'front' : 'back';

let frame = 0;
function draw(ms: number) {
  frame = 0;
  if (!root.classList.contains('live')) return;
  const dt = Math.min((ms - last) / 1000, 0.05);
  last = ms;
  const k = Math.min(Math.floor(aim), row.length - 2);
  const t = calm.matches ? Math.round(aim - k) : aim - k;
  let u = jump ? clamp((ms - jump.began) / 1000 / JUMP) : 1;
  if (calm.matches) u = 1;
  big = near(row[k]) + (near(row[k + 1]) - near(row[k])) * t;
  if (jump) big = jump.big + (big - jump.big) * u;
  const tall = room(z).tall * big;
  let busy = u < 1;

  now.forEach((p, i) => {
    const [a, b] = [places[k][i], places[k + 1][i]];
    let at = walk(a, b, late[i], t);
    let [dx, dy] = [(b.x - a.x) * way, (b.y - a.y) * way];
    if (jump && u < 1) {
      const from = jump.from[i];
      [dx, dy] = [at.x - from.x, at.y - from.y];
      at = walk(from, at, late[i], u);
    }
    p.x = at.x;
    p.y = at.y;

    // Called over, they go to the hand. Otherwise they make room for it.
    const [hx, hy] = [hand.x - at.x, hand.y - at.y + tall * 0.4];
    const far = Math.hypot(hx, hy);
    const spot = called?.get(i);
    const push = !spot && hand.on && far < tall * 1.5 ? (far - tall * 1.5) / (far || 1) : 0;
    const wx = (spot ? hand.x + spot.x - at.x : hx * push) - p.ax;
    const wy = (spot ? hand.y + spot.y + tall * 0.4 - at.y : hy * push) - p.ay;
    const left = Math.hypot(wx, wy);
    const go = Math.min(left * (1 - Math.exp(-dt * 11)), 1500 * dt);
    const stepping = left > 0.6;
    if (stepping) {
      p.ax += (wx / left) * go;
      p.ay += (wy / left) * go;
      busy = true;
    } else {
      p.ax += wx;
      p.ay += wy;
    }
    if (at.gone > 0 && !at.there) {
      p.face = toward(dx, dy);
      p.step = Math.floor(at.gone / (tall * 0.3) + i) % FRAMES;
    } else {
      const [lx, ly] = [hand.x - at.x - p.ax, hand.y - at.y - p.ay + tall * 0.5];
      const seen = hand.on && (spot || Math.hypot(lx, ly) < tall * 4);
      p.face = stepping && left > tall * 0.4 ? toward(wx, wy) : seen ? toward(lx, ly) : b.face;
      if (!stepping && !seen && t < 0.5) p.face = a.face;
      p.step = stepping && left > 3 ? Math.floor(ms / 80 + i) % FRAMES : 0;
    }
  });

  c.setTransform(sharp, 0, 0, sharp, 0, 0);
  c.clearRect(0, 0, z.w, z.h);
  const come = jump ? clamp((u - 0.25) / 0.45) : 1;
  if (jump) floor(jump.scene, 1 - u / 0.35);
  if (row[k] === row[k + 1]) floor(row[k], come);
  else {
    floor(row[k], (1 - t / 0.35) * come);
    floor(row[k + 1], clamp((t - 0.55) / 0.35) * come);
  }
  crowd();
  if (jump && u === 1) jump = null;
  if (busy) wake();
}
function wake() {
  if (frame) return;
  frame = requestAnimationFrame(draw);
}

// On a laptop the list is on the first screen too
const shows = (leaf: number) => (isPhone(z) ? leaf : Math.max(leaf - 1, 0));
function words(q: number) {
  leaves.forEach((el, i) => {
    const off = q - shows(i);
    const seen = clamp(1.12 - Math.abs(off) * 2.4);
    el.style.opacity = seen.toFixed(3);
    el.style.translate = calm.matches ? '' : `0 ${(-off * z.h * 0.3).toFixed(1)}px`;
    el.style.pointerEvents = seen > 0.6 ? 'auto' : 'none';
  });
}

function menu(id: string) {
  for (const a of links)
    if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

function move(q: number, deep: number) {
  const list = row.length - parts.length;
  let to = q;
  if (deep >= innerHeight - 1) {
    const here = parts.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.5);
    to = list + Math.max(here, 0);
    menu({ smaller: 'projects', certificates: 'skills' }[row[to]] ?? row[to]);
  } else {
    if (deep > 0) to = list - 1 + deep / innerHeight;
    menu(q < 0.5 ? '' : 'projects');
  }
  words(q);
  if (to === aim) return;
  if (Math.abs(to - aim) > 0.6)
    jump = {
      began: performance.now(),
      from: now.map(({ x, y }) => ({ x, y })),
      scene: row[Math.round(aim)],
      big,
    };
  way = Math.sign(to - aim);
  aim = to;
  wake();
}

function size() {
  const { w, h } = seen();
  if (w === z.w && h === z.h) return;
  const first = !z.w;
  Object.assign(z, { w, h });
  sharp = Math.min(devicePixelRatio, 2);
  canvas.width = w * sharp;
  canvas.height = h * sharp;
  canvas.style.height = `${h}px`;
  row = [...stops(isPhone(z)).map((s) => s.scene), ...parts.map((s) => s.id)];
  places = cast(row.map((id) => stand(id, z)));
  aim = Math.min(aim, row.length - 1);
  jump = null;
  drawEveryone();
  if (first) {
    // Everybody comes in from around the edges of the name
    const from = places[0].map((s, i) => ({
      x: s.x + (late[i] - 0.5) * w * 0.7,
      y: s.y - (((i * 37) % 100) / 100) * h * 0.25,
    }));
    jump = { began: performance.now(), from, scene: '', big: 1 };
  }
  wake();
}

pileUp({
  ids: () => stops(isPhone(seen())).map((s) => s.ids.join(' ')),
  ms: 620,
  cards: leaves,
  shows,
  fits() {
    for (const el of leaves) el.style.translate = '';
    const w = seen();
    // Under this height the crowd would be too small to make out
    if (isPhone(w) && zone(w) < 190) return false;
    return cards.every((el) => el.scrollHeight <= el.clientHeight + 1);
  },
  measure: size,
  move,
});

function reach(e: PointerEvent) {
  const y = isPhone(z) ? clamp(e.clientY, 70, zone(z) - 12) : e.clientY;
  Object.assign(hand, { x: e.clientX, y, on: true });
  wake();
}
function call() {
  const tall = room(z).tall * big;
  const ring = around(people, tall);
  const far = (i: number) => Math.hypot(now[i].x - hand.x, now[i].y - hand.y);
  const here = now.map((_, i) => i).filter((i) => now[i].x > 0 && now[i].x < z.w);
  here.sort((a, b) => far(a) - far(b));
  called = new Map(here.map((who, i) => [who, ring[i]]));
  wake();
}
let soon: ReturnType<typeof setTimeout>;
function letGo(away: boolean) {
  clearTimeout(soon);
  called = null;
  if (away) hand.on = false;
  wake();
}
addEventListener('pointerdown', (e) => {
  if (e.button || !(e.target as Element).closest('main')) return;
  if ((e.target as Element).closest('a, p, h2, h3, li, dl')) return;
  const touch = e.pointerType !== 'mouse';
  // A swipe begins with a finger on the floor too
  soon = setTimeout(
    () => {
      reach(e);
      call();
    },
    touch ? 160 : 0,
  );
});
addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'mouse' || called) reach(e);
  },
  { passive: true },
);
addEventListener('pointerup', (e) => letGo(e.pointerType !== 'mouse'));
addEventListener('pointercancel', () => letGo(true));
addEventListener('blur', () => letGo(true));
root.addEventListener('pointerleave', () => letGo(true));
