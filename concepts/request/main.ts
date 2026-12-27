import { pileUp } from '../shared/deck';
import { answer, readTrace } from './answer';
import { asks, press, says, start, type State } from './ask';
import { figures, type Extra } from './figures';
import { bend, reach, type Point, type ways } from './line';
import { BREAK, bulge, drawn, edge, pan } from './push';

const $ = <T extends Element>(s: string, from: ParentNode = document) => from.querySelector<T>(s)!;
const all = <T extends Element>(s: string, from: ParentNode = document) => [
  ...from.querySelectorAll<T>(s),
];
const make = (tag: string, kind: string, inside = '') => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  el.setAttribute('class', kind);
  el.innerHTML = inside;
  return el;
};
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 861px)');

interface Piece {
  section: HTMLElement;
  path: SVGPathElement;
  tip: SVGElement;
  // Where this piece starts and how long it is, counted along the whole line
  from: number;
  long: number;
  // Where it comes in and goes out, counted from the left
  enter: number;
  leave: number;
  // Heights in the page along this piece, with the length at each
  heights: ReturnType<typeof ways>;
  own: number;
  // Where the drawing starts and ends in it
  begin: number;
  end: number;
  extras: { el: Element; at: number; fresh: boolean }[];
}
const stations = all<HTMLElement>('.station').map((el) => ({
  el,
  id: el.id,
  ground: el.appendChild(make('svg', 'ground', '<path/>')) as SVGElement,
}));
const sections = all<HTMLElement>('main section');
const states: Record<string, State> = Object.fromEntries(
  Object.keys(asks).map((id) => [id, start(id)]),
);
let pieces: Piece[] = [];
let table: ReturnType<typeof ways> = [];
let total = 0;
let now = 0;
let frame = 0;
let live = false;
// How far above the lower edge of a window the request waits, and how far that edge can bend
let rest = 0;
let deep = 0;
// While a request is sent again: its station, and how much of the line has been drawn
let again: { k: number; own: number } | null = null;

// One piece of the line, coming in at x
function lay(section: HTMLElement, x: number): Piece {
  const css = getComputedStyle(root);
  const px = (name: string) => parseFloat(css.getPropertyValue(name));
  const big = wide.matches;
  const side = parseFloat(getComputedStyle($('.first')).paddingRight);
  const rail = px('--rail') + side - 4;
  const round = big ? 30 : 18;
  const enter = x || rail + 24;
  x = enter;
  $('.line', section)?.remove();
  const id = section.id || stations.find((s) => s.el === section)!.id;
  const station = section.matches('.station');
  const last = section === stations[stations.length - 1].el;
  const [w, h, top] = [section.offsetWidth, section.offsetHeight, section.offsetTop];
  const from = station && id !== 'top' ? -rest : 0;
  const to = station && !last ? h - rest : h;
  const stage = $<HTMLElement>('.stage', section);
  const figure = stage && figures[id](stage.offsetWidth, stage.offsetHeight, states[id]);
  let points: Point[];
  let extras: Extra[] = [];
  let shift: Point = [0, 0];
  let span = [0, h];
  if (figure) {
    shift = [stage.offsetLeft, stage.offsetTop];
    span = [shift[1], shift[1] + stage.offsetHeight];
    const inside = figure.main.map(([a, b]): Point => [a + shift[0], b + shift[1]]);
    const turn = Math.max(8, shift[1] - (big ? 34 : live ? 9 : 20));
    points = [[x, from], [x, turn], [inside[0][0], turn], ...inside];
    deep = Math.min(live ? Math.max(24, turn - from - rest - round - 4) : 0, big ? 74 : 54);
    const out = inside[inside.length - 1];
    // On a phone the words are under the figure, so the line moves to the side first
    const past = big ? out[0] : rail - 9;
    const low = out[1] + (big ? 16 : 9);
    points.push([out[0], low], [past, low], [past, to]);
    x = past;
    extras = figure.extras;
  } else if (id === 'top') {
    const asked = $<HTMLElement>('.asked', section);
    points = [
      [x, asked.offsetTop + asked.offsetHeight / 2],
      [x, to],
    ];
  } else if (id === 'projects') {
    points = [
      [x, from],
      [x, to],
    ];
    extras = all<HTMLElement>('li', section).map((li) => {
      const y = li.offsetTop + li.offsetHeight / 2;
      return { at: y / h, svg: `<circle class="stop" cx="${x}" cy="${y}" r="${big ? 13 : 9}"/>` };
    });
  } else if (id === 'contact') {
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
    if (id === 'work')
      extras = all<HTMLElement>('.jobs li', section).map((li) => {
        const y = li.offsetTop + 15;
        return {
          at: y / h,
          svg: `<path class="other thin" pathLength="1" d="M${x} ${y}h${$('.jobs', section).getBoundingClientRect().left - x - 14}"/>`,
        };
      });
  }
  const svg = make(
    'svg',
    'line',
    `<g class="below"></g><path class="main" d="${bend(points, round)}"/><g class="above"></g><g class="tip"><circle r="${px('--tip')}"/></g>`,
  );
  svg.setAttribute('aria-hidden', 'true');
  section.append(svg);
  const path = $<SVGPathElement>('.main', svg);
  const long = path.getTotalLength();
  // Heights along the real, bent line
  const steps = Math.ceil(long / (station && live ? 40 : 14));
  const heights: Piece['heights'] = [];
  let [begin, end] = [0, long];
  for (let i = 0; i <= steps; i++) {
    const s = (long * i) / steps;
    const y = path.getPointAtLength(s).y;
    if (y < span[0]) begin = s;
    if (y <= span[1]) end = s;
    heights.push([top + y, s]);
  }
  const layer = { below: $('.below', svg), above: $('.above', svg) };
  const made = extras.map((e) => {
    const g = make('g', 'extra still', e.svg);
    g.setAttribute('transform', `translate(${shift[0]} ${shift[1]})`);
    const under = /class="(?:other|box|thread")/.test(e.svg) && !e.svg.includes('full');
    layer[under ? 'below' : 'above'].append(g);
    return { el: g, at: begin + (end - begin) * e.at, fresh: Boolean(e.fresh) };
  });
  path.style.strokeDasharray = `${long} ${long + 40}`;
  return {
    section,
    path,
    tip: $('.tip', svg),
    from: 0,
    long,
    enter,
    leave: x,
    heights,
    own: -1,
    begin,
    end,
    extras: made,
  };
}
// Puts the pieces one after the other
function join() {
  total = 0;
  table = [];
  let lowest = 0;
  for (const p of pieces) {
    p.from = total;
    for (const [y, s] of p.heights) table.push([(lowest = Math.max(lowest, y)), total + s]);
    total += p.long;
  }
}
function draw() {
  const css = getComputedStyle(root);
  const px = (name: string) => parseFloat(css.getPropertyValue(name));
  rest = live ? px('--band') + px('--tip') : 0;
  pieces = [];
  for (const section of sections) pieces.push(lay(section, pieces.at(-1)?.leave ?? 0));
  join();
}
// Only what a press has changed, and the next piece when the line now comes out somewhere else
function redraw(k: number) {
  const was = pieces[k].leave;
  pieces[k] = lay(sections[k], pieces[k].enter);
  if (pieces[k].leave !== was) pieces[k + 1] = lay(sections[k + 1], pieces[k].leave);
  join();
}

function part(p: Piece, own: number, tip: boolean, squeeze = 0) {
  if (own === p.own && !tip && p.tip.style.visibility === 'hidden') return;
  p.own = own;
  p.path.style.strokeDashoffset = `${own ? p.long - own : p.long + 20}`;
  p.tip.style.visibility = tip ? 'visible' : 'hidden';
  if (tip) {
    const at = p.path.getPointAtLength(own);
    p.tip.style.transform = `translate(${at.x}px, ${at.y}px) scale(${1 + squeeze * 0.34}, ${1 - squeeze * 0.24})`;
  }
  for (const e of p.extras) {
    const on = own > 0 && own >= e.at;
    if (on !== e.el.classList.contains('on')) e.el.classList.toggle('on', on);
  }
}
function show(length: number, squeeze = 0) {
  pieces.forEach((p, k) => {
    let own = Math.min(Math.max(length - p.from, 0), p.long);
    const mine = own > 0 && length <= p.from + p.long;
    if (again?.k === k) own = again.own;
    part(p, own, mine || again?.k === k, squeeze);
  });
}

// Below the pinned windows, or when they don't fit, the line follows the page
const goal = () => {
  if (calm.matches || scrollY + innerHeight > root.scrollHeight - 4) return total;
  const y = scrollY + innerHeight * Math.min(0.82, 0.55 + scrollY / innerHeight);
  return reach(table, y);
};
const passed = () => pieces[stations.length - 1].from + pieces[stations.length - 1].long;
let before = 0;
function step(time: number) {
  frame = 0;
  const to = live ? Math.max(goal(), passed()) : goal();
  const share = 1 - Math.exp(-Math.min(time - before, 50) / 90);
  before = time;
  now = Math.abs(to - now) < 0.5 ? to : now + (to - now) * share;
  show(now);
  if (now !== to) frame = requestAnimationFrame(step);
}
function wake() {
  if (frame) return;
  before = performance.now();
  frame = requestAnimationFrame(step);
}

const links = all<HTMLAnchorElement>('nav a[href^="#"]');
function mark() {
  let here = live && deck && deck.q < 0.5 ? '' : 'projects';
  if (!live && scrollY < innerHeight / 2) here = '';
  for (const s of sections)
    if (!s.matches('.station') && s.getBoundingClientRect().top < innerHeight * 0.45)
      here = s.id === 'smaller' ? 'projects' : s.id === 'certificates' ? 'skills' : s.id;
  for (const a of links)
    if (a.hash === `#${here}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

// Everything in a window has to be above the edge the request waits on
const holds = ({ el }: (typeof stations)[number]) => {
  const box = el.getBoundingClientRect();
  const inside = all<HTMLElement>('h1, h2, li, p, output, .ask > *, a', el);
  const stage = $<HTMLElement>('.stage', el);
  return (
    inside.every((e) => {
      const b = e.getBoundingClientRect();
      return b.bottom <= box.bottom - rest + 4 && b.right <= box.right - 8 && b.top >= box.top + 48;
    }) &&
    (!stage || stage.offsetHeight >= (wide.matches ? 250 : 148))
  );
};

let deck: ReturnType<typeof pileUp> | undefined;
deck = pileUp({
  ids: ['top', 'projects', ...stations.slice(2).map((s) => s.id)],
  ms: 900,
  cards: stations.map((s) => s.el),
  fits() {
    live = true;
    const css = getComputedStyle(root);
    rest = parseFloat(css.getPropertyValue('--band')) + parseFloat(css.getPropertyValue('--tip'));
    live = stations.every(holds);
    return live;
  },
  measure() {
    again = null;
    draw();
  },
  move(q, below) {
    const at = calm.matches ? Math.round(q) : q;
    const k = Math.min(Math.floor(at), stations.length - 1);
    const f = at - k;
    if (f || below > 0) again = null;
    const s = k + pan(f);
    const bent = bulge(f, deep);
    stations.forEach(({ el, ground }, i) => {
      const off = i - s;
      el.style.transform = `translateY(${(off * 100).toFixed(3)}%)`;
      el.classList.toggle('far', Math.abs(off) > 1.12);
      if (!i || Math.abs(off) > 1.12) return;
      const x = pieces[i].enter;
      const d = edge(el.offsetWidth, el.offsetHeight + 200, x, i === k + 1 ? bent : 0);
      $('path', ground).setAttribute('d', d);
    });
    if (below > 0) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      const { from, long } = pieces[k];
      const next = f ? drawn(f, pieces[k + 1].long, deep) : 0;
      now = from + long + next;
      show(now, f <= BREAK ? f / BREAK : 0);
    }
    if (deck) mark();
  },
});

function settle() {
  if (!live) {
    again = null;
    for (const { el } of stations) el.style.transform = '';
    draw();
    now = goal();
  }
  show(now);
  mark();
  requestAnimationFrame(() => {
    all('.extra').forEach((e) => e.classList.remove('still'));
    root.classList.add('ready');
  });
}

// Something is sent through a project
function send(k: number, whole: boolean) {
  redraw(k);
  now = live ? pieces[k].from + pieces[k].long : goal();
  const p = pieces[k];
  again = whole && !calm.matches ? { k, own: p.begin } : null;
  show(now);
  const fresh = p.extras.filter((e) => e.fresh);
  if (!whole) for (const e of fresh) e.el.classList.remove('on');
  requestAnimationFrame(() => {
    all('.extra').forEach((e) => e.classList.remove('still'));
    if (whole) return;
    p.own = -1;
    requestAnimationFrame(() => show(now));
  });
  const mine = again;
  if (!mine) return;
  const began = performance.now();
  const run = (time: number) => {
    // Somebody scrolled on, or pressed again
    if (again !== mine) return;
    const t = Math.min(1, Math.max(0, time - began) / 800);
    mine.own = p.begin + (p.long - p.begin) * t * (2 - t);
    if (t === 1) again = null;
    show(now);
    if (t < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}
stations.forEach(({ el, id }, k) => {
  const box = el.querySelector('.ask');
  if (!box) return;
  const { kind } = asks[id];
  const told = $<HTMLOutputElement>('output', box);
  const go = (what: string, value: number) => {
    states[id] = press(id, states[id], what, value);
    told.textContent = says(id, states[id]);
    for (const b of all<HTMLButtonElement>('button[aria-pressed]', box))
      b.setAttribute('aria-pressed', String(b.dataset.do === states[id].pick));
    send(k, kind === 'choice');
  };
  for (const b of all<HTMLButtonElement>('button', box))
    b.addEventListener('click', (e) => go(b.dataset.do!, e.timeStamp));
  const slide = box.querySelector('input');
  slide?.addEventListener('input', () => go(slide.dataset.do!, Number(slide.value)));
});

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

settle();
document.fonts.ready.then(() => {
  settle();
  const main = $<HTMLElement>('main');
  let size = [main.offsetWidth, main.offsetHeight].join();
  new ResizeObserver(() => {
    const next = [main.offsetWidth, main.offsetHeight].join();
    if (next === size) return;
    size = next;
    settle();
  }).observe(main);
  addEventListener(
    'scroll',
    () => {
      if (!live) wake();
      mark();
    },
    { passive: true },
  );
  calm.addEventListener('change', settle);
});
visit();
