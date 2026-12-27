import { answer, readTrace } from './answer';
import { figures, type Extra } from './figures';
import { bend, reach, type Point, type ways } from './line';

const $ = <T extends Element>(s: string, from: ParentNode = document) => from.querySelector<T>(s)!;
const all = <T extends Element>(s: string, from: ParentNode = document) => [
  ...from.querySelectorAll<T>(s),
];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const main = $<HTMLElement>('main');
const tip = $<SVGElement>('.tip');

interface Piece {
  path: SVGPathElement;
  // Where this piece starts and how long it is, counted along the whole line
  from: number;
  long: number;
  top: number;
  extras: { el: Element; at: number }[];
  shown: number;
}
let pieces: Piece[] = [];
let table: ReturnType<typeof ways> = [];
let total = 0;
let now = 0;
let frame = 0;

function draw() {
  const style = getComputedStyle(document.documentElement);
  const rail =
    parseFloat(style.getPropertyValue('--rail')) +
    parseFloat(getComputedStyle($('.first')).paddingLeft) -
    4;
  const round = innerWidth > 860 ? 30 : 18;
  let x = rail + 24;
  pieces = [];
  table = [];
  total = 0;
  for (const section of all<HTMLElement>('main > section')) {
    $('.line', section)?.remove();
    const [w, h, top] = [section.offsetWidth, section.offsetHeight, section.offsetTop];
    const stage = $<HTMLElement>('.stage', section);
    const figure = stage && figures[section.id](stage.offsetWidth, stage.offsetHeight);
    let points: Point[];
    let extras: Extra[] = [];
    let shift: Point = [0, 0];
    let span = [0, h];
    if (figure) {
      shift = [stage.offsetLeft, stage.offsetTop];
      span = [shift[1], shift[1] + stage.offsetHeight];
      const inside = figure.main.map(([a, b]): Point => [a + shift[0], b + shift[1]]);
      const turn = Math.max(8, shift[1] - (innerWidth > 860 ? 34 : 20));
      points = [[x, 0], [x, turn], [inside[0][0], turn], ...inside];
      const out = inside[inside.length - 1];
      // On a phone the words are under the figure, so the line moves to the side first
      const past = innerWidth > 860 ? out[0] : rail - 9;
      const low = out[1] + 16;
      points.push([out[0], low], [past, low], [past, h]);
      x = past;
      extras = figure.extras;
    } else if (section.id === 'top') {
      const from = $<HTMLElement>('.asked', section);
      points = [
        [x, from.offsetTop + from.offsetHeight / 2],
        [x, h],
      ];
    } else if (section.id === 'contact') {
      const mail = $<HTMLElement>('.mail', section);
      const y = mail.offsetTop + mail.offsetHeight / 2;
      points = [
        [x, 0],
        [x, 40],
        [rail - 9, 40],
        [rail - 9, y],
        [mail.offsetLeft - 4, y],
      ];
    } else {
      points = [
        [x, 0],
        [x, 40],
        [rail - 9, 40],
        [rail - 9, h],
      ];
      x = rail - 9;
      if (section.id === 'work')
        extras = all<HTMLElement>('.jobs li', section).map((li) => {
          const y = li.offsetTop + 15;
          return {
            at: y / h,
            svg: `<path class="other thin" pathLength="1" d="M${x} ${y}h${$('.jobs', section).getBoundingClientRect().left - x - 14}"/>`,
          };
        });
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'line');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<g class="below"></g><path class="main" d="${bend(points, round)}"/><g class="above"></g>`;
    section.append(svg);
    const path = $<SVGPathElement>('.main', svg);
    const long = path.getTotalLength();
    // Heights along the real, bent line
    const steps = Math.ceil(long / 14);
    let deep = table.length ? table[table.length - 1][0] : 0;
    let [begin, end] = [0, long];
    for (let i = 0; i <= steps; i++) {
      const s = (long * i) / steps;
      const y = path.getPointAtLength(s).y;
      if (y < span[0]) begin = s;
      if (y <= span[1]) end = s;
      deep = Math.max(deep, top + y);
      table.push([deep, total + s]);
    }
    const layer = { below: $('.below', svg), above: $('.above', svg) };
    const made = extras.map((e) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'extra still');
      g.setAttribute('transform', `translate(${shift[0]} ${shift[1]})`);
      g.innerHTML = e.svg;
      layer[
        /class="(?:other|box|thread")/.test(e.svg) && !e.svg.includes('full') ? 'below' : 'above'
      ].append(g);
      return { el: g, at: total + begin + (end - begin) * e.at };
    });
    path.style.strokeDasharray = `${long} ${long + 40}`;
    path.style.strokeDashoffset = `${long + 20}`;
    pieces.push({ path, from: total, long, top, extras: made, shown: -1 });
    total += long;
  }
}

function show(length: number) {
  for (const p of pieces) {
    const own = Math.min(Math.max(length - p.from, 0), p.long);
    if (own !== p.shown) {
      p.path.style.strokeDashoffset = `${own ? p.long - own : p.long + 20}`;
      p.shown = own;
      if (own > 0 && length <= p.from + p.long) {
        const at = p.path.getPointAtLength(own);
        tip.style.transform = `translate(${at.x}px, ${at.y + p.top}px)`;
      }
    }
    for (const e of p.extras) {
      const on = length >= e.at && length > p.from;
      if (on !== e.el.classList.contains('on')) e.el.classList.toggle('on', on);
    }
  }
}

const goal = () => {
  if (calm.matches || scrollY + innerHeight > document.documentElement.scrollHeight - 4)
    return total;
  // At the very top the line has only just left
  return reach(table, scrollY + innerHeight * Math.min(0.82, 0.55 + scrollY / innerHeight));
};

let before = 0;
function step(time: number) {
  const to = goal();
  const part = 1 - Math.exp(-Math.min(time - before, 50) / 130);
  before = time;
  const gap = to - now;
  if (Math.abs(gap) < 0.5) now = to;
  else now += gap * part;
  show(now);
  frame = now === to ? 0 : requestAnimationFrame(step);
}
function wake() {
  if (frame) return;
  before = performance.now();
  frame = requestAnimationFrame(step);
}

function settle() {
  draw();
  now = goal();
  show(now);
  requestAnimationFrame(() => {
    all('.extra').forEach((e) => e.classList.remove('still'));
    document.documentElement.classList.add('live');
  });
}

const links = all<HTMLAnchorElement>('nav a[href^="#"]');
const seen = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const id =
        e.target.id === 'smaller' || e.target.classList.contains('part')
          ? 'projects'
          : e.target.id === 'certificates'
            ? 'skills'
            : e.target.id;
      for (const a of links)
        if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
all('main > section').forEach((s) => seen.observe(s));

async function visit() {
  const [trip] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const ms = trip ? trip.responseStart - trip.requestStart : 0;
  let told = {};
  try {
    const got = await fetch('/cdn-cgi/trace');
    if (got.ok) told = readTrace(await got.text());
  } catch {
    // Away from Cloudflare there's no trace, and the sentence works without it
  }
  $('.asked output').textContent = answer(told, ms);
}

document.fonts.ready.then(() => {
  settle();
  let wide = main.offsetWidth;
  let high = main.offsetHeight;
  new ResizeObserver(() => {
    if (main.offsetWidth === wide && main.offsetHeight === high) return;
    wide = main.offsetWidth;
    high = main.offsetHeight;
    settle();
  }).observe(main);
  addEventListener('scroll', wake, { passive: true });
  calm.addEventListener('change', wake);
});
visit();
