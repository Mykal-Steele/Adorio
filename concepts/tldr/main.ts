import { fit, levelAt, type Box, type Fit } from './text';

const root = document.documentElement;
const all = <T extends Element>(q: string, from: ParentNode = document) => [
  ...from.querySelectorAll<T>(q),
];
const moves = root.classList.contains('live');
const button = document.querySelector<HTMLButtonElement>('.length')!;

interface Word {
  el: HTMLElement;
  tail: Element;
  // The marker under it, for the words of the short version
  mark?: HTMLElement;
  level: number;
  ends: string[];
  // Its width at each length, for text of size 1
  wide: number[];
}
interface Laid extends Fit {
  // Which place a word has among the words of this length, -1 if it isn't there
  place: number[];
  // How far the marker goes on, to the next marked word
  on: number[];
  left: number;
  top: number;
}
interface Story {
  el: HTMLElement;
  stage: HTMLElement;
  told: HTMLElement;
  words: Word[];
  img: HTMLImageElement | null;
  laid: Laid[];
  photo: { x: number; y: number; w: number; h: number } | null;
  top: number;
  high: number;
  now: number;
  drawn: number;
  says: number;
}

// The markers lie under all the words, so they never cover the tail of a letter on the line above
function marker(told: Element) {
  let layer = told.previousElementSibling;
  if (!layer?.classList.contains('marks')) {
    layer = document.createElement('div');
    layer.className = 'marks';
    layer.setAttribute('aria-hidden', 'true');
    told.before(layer);
  }
  return layer.appendChild(document.createElement('b'));
}

const stories: Story[] = all<HTMLElement>('.story').map((el) => ({
  el,
  stage: el.querySelector<HTMLElement>('.stage')!,
  told: el.querySelector<HTMLElement>('.told')!,
  words: all<HTMLElement>('.w', el).map((w) => ({
    el: w,
    tail: w.querySelector('i')!,
    level: +w.dataset.l!,
    mark: moves && w.dataset.l === '1' ? marker(w.closest('.told')!) : undefined,
    ends: w.dataset.e?.split('|') ?? ['', '', ''],
    wide: [],
  })),
  img: el.querySelector('img'),
  laid: [],
  photo: null,
  top: 0,
  high: 1,
  now: 1,
  drawn: -1,
  says: 3,
}));

let view = innerHeight;
let width = 0;
let small = false;
let asked = 0;
let last = 0;
let born = 0;
const LEAD = 0.98;
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const smooth = (a: number, b: number, n: number) => {
  const f = Math.min(1, Math.max(0, (n - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
const short = () => root.classList.contains('short');

function say(s: Story, level: number) {
  if (s.says === level) return;
  s.says = level;
  for (const w of s.words) if (w.ends.some(Boolean)) w.tail.textContent = w.ends[level - 1];
}

// How wide every word is, with what follows it. The font doesn't change, so once is enough
function weigh() {
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = '600 100px Caslon';
  const wide = (t: string) => c.measureText(t).width / 100;
  for (const s of stories)
    for (const w of s.words) {
      const plain = w.el.firstChild!.textContent!;
      w.wide = w.ends.map((e) => wide(plain + e));
    }
  return wide(' ');
}
let space = 0.22;

function lay() {
  view = innerHeight;
  width = root.clientWidth;
  small = width <= 760;
  const px = (name: string) => parseFloat(getComputedStyle(root).getPropertyValue(name));
  const bar = px('--bar');
  const side = stories[0].el.querySelector<HTMLElement>('.name')!.offsetLeft;
  const wide = width - side * 2;
  for (const s of stories) {
    s.top = s.el.getBoundingClientRect().top + scrollY;
    s.high = Math.max(1, s.el.offsetHeight - s.stage.offsetHeight);
    const go = s.stage.querySelector<HTMLElement>('.go')!;
    const high = s.stage.offsetHeight;
    const from = bar + (small ? 56 : 74);
    const room = go.offsetTop - from - (small ? 18 : 28);
    s.photo = null;
    const long: Box & { x: number; y: number; most: number } = {
      w: wide,
      h: room,
      x: side,
      y: from,
      most: small ? 40 : 88,
    };
    if (s.img) {
      const ratio = s.img.height
        ? +s.img.getAttribute('height')! / +s.img.getAttribute('width')!
        : 0.6;
      if (small) {
        const h = Math.min(wide * ratio, room * 0.42);
        s.photo = { x: side, y: from, w: wide, h };
        long.y += h + 20;
        long.h -= h + 20;
      } else {
        const w = Math.min(wide * 0.52, room / ratio);
        s.photo = { x: side + wide - w, y: from + (room - w * ratio) / 2, w, h: w * ratio };
        long.w = wide - w - 56;
        long.most = 58;
      }
    }
    s.laid = [1, 2, 3].map((level) => {
      const at = level === 3 ? long : { w: wide, h: room, x: side, y: from, most: high };
      const here = s.words.filter((w) => w.level <= level);
      const f = fit(
        here.map((w) => w.wide[level - 1]),
        space,
        at,
        level === 3 ? 1.2 : LEAD,
        at.most,
      );
      const place = s.words.map((w) => here.indexOf(w));
      const on = here.map((w, i) => {
        const next = here[i + 1];
        return w.level === 1 && next?.level === 1 && f.at[i][1] === f.at[i + 1][1] ? space : 0;
      });
      return { ...f, place, on, left: at.x, top: at.y };
    });
    if (s.photo && s.img)
      Object.assign(s.img.style, {
        left: `${s.photo.x}px`,
        top: `${s.photo.y}px`,
        width: `${s.photo.w}px`,
        height: `${s.photo.h}px`,
      });
    s.told.classList.add('set');
    s.drawn = -1;
  }
}

function draw(s: Story) {
  if (s.drawn === s.now) return;
  s.drawn = s.now;
  const a = Math.min(2, Math.floor(s.now + 1e-4));
  const f = Math.min(1, Math.max(0, s.now - a));
  const from = s.laid[a - 1];
  const to = s.laid[a];
  say(s, f > 0.5 ? a + 1 : a);
  // First the words that were there make room, then the new ones come in, in the order you read them
  const move = smooth(0, 0.62, f);
  const size = mix(from.size, to.size, move);
  const fresh = s.words.filter((w) => w.level === a + 1).length;
  let nth = 0;
  s.words.forEach((w, i) => {
    const p = from.place[i];
    const q = to.place[i];
    if (q < 0) {
      w.el.style.opacity = '0';
      return;
    }
    let x = to.left + to.at[q][0];
    let y = to.top + to.at[q][1];
    let on = to.on[q];
    let seen = 1;
    if (p >= 0) {
      x = mix(from.left + from.at[p][0], x, move);
      y = mix(from.top + from.at[p][1], y, move);
      on = mix(from.on[p], on, move);
    } else {
      const at = 0.5 + (0.4 * nth++) / fresh;
      seen = smooth(at, at + 0.1, f);
    }
    w.el.style.opacity = seen.toFixed(3);
    w.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(size / 100).toFixed(4)})`;
    if (!w.mark) return;
    const wide = mix(w.wide[a - 1], w.wide[a], move) + on + 0.2;
    w.mark.style.transform = `translate(${(x - size * 0.1).toFixed(2)}px, ${(y + size * 0.03).toFixed(2)}px) scale(${(wide * size).toFixed(2)}, ${(size * 1.02).toFixed(2)})`;
  });
  // The whole page is marked while the text is short. Then the colour stays only on those words
  const left = 1 - smooth(1, 2, s.now);
  s.stage.style.background = `color-mix(in srgb, var(--mark) ${(left * 100).toFixed(1)}%, #fff)`;
  if (s.img && s.photo) {
    const seen = smooth(2.35, 2.95, s.now);
    s.img.style.opacity = seen.toFixed(3);
    s.img.style.translate = small ? `0 ${(1 - seen) * -30}px` : `${(1 - seen) * 60}px 0`;
  }
}

function frame(time: number) {
  asked = 0;
  if (short()) return;
  const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
  last = time;
  let busy = false;
  const y = scrollY;
  stories.forEach((s, i) => {
    let goal: number;
    if (!i) {
      goal = levelAt(Math.min(1, (time - born) / 3400));
      if (time - born < 3400) busy = true;
      s.now = goal;
    } else {
      const p = Math.min(1, Math.max(0, (y - s.top) / s.high));
      goal = levelAt(s.el.classList.contains('last') ? 1 - p : p);
      const near = s.top < y + view && s.top + s.high + view > y;
      const gap = goal - s.now;
      if (!near || Math.abs(gap) < 0.002) s.now = goal;
      else {
        s.now += gap * (1 - Math.exp(-dt * 20));
        busy = true;
      }
      if (!near) return;
    }
    draw(s);
  });
  if (busy) ask();
}
function ask() {
  asked ||= requestAnimationFrame(frame);
}

// Where you are, in the menu
const marks = all<HTMLAnchorElement>('nav a[href^="#"]').map((a) => ({
  a,
  el: document.getElementById(a.hash.slice(1))!,
}));
function menu() {
  let now = marks[0];
  for (const m of marks) if (m.el.getBoundingClientRect().top < innerHeight * 0.4) now = m;
  if (scrollY + innerHeight >= root.scrollHeight - 4) now = marks[marks.length - 1];
  for (const m of marks) m.a.toggleAttribute('aria-current', m === now);
}
addEventListener('scroll', () => (menu(), ask()), { passive: true });
menu();

// Short or long, and you stay at the part you were reading
button.hidden = false;
button.addEventListener('click', () => {
  const parts = all<HTMLElement>('section');
  const mine =
    [...parts].reverse().find((p) => p.getBoundingClientRect().top < innerHeight * 0.4) ?? parts[0];
  const to = !short();
  root.classList.toggle('short', to);
  if (moves) root.classList.toggle('live', !to);
  button.firstChild!.textContent = to ? 'Long' : 'Short';
  button.setAttribute('aria-label', to ? 'Long version' : 'Short version');
  for (const s of stories) {
    say(s, to ? 1 : 3);
    if (!to) continue;
    s.stage.style.background = '';
    s.img?.removeAttribute('style');
    for (const w of s.words) w.el.removeAttribute('style');
  }
  if (!to && moves) lay();
  const top = mine === parts[0] ? 0 : mine.getBoundingClientRect().top + scrollY;
  scrollTo({ top: to && mine !== parts[0] ? top - innerHeight * 0.3 : top, behavior: 'instant' });
  menu();
  ask();
});

if (moves)
  document.fonts.load('600 100px Caslon').then(() => {
    space = weigh();
    lay();
    born = performance.now() + 500;
    ask();
    let soon = 0;
    addEventListener('resize', () => {
      if (root.clientWidth === width && Math.abs(innerHeight - view) < 130) return;
      clearTimeout(soon);
      soon = window.setTimeout(() => {
        if (short()) return;
        lay();
        ask();
      }, 120);
    });
  });
