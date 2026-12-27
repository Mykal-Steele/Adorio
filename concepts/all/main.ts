import { deal, half, settle } from './cut';
import { sites } from './sites';

const all = <T extends HTMLElement>(q: string, from: ParentNode = document) => [
  ...from.querySelectorAll<T>(q),
];
const strip = (host: string) => `/img/${host}-name.webp`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const net = (navigator as { connection?: { saveData?: boolean } }).connection;
const saving = () => net?.saveData === true;

const ready = new Map<string, Promise<unknown>>();
function load(host: string) {
  if (!ready.has(host)) {
    const im = new Image();
    im.src = strip(host);
    ready.set(
      host,
      im.decode().catch(() => ready.delete(host)),
    );
  }
  return ready.get(host);
}

// The letters
const tiles = all<HTMLAnchorElement>('.tile');
const names = new Map<string, string>(sites.map((s) => [s.host, s.name]));
let busy = false;

const hosts = sites.map((s) => s.host);
const shown = () => tiles.map((t) => t.dataset.host as string);
let coming: string[] | undefined;

async function shuffle() {
  if (busy) return;
  busy = true;
  const now = shown();
  const held = () => tiles.flatMap((t, i) => (t.matches(':hover, :focus-visible') ? [i] : []));
  const dealt = coming ?? deal(hosts, now, []);
  await Promise.all(dealt.map(load));
  // A letter never changes under someone's finger, so look again now that the pictures are here
  const next = settle(now, dealt, held());
  const turns = tiles.map((tile, i) => {
    if (next[i] === now[i]) return;
    const cut = tile.querySelector('.cut') as HTMLElement;
    const old = cut.lastElementChild as HTMLElement;
    const fresh = old.cloneNode() as HTMLElement;
    fresh.style.backgroundImage = `url(${strip(next[i])})`;
    cut.append(fresh);
    tile.dataset.host = next[i];
    tile.href = `https://${next[i]}.oakar.dev`;
    (tile.querySelector('.from') as HTMLElement).textContent = names.get(next[i]) as string;
    if (calm.matches) return old.remove();
    const how = {
      duration: 420,
      delay: i * 70,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      fill: 'backwards' as const,
    };
    old.animate({ translate: ['0 0', '0 100%'] }, how);
    return fresh
      .animate({ translate: ['0 -100%', '0 0'] }, how)
      .finished.catch(() => {})
      .then(() => old.remove());
  });
  await Promise.all(turns);
  busy = false;
  // Have the next seven ready, so the button answers at once
  coming = deal(hosts, shown(), []);
  if (!saving()) coming.forEach(load);
}

const again = document.querySelector<HTMLButtonElement>('.again');
if (again) {
  again.hidden = false;
  again.addEventListener('click', shuffle);
}
if (!calm.matches && !saving())
  addEventListener('load', () => setTimeout(() => scrollY < innerHeight / 2 && shuffle(), 1100), {
    once: true,
  });

// The bar: a small copy of the name, written by the card you're looking at
const bar = document.querySelector('.bar') as HTMLElement;
const parts = {
  first: bar.querySelector('.first') as HTMLElement,
  last: bar.querySelector('.last') as HTMLElement,
};
const cards = all<HTMLLIElement>('li[data-host]').filter((l) => !l.querySelector('.tile'));
const column = (li: HTMLElement) => {
  const row = [...(li.parentElement as HTMLElement).children] as HTMLElement[];
  const columns = new Set(row.map((c) => c.offsetLeft)).size;
  return half(li.offsetLeft === row[0].offsetLeft ? 0 : 1, columns);
};
bar.hidden = false;
new IntersectionObserver(([e]) => bar.classList.toggle('on', !e.isIntersecting), {
  rootMargin: '-60px 0px 0px',
}).observe(document.querySelector('.tiles') as HTMLElement);

const looking = new IntersectionObserver(
  (seen) => {
    for (const e of seen) {
      if (!e.isIntersecting) continue;
      const li = e.target as HTMLLIElement;
      const host = li.dataset.host as string;
      load(host)?.then(() => {
        for (const p of column(li)) parts[p].style.backgroundImage = `url(${strip(host)})`;
      });
    }
  },
  { rootMargin: '-45% 0px -54%' },
);

// The films. One is fetched when its card is close, plays once when most of it is in view, and then the picture is back.
const films = new Map<HTMLElement, Promise<HTMLVideoElement | undefined>>();
function film(li: HTMLElement) {
  let f = films.get(li);
  if (!f) {
    // Fetched whole, because Safari only streams from servers that answer in pieces
    f = fetch(`/img/${li.dataset.host}.mp4`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((data) => {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.src = URL.createObjectURL(new Blob([data], { type: 'video/mp4' }));
        v.addEventListener('playing', () => v.classList.add('on'));
        v.addEventListener('ended', () => v.classList.remove('on'));
        (li.querySelector('.shots img') as HTMLElement).after(v);
        return v;
      })
      .catch(() => undefined);
    films.set(li, f);
  }
  return f;
}
const inView = new Set<HTMLElement>();
const play = async (li: HTMLElement) => {
  const v = await film(li);
  if (!v || !inView.has(li) || !v.paused) return;
  v.currentTime = 0;
  v.play().catch(() => {});
};
const near = new IntersectionObserver(
  (seen) => {
    for (const e of seen)
      if (e.isIntersecting) {
        const li = e.target as HTMLElement;
        near.unobserve(li);
        load(li.dataset.host as string);
        if (!calm.matches && !saving()) film(li);
      }
  },
  { rootMargin: '60% 0px' },
);
const facing = new IntersectionObserver(
  (seen) => {
    for (const e of seen) {
      const li = (e.target as HTMLElement).closest('li') as HTMLElement;
      if (e.isIntersecting) {
        inView.add(li);
        if (!calm.matches && !saving()) play(li);
      } else {
        inView.delete(li);
        films.get(li)?.then((v) => {
          if (v && !v.paused) {
            v.pause();
            v.classList.remove('on');
          }
        });
      }
    }
  },
  { threshold: 0.7 },
);
for (const li of cards) {
  near.observe(li);
  looking.observe(li);
  facing.observe(li.querySelector('.shots') as HTMLElement);
  li.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && !calm.matches) play(li);
  });
}
