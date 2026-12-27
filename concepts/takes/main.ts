import { pileUp } from '../shared/deck';
import { filled, stops } from './stops';
import { daysUntil, Gather, moves, nextCheck, since, think } from './time';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const start = performance.now();
const all = <T extends Element>(q: string, el: ParentNode = document) => [
  ...el.querySelectorAll<T>(q),
];
const one = <T extends Element>(q: string, el: ParentNode = document) => el.querySelector<T>(q)!;

// One loop for everything that moves. It stops by itself when nothing is left to move.
type Step = (t: number) => boolean;
const running = new Map<string, { from: number; step: Step }>();
let frame = 0;
const loop = (now: number) => {
  for (const [name, { from, step }] of running) if (!step(now - from)) running.delete(name);
  frame = running.size ? requestAnimationFrame(loop) : 0;
};
const run = (name: string, step: Step) => {
  running.set(name, { from: performance.now(), step });
  frame ||= requestAnimationFrame(loop);
};

type Demo = (el: HTMLElement) => { play?: () => void; second?: (t: number) => void };

const demos: Record<string, Demo> = {
  pay(el) {
    const coins = one<HTMLElement>('.pay', el);
    const sum = one('output', el);
    const log = one('.log', el);
    let balance = 274;
    return {
      play() {
        coins.classList.remove('go');
        void coins.offsetWidth;
        coins.classList.add('go');
        const before = balance;
        balance += 150;
        log.textContent = '';
        run('pay', (t) => {
          if (t < 560 && !calm) return true;
          sum.textContent = String(balance);
          log.textContent = `${before} + 100 + 50 = ${balance}. Both arrived.`;
          return false;
        });
      },
    };
  },

  search(el) {
    const canvas = one<HTMLCanvasElement>('canvas', el);
    const pen = canvas.getContext('2d')!;
    const hits = one<HTMLElement>('.hits', el);
    const draw = (found: boolean) => {
      const { width, height } = canvas.getBoundingClientRect();
      const scale = Math.min(2, devicePixelRatio);
      canvas.width = width * scale;
      canvas.height = height * scale;
      pen.scale(scale, scale);
      // 50,000 pieces, drawn as 5,000 dots of ten
      const gap = Math.sqrt((width * height) / 5000);
      const across = Math.floor(width / gap);
      pen.fillStyle = `rgb(20 17 11 / ${found ? 0.24 : 0.85})`;
      for (let i = 0; i < 5000; i++)
        pen.fillRect((i % across) * gap, Math.floor(i / across) * gap, gap * 0.5, gap * 0.5);
      if (!found) return;
      pen.fillStyle = '#14110b';
      for (const [x, y] of [
        [0.68, 0.3],
        [0.27, 0.68],
      ]) {
        pen.beginPath();
        pen.arc(width * x, height * y, 11, 0, 7);
        pen.fill();
      }
    };
    draw(true);
    addEventListener('resize', () => draw(true));
    return {
      play() {
        draw(false);
        hits.style.visibility = 'hidden';
        run('search', (t) => {
          if (t < 51) return true;
          draw(true);
          hits.style.visibility = '';
          return false;
        });
      },
    };
  },

  like(el) {
    const heart = one('.heart', el);
    const [clicks, requests] = all('.count b', el);
    let n = 0;
    let sent = 0;
    const likes = new Gather(100, () => (requests.textContent = String(++sent)));
    heart.addEventListener('click', () => {
      clicks.textContent = String(++n);
      heart.classList.toggle('on', true);
      likes.click(performance.now());
      run('like', () => {
        const before = sent;
        likes.tick(performance.now());
        return sent === before;
      });
    });
    return {};
  },

  tap(el) {
    const card = one('.card', el);
    const screen = one('.screen', el);
    const [title, line] = all('b, span', screen);
    const say = (a: string, b: string, yes = false) => {
      title.textContent = a;
      line.textContent = b;
      screen.classList.toggle('yes', yes);
    };
    const play = () => {
      card.classList.add('on');
      say('Ready to Scan', 'Tap your NFC card to check in');
      let asked = false;
      run('tap', (t) => {
        if (!asked && t > 260) {
          asked = true;
          say('Processing...', 'Checking card with server');
        }
        if (t > 640) card.classList.remove('on');
        if (t < 900) return true;
        say('CHECKED IN', 'Event #1', true);
        return false;
      });
    };
    card.addEventListener('click', play);
    return { play };
  },

  think(el) {
    const [fast, slow] = all('output', el);
    const dots = all('.fast i', el);
    const fill = one<HTMLElement>('.slow i', el);
    return {
      play() {
        for (const d of dots) d.classList.remove('on');
        let lit = 0;
        run('think', (t) => {
          const { stockfish, cognimax } = moves(t);
          while (lit < stockfish) dots[lit++].classList.add('on');
          fast.textContent = `${stockfish} moves`;
          slow.textContent = cognimax ? '1 move' : 'thinking';
          fill.style.transform = `scaleY(${Math.min(1, t / think.cognimax)})`;
          return !cognimax;
        });
      },
    };
  },

  wake(el) {
    const bar = one<HTMLElement>('.bar i', el);
    const said = one('.said', el);
    const here = one('output', el);
    let ready = false;
    return {
      second(t) {
        here.textContent = since(t);
        bar.style.transform = `scaleX(${Math.min(1, t / 24000)})`;
        if (t < 24000 || ready) return;
        ready = true;
        said.textContent =
          'It would be running by now. Then it waits 30 minutes, and turns itself off if nobody runs anything.';
      },
    };
  },

  check(el) {
    const left = one('output', el);
    const ring = one<SVGElement>('.go', el);
    return {
      second() {
        const s = nextCheck(Date.now());
        left.textContent = since(s * 1000);
        ring.style.strokeDasharray = `${300 - s} 300`;
      },
    };
  },

  setup(el) {
    all<HTMLElement>('li', el).forEach((li, i) => li.style.setProperty('--i', String(i)));
    return {
      play() {
        el.classList.remove('play');
        void el.offsetWidth;
        el.classList.add('play');
      },
    };
  },

  views(el) {
    const n = one('output', el);
    let seen = 0;
    const rest = one('p:last-child span', el);
    return {
      play: () => {
        n.textContent = String(++seen);
        rest.textContent = seen === 1 ? 'view, and it’s yours' : 'views, all of them yours';
      },
    };
  },
};

// Each demo plays once when its place comes up, and ticks every second while it's there
const live = new Set<(t: number) => void>();
const places = new Map<HTMLElement, (on: boolean) => void>();
for (const el of all<HTMLElement>('[data-demo]')) {
  const demo = demos[el.dataset.demo!]?.(el);
  if (!demo) continue;
  const { play, second } = demo;
  if (second) second(0);
  if (play) one('.again', el)?.addEventListener('click', play);
  let played = false;
  let was = false;
  places.set(el, (on) => {
    if (on === was) return;
    was = on;
    if (second) live[on ? 'add' : 'delete'](second);
    if (on && second) second(performance.now() - start);
    if (!on) return void (el.dataset.demo === 'views' && (played = false));
    if (!played && play) play();
    played = true;
  });
}

const here = one('.here output');
const tick = () => {
  if (document.hidden) return;
  const t = performance.now() - start;
  here.textContent = since(t);
  for (const f of live) f(t);
};
setInterval(tick, 1000);

const days = daysUntil(Date.now());
if (days) one('#days').textContent = `${days} ${days === 1 ? 'day' : 'days'}`;

// The menu shows which part you're in
const links = all<HTMLAnchorElement>('nav a[href^="#"]');
const parts = all<HTMLElement>('.read > section');
const cards = all<HTMLElement>('.pin > section');
const menu = (id: string) =>
  links.forEach((a) =>
    a.hash === `#${id}`
      ? a.setAttribute('aria-current', 'true')
      : a.removeAttribute('aria-current'),
  );
const small = () => innerWidth <= 860;
const halves = cards.map((c) => [
  one<HTMLElement>('.words, .hello', c),
  one<HTMLElement>('.stage, .list', c),
]);

const deck = pileUp({
  ids: () => stops(small()).map((s) => s.id),
  ms: 560,
  cards: halves.flat(),
  shows: (k) => (small() ? k : k >> 1),
  fits: () => [...cards, ...halves.flat()].every((el) => el.scrollHeight <= el.clientHeight + 1),
  move(q, deep) {
    const phone = small();
    const row = stops(phone);
    const near = row[Math.round(q)];
    const still = Math.abs(q - Math.round(q)) < 0.03 && deep < innerHeight / 2;
    cards.forEach((el, k) => {
      const { here: come, trying } = filled(phone, calm ? Math.round(q) : q, k);
      el.style.setProperty('--here', come.toFixed(4));
      el.style.setProperty('--trying', trying.toFixed(4));
      const showing = near.band === k && (!phone || near.trying);
      if (still || !showing) places.get(el)?.(still && showing);
    });
    const at = parts.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.5);
    menu(
      !at
        ? 'projects'
        : at.id === 'smaller'
          ? 'projects'
          : at.id === 'certificates'
            ? 'skills'
            : at.id,
    );
  },
});

// The next bands are already inside the window, so their pictures don't have to wait
addEventListener('load', () => {
  for (const img of all<HTMLImageElement>('.pin img')) img.loading = 'eager';
});

// On a window the bands don't fit in, the page scrolls through them
for (const [el, show] of places)
  new IntersectionObserver(([e]) => deck.live || show(e.isIntersecting), {
    threshold: 0.45,
  }).observe(el);
