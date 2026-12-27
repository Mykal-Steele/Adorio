import { pictures, type Picture } from './pictures';
import { stops } from './tell';
import { depth, inside, path, rest, view } from './zoom';

const one = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const root = document.documentElement;
const canvas = one<HTMLCanvasElement>('canvas');
const c = canvas.getContext('2d')!;
const parts = stops.map(({ id }) => document.getElementById(id)!);
const contact = document.getElementById('contact')!;
const into = one<HTMLAnchorElement>('.into');
const menu = all<HTMLAnchorElement>('header a[href^="#"]');
const strip = all<HTMLAnchorElement>('.strip a');
const names = new Map(strip.map((a) => [a.hash.slice(1), a.title]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

const photos = stops.map(({ id }) => one<HTMLImageElement>(`img[data-id="${id}"]`));
const ready = photos.map(() => false);
const list = stops.map(({ id }) => pictures[id]);
const last = list.length - 1;
const white = { id: 'lists', paper: '#ffffff', ink: '#14171c' };

const stage = { w: 0, h: 0 };
let sharp = 1;
let tops: number[] = [];
let marks: { id: string; y: number }[] = [];
let far = 0;
let asked = false;
let shown = -1;

function fetchNear(i: number) {
  for (const n of [i, i + 1, i - 1, i + 2]) {
    const img = photos[n];
    if (!img || ready[n] || img.dataset.asked) continue;
    img.dataset.asked = '1';
    img.loading = 'eager';
    img.decode().then(
      () => {
        ready[n] = true;
        ask();
      },
      () => delete img.dataset.asked,
    );
  }
}

const put = (scale: number, x: number, y: number) =>
  c.setTransform(scale * sharp, 0, 0, scale * sharp, x * sharp, y * sharp);

// A picture with its own colours around it, wide enough that no zoom gets past them
function picture(i: number) {
  const pic: Picture = list[i];
  const r = rest(pic, stage);
  const more = stage.w * 3;
  const half = stage.h / 2;
  c.fillStyle = pic.fill[0];
  c.fillRect(-more, half - more, stage.w + more * 2, more);
  c.fillStyle = pic.fill[1];
  c.fillRect(-more, half, stage.w + more * 2, more);
  if (ready[i]) c.drawImage(photos[i], r.x, r.y, r.w, r.h);
}

function draw(d: number) {
  const i = Math.min(last, Math.floor(d));
  const t = d - i;
  const v = t ? view(list[i], stage, t) : null;
  put(v?.scale ?? 1, v?.x ?? 0, v?.y ?? 0);
  picture(i);
  if (!v) return;
  c.save();
  c.beginPath();
  path(list[i], stage).forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  // The spot looks like itself first, and then you see what's in it
  c.globalAlpha = Math.min(1, t / 0.22);
  put(v.inner.scale, v.inner.x, v.inner.y);
  picture(i + 1);
  c.restore();
}

function where(y: number) {
  if (y < far) return depth(y, tops);
  // At the end it goes all the way back out to the first picture
  const p = Math.min(1, Math.max(0, (y - far) / (root.scrollHeight - innerHeight - far)));
  return last * (1 - p * p * (3 - 2 * p));
}

function frame() {
  asked = false;
  const y = scrollY;
  let d = where(y);
  if (calm.matches) d = Math.round(d);
  fetchNear(Math.floor(d));
  const covered = marks[last + 1].y - y <= 0 && contact.offsetTop - y > innerHeight;
  if (!covered) draw(d);

  const i = Math.round(d);
  if (i !== shown) {
    shown = i;
    const next = stops[i + 1];
    if (next) {
      into.href = `#${next.id}`;
      into.lastElementChild!.textContent = names.get(next.id)!;
      const { x, y: top, k } = inside(path(list[i], stage), stage);
      // Whole, even when the spot is at the edge
      into.hidden = false;
      const half = into.offsetWidth / 2 + 10;
      const mid = x + (stage.w * k) / 2;
      into.style.left = `${Math.min(stage.w - half, Math.max(half, mid))}px`;
      into.style.top = `${top + (stage.h * k) / 2}px`;
    }
  }
  into.hidden = i === last || Math.abs(d - i) > 0.002 || y >= far;

  // The lists are on white, and the menu is too while they're under it
  const listed = y + 40 >= marks[last + 1].y - 90 && y + 40 < far;
  const paper = listed ? white : stops[y >= far - innerHeight / 2 ? 0 : i];
  if (root.dataset.at !== paper.id) {
    root.dataset.at = paper.id;
    root.style.setProperty('--paper', paper.paper);
    root.style.setProperty('--ink', paper.ink);
  }
  const line = y + innerHeight * 0.4;
  const now = marks.findLast((m) => m.y <= line)?.id ?? 'top';
  for (const a of strip) mark(a, a.hash === `#${now}` || (now === 'more' && a.hash === '#hosting'));
  const part =
    now in pictures && now !== 'top' ? 'nfc-attendance' : now === 'more' ? 'nfc-attendance' : now;
  for (const a of menu) mark(a, a.hash === `#${part}`);
}
const mark = (a: Element, on: boolean) =>
  on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');

function ask() {
  if (!asked) requestAnimationFrame(frame);
  asked = true;
}

// From the top of the page, whatever box it's in
const topOf = (el: Element) => el.getBoundingClientRect().top + scrollY;

function measure() {
  const r = canvas.parentElement!.getBoundingClientRect();
  sharp = Math.min(2, devicePixelRatio);
  if (stage.w !== r.width || stage.h !== r.height || canvas.width !== Math.round(r.width * sharp)) {
    stage.w = r.width;
    stage.h = r.height;
    canvas.width = Math.round(r.width * sharp);
    canvas.height = Math.round(r.height * sharp);
  }
  c.imageSmoothingQuality = 'high';
  tops = parts.map((el, i) =>
    narrow.matches || !i ? el.offsetTop : el.offsetTop + (el.offsetHeight - innerHeight) / 2,
  );
  marks = [...parts, ...all<HTMLElement>('.rest > section'), contact].map((el) => ({
    id: el.id,
    y: topOf(el),
  }));
  far = contact.offsetTop;
  shown = -1;
  ask();
}

root.classList.add('live');
measure();
addEventListener('scroll', ask, { passive: true });
new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
calm.addEventListener('change', ask);

const frameBox = one<HTMLDialogElement>('dialog');
for (const a of all<HTMLAnchorElement>('.shot'))
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const words = a.querySelector('img')!.alt;
    const img = frameBox.querySelector('img')!;
    img.src = a.href;
    img.alt = words;
    frameBox.querySelector('p')!.textContent = words;
    frameBox.showModal();
  });
frameBox.addEventListener('click', (e) => {
  if (e.target === frameBox || (e.target as Element).closest('button')) frameBox.close();
});
