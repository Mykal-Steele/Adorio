import { hand } from '../shared/hand';
import { board, bridge, classic, playTo, whoIsWhere, type Cell } from './ant';
import { Guests } from './guests';
import { built, grid, runAt, stopsOf } from './layout';
import { shapes } from './shapes';
import { createWall, type Band, type Wall } from './wall';

const root = document.documentElement;
const one = <T extends Element>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const page = one<HTMLElement>('main');
const canvas = one<HTMLCanvasElement>('canvas');
const count = one<HTMLElement>('.count');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

interface Play {
  mess: Cell[];
  path: Cell[];
  ants: number;
}
// Something the ants build: a picture, a name, a bridge
interface Piece {
  col: number;
  row: number;
  // Rows it can touch
  from: number;
  to: number;
  make: () => Play;
  // The step it should be at for this scroll position
  aim: (y: number, play: Play) => number;
  play?: Play;
  n: number;
  stays?: boolean;
  steps?: true;
  el?: HTMLElement;
  photo?: Photo;
}
interface Photo {
  img: HTMLImageElement;
  cols: number;
  rows: number;
  texture?: WebGLTexture;
  asked?: boolean;
}

function start(wall: Wall) {
  const born = performance.now();
  const NAME = 2.3;
  let g = grid(root.clientWidth);
  let view = innerHeight;
  let long = 0;
  let down = 0;
  let pieces: Piece[] = [];
  let photos: Piece[] = [];
  let marks: { a: HTMLAnchorElement; top: number }[] = [];
  let stops: number[] = [];
  const parts = all<HTMLElement>('#top, #rule, .project');
  const read = one<HTMLElement>('.read');
  const rests: HTMLElement[] = [];
  let place = 0;
  let high = 0;
  let last = -9;
  let before = 0;
  let round = 0;
  let asked = 0;
  let fresh = true;
  const pointer = { x: 0, y: 0, on: 0, now: 0 };

  const clock = () => (performance.now() - born) / 1000;
  const spot = (x: number, y: number) =>
    x < 0 || y < 0 || x >= g.cols || y >= down ? -1 : (y * g.cols + x) * 4;

  function turn(x: number, y: number, time: number, quiet: boolean) {
    const i = spot(x, y);
    if (i < 0) return;
    const d = wall.data;
    d[i] = 1 - d[i];
    if (quiet) d[i + 1] = -9;
    else {
      // A tile that's still turning goes back the way it came
      const done = Math.min(1, Math.max(0, (time - d[i + 1]) / 0.32));
      d[i + 1] = time - (1 - done) * 0.32;
      d[i + 2] = time;
      last = time;
    }
    wall.touch(y);
  }

  // The ants that visitors put down walk on the same tiles as everything else
  const crowd = () =>
    new Guests({
      get: (x, y) => wall.data[spot(x, y)] ?? 0,
      flip: (x, y) => turn(x, y, before, false),
      inside: (x, y) => spot(x, y) >= 0,
      round: g.cols,
    });
  let guests = crowd();
  const tally = one<HTMLElement>('.guests');
  function tell() {
    const n = guests.ants.length;
    tally.hidden = !n;
    if (!n) return;
    const roads = guests.ants.filter((a) => a.bridge).length;
    const some = (k: number, what: string) =>
      `${k.toLocaleString('en')} ${what}${k === 1 ? '' : 's'}`;
    one('span', tally).textContent =
      `${some(n, 'ant')}, ${some(guests.steps, 'step')}${roads ? `, ${some(roads, 'bridge')}` : ''}`;
  }

  function move(piece: Piece, to: number, time: number, quiet: boolean) {
    const from = Math.floor(piece.n);
    piece.n = to;
    playTo(piece.play!.path, from, Math.floor(to), (x, y) =>
      turn(x + piece.col, y + piece.row, time, quiet),
    );
  }

  function prepare(piece: Piece, y: number) {
    if (piece.play) return;
    piece.play = piece.make();
    for (const [a, b] of piece.play.mess) turn(a + piece.col, b + piece.row, 0, true);
    piece.n = 0;
    move(piece, goal(piece, y), 0, true);
  }
  const goal = (piece: Piece, y: number) =>
    calm.matches ? piece.play!.path.length : piece.aim(y, piece.play!);

  // The step where a path first gets to a row, so a bridge can keep up with the window
  function pace(path: Cell[]) {
    const reach: number[] = [];
    path.forEach(([, y], n) => {
      while (reach.length <= y) reach.push(n);
    });
    return (row: number) => {
      const r = Math.floor(row);
      if (r < 0) return 0;
      if (r >= reach.length - 1) return path.length;
      return reach[r] + (reach[r + 1] - reach[r]) * (row - r);
    };
  }
  // The bridge to the next picture begins at the lower edge of the window. A pull brings it on
  const walker = (y: number) => (y + view * 0.93) / g.t;

  async function load(piece: Piece) {
    const p = piece.photo!;
    if (p.asked) return;
    p.asked = true;
    const mine = round;
    try {
      p.img.loading = 'eager';
      await p.img.decode();
      const size = Math.min(
        p.img.naturalWidth,
        Math.ceil(p.cols * g.t * Math.min(2, devicePixelRatio)),
      );
      const bitmap = await createImageBitmap(p.img, { resizeWidth: size, resizeQuality: 'high' });
      if (mine !== round) return;
      p.texture = wall.photo(bitmap);
      bitmap.close();
      last = clock();
      ask();
    } catch {
      p.asked = false;
    }
  }

  function layout() {
    round++;
    fresh = true;
    g = grid(root.clientWidth);
    view = innerHeight;
    root.style.setProperty('--t', `${g.t}px`);
    root.style.setProperty('--left', `${g.left}`);
    const y = scrollY;
    const t = g.t;
    const boxes = all<HTMLElement>('.board, .tiles');
    for (const el of boxes) el.style.translate = '';
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top + y, bottom: r.bottom + y };
    };
    const at = new Map(boxes.map((el) => [el, rect(el)]));
    const texts = all('.words, .intro, .list').map(rect);
    const under = new Map(all('.project, #rule').map((el) => [el, rect(one('.words', el)).bottom]));
    marks = all<HTMLAnchorElement>('nav a[href^="#"]').map((a) => ({
      a,
      top: rect(document.getElementById(a.hash.slice(1))!).top,
    }));
    const spans = parts.map((el) => {
      const { top, bottom } = rect(el);
      return { top, high: bottom - top };
    });
    stops = stopsOf(spans, view, rect(read).top);
    // Where a phone's own snapping stops
    // They're moved, not made again: with some of them gone a phone jumps to the ones that are left
    for (const [i, top] of stops.entries()) {
      const el = (rests[i] ??= document.createElement('i'));
      el.className = i < stops.length - 1 ? 'at' : 'end';
      el.style.top = `${top}px`;
      el.style.height = '';
    }
    for (const el of rests.splice(stops.length)) el.remove();
    // The reading is one long stop, so a phone doesn't pull it back to its beginning
    rests.at(-1)!.style.height = `${page.offsetHeight - stops.at(-1)!}px`;
    if (!rests[0].isConnected) page.append(...rests);
    else rests.at(-1)!.before(...rests.filter((el) => !el.isConnected));
    // How much of what stands in a part is there
    const whole = (y: number, el: Element) => {
      const { top, high } = spans[parts.indexOf(el.closest('#top, #rule, .project')!)];
      return built(y, top, Math.max(top, top + high - view), view);
    };
    long = page.offsetHeight;
    down = Math.ceil(long / t);
    high = Math.min(long, Math.ceil(view * 1.5));
    wall.size(Math.max(root.clientWidth, g.cols * t), high, t, g.cols, down);

    for (const p of photos) if (p.photo!.texture) wall.forget(p.photo!.texture);
    pieces = [];
    guests = crowd();
    tell();
    const snap = (el: HTMLElement) => {
      const r = at.get(el)!;
      const row = Math.round(r.top / t);
      el.style.translate = `0 ${row * t - r.top}px`;
      return { col: Math.round(r.left / t), row };
    };
    const add = (p: Omit<Piece, 'n'>) => pieces.push({ ...p, n: 0 });

    // His name when the page opens, and the month at the end
    const letters = (el: HTMLElement, names: string[], seed: number, aim: Piece['aim']) => {
      const { col, row } = snap(el);
      let next = row;
      names.forEach((name, i) => {
        const shape = shapes[name];
        const [w, h] = [shape[0].length, shape.length];
        add({
          col,
          row: next,
          from: next - 9,
          to: next + h + 9,
          make: () => board(w, h, seed + i, shape),
          aim,
        });
        next += h + 3;
      });
    };
    letters(one('.name'), g.wide ? ['nameWide'] : ['oakar', 'oo'], 5, (y, play) => {
      const p = Math.min(1, Math.max(0, (clock() - 0.15) / NAME));
      return play.path.length * Math.min(whole(y, one('.name')), 1 - (1 - p) ** 2.2);
    });
    const when = one<HTMLElement>('.when.tiles');
    letters(when, g.wide ? ['whenWide'] : ['june', 'year'], 9, (y, play) => {
      const top = at.get(when)!.top;
      // The page ends soon after, so this has to be whole by then
      const end = Math.max(0.01, Math.min(top - view * 0.25, long - view - 20));
      return play.path.length * Math.min(1, Math.max(0, (y - (top - view)) / (end - top + view)));
    });

    // The long run on the empty wall, and the bridge it ends in
    const boards = all<HTMLElement>('.board');
    const [run, ...rest] = boards;
    const spots = boards.map(snap);
    const rows = boards.map((el) => Math.round((at.get(el)!.bottom - at.get(el)!.top) / t));
    {
      const { col, row } = spots[0];
      const x = col + (g.wide ? 32 : 25);
      const top = row + 29;
      const until = spots[1].row - top - 1;
      const long_ = classic(10100 + until * 60, 3);
      const end = long_.path.findIndex(([, b]) => b >= until);
      const path = long_.path.slice(0, end < 0 ? undefined : end);
      const reach = pace(path);
      add({
        col: x,
        row: top,
        from: row,
        to: spots[1].row,
        make: () => ({ mess: [], path, ants: 1 }),
        aim: (y) => {
          const p = whole(y, run);
          return p < 1 ? runAt(p, long_.road) : Math.max(long_.road, reach(walker(y) - top));
        },
        stays: true,
        steps: true,
      });
    }

    rest.forEach((el, i) => {
      const { col, row } = spots[i + 1];
      const [w, h] = [g.board, rows[i + 1]];
      const img = el.querySelector('img');
      const name = el.dataset.shape;
      const shape = name ? shapes[g.wide ? `${name}Wide` : name] : undefined;
      add({
        col,
        row,
        from: row - 9,
        to: row + h + 9,
        make: () => board(w, h, 20 + i, shape),
        aim: (y, play) => play.path.length * whole(y, el),
        el,
        photo: img ? { img, cols: w, rows: h } : undefined,
      });
      // A bridge to the next one
      const next = spots[i + 2];
      if (!next) return;
      const words = Math.ceil(under.get(el.parentElement!)! / t) + 1;
      const top = Math.max(row + h + 1, words);
      const far = next.row - top - 1;
      if (far < 8) return;
      const right = g.wide ? i % 2 === 0 : i % 2 === 1;
      const path = bridge(right ? -1 : 1, far);
      const reach = pace(path);
      add({
        col: g.left + (g.wide ? (right ? 60 : 40) : right ? 34 : 15),
        row: top,
        from: top - 2,
        to: next.row,
        make: () => ({ mess: [], path, ants: 1 }),
        aim: (y) => reach(walker(y) - top),
        stays: true,
      });
    });
    photos = pieces.filter((p) => p.photo).sort((a, b) => a.row - b.row);
    run.classList.add('whole');

    for (const r of texts) {
      const pad = t;
      for (let b = Math.floor((r.top - pad) / t); b * t < r.bottom + pad; b++)
        for (let a = Math.floor((r.left - pad) / t); a * t < r.right + pad; a++) {
          const i = spot(a, b);
          if (i >= 0) wall.data[i + 3] = 1;
        }
    }
    ask();
    idle(round);
  }

  // The rest gets worked out while nothing else is going on
  function idle(mine: number) {
    const later = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 60));
    later(() => {
      if (mine !== round) return;
      const next = pieces.find((p) => !p.play);
      if (!next) return;
      prepare(next, scrollY);
      idle(mine);
    });
  }

  const visible = (p: Piece, y: number, more = 0) =>
    p.to * g.t > y - more && p.from * g.t < y + view + more;

  function draw() {
    asked = 0;
    const time = clock();
    const dt = Math.min(0.05, Math.max(0.001, time - before));
    before = time;
    const y = Math.min(Math.max(0, scrollY), Math.max(0, long - view));
    let busy = false;
    const ants: number[] = [];

    for (const p of pieces) {
      const near = visible(p, y, view * 0.6);
      if (!near && !p.play) continue;
      prepare(p, y);
      const end = p.play!.path.length;
      const to = Math.min(end, goal(p, y));
      if (!visible(p, y, 60) || fresh || calm.matches) move(p, to, time, true);
      else if (p.n !== to) {
        const gap = to - p.n;
        const by = Math.max(
          Math.abs(gap) * (1 - Math.exp(-dt * 16)),
          (p.photo ? 120 : 24) * p.play!.ants * dt,
        );
        move(p, Math.abs(gap) <= by ? to : p.n + Math.sign(gap) * by, time, false);
        busy = true;
      }
      if (p === pieces[0] && time < NAME + 0.3 && !calm.matches) busy = true;
      if (p.photo && near) load(p);
      // The photo itself would hide what an ant does to it
      p.el?.classList.toggle('whole', p.n >= end && !guests.ants.length);
      if (p.steps) {
        const says = p.n >= 1 ? `${Math.floor(p.n).toLocaleString('en')} steps` : '';
        if (count.textContent !== says) count.textContent = says;
      }
      if (!near || p.n <= 0 || calm.matches) continue;
      const crowd = p.play!.ants;
      const size = p.stays ? 1 : Math.min(1, p.n / crowd / 8, (end - p.n) / crowd / 14);
      if (size <= 0) continue;
      const part = (p.n / crowd) % 1;
      for (const a of whoIsWhere(p.play!.path, crowd, Math.min(p.n, end - 1)))
        ants.push(
          a.x + p.col + 0.5 + a.to[0] * part,
          a.y + p.row + 0.5 + a.to[1] * part,
          Math.atan2(a.to[0], -a.to[1]),
          size,
          p.n / crowd / 2,
        );
    }
    if (guests.busy) {
      guests.step(dt);
      tell();
      busy = true;
    }
    for (const a of guests.ants)
      if (!a.gone) ants.push(a.x + 0.5, a.y + 0.5, (a.d * Math.PI) / 2, 1, a.n / 2);

    const lean = calm.matches ? 0 : pointer.on;
    pointer.now += (lean - pointer.now) * (1 - Math.exp(-dt * 7));
    if (Math.abs(lean - pointer.now) > 0.01) busy = true;
    else pointer.now = lean;

    // The canvas is part of the page and only moves when the window gets close to its end
    const room = 30;
    const most = Math.max(0, long - high);
    if (
      (y < place + room && place > 0) ||
      (y + view > place + high - room && place < most) ||
      fresh
    ) {
      place = Math.min(most, Math.max(0, Math.round(y - (high - view) / 2)));
      canvas.style.transform = `translateY(${place}px)`;
    }

    const bands: Band[] = [];
    let row = 0;
    for (const { photo, row: from } of photos) {
      const { texture, cols, rows, img } = photo!;
      bands.push({ from: row, to: from });
      row = from + rows;
      const shape = (cols / rows / img.width) * img.height;
      const left = photos.find((p) => p.photo === photo)!.col;
      bands.push({
        from,
        to: row,
        photo: texture,
        frame: [left * g.t, from * g.t, cols * g.t, rows * g.t],
        crop: shape > 1 ? [1, 1 / shape] : [shape, 1],
      });
    }
    bands.push({ from: row, to: down });
    wall.draw({ top: place, time, pointer: [pointer.x, pointer.y + y, pointer.now], bands, ants });

    fresh = false;
    if (busy || time < last + wall.after) ask();
  }
  function ask() {
    asked ||= requestAnimationFrame(draw);
  }

  function menu() {
    const y = scrollY + view * 0.4;
    let now = marks[0];
    for (const m of marks) if (m.top <= y) now = m;
    if (scrollY + view >= long - 4) now = marks.at(-1)!;
    for (const m of marks) m.a.toggleAttribute('aria-current', m === now);
  }

  addEventListener('scroll', () => (menu(), ask()), { passive: true });
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      [pointer.x, pointer.y, pointer.on] = [e.clientX, e.clientY, 1];
      ask();
    },
    { passive: true },
  );
  root.addEventListener('pointerleave', () => ((pointer.on = 0), ask()));
  calm.addEventListener('change', layout);

  function put(x: number, y: number) {
    if (calm.matches || guests.ants.filter((a) => !a.gone).length > 39) return;
    // Its bridge goes to the side where there's more of the window to see
    const right = x < root.clientWidth / 2 ? 1 : -1;
    const under = y - scrollY < view * 0.6 ? 1 : -1;
    guests.put(Math.floor(x / g.t), Math.floor(y / g.t), right, under);
    tell();
    ask();
  }
  one('button', tally).addEventListener('click', () => (guests.home(), ask()));
  const button = one<HTMLButtonElement>('.play button');
  button.hidden = one<HTMLElement>('.more').hidden = calm.matches;
  button.addEventListener('click', () => {
    const r = button.getBoundingClientRect();
    put(r.right + g.t * 6, r.bottom + scrollY + g.t * 9);
  });
  // Pressing the bare wall does the same, right there
  page.addEventListener('click', (e) => {
    const el = e.target as Element;
    if (el.matches('main, section, #projects, .words, .intro, .tiles, .board, .board img'))
      put(e.clientX, e.clientY + scrollY);
  });

  canvas.addEventListener('webglcontextlost', () => {
    round++;
    cancelAnimationFrame(asked);
    plain();
  });

  let [w, h] = [0, 0];
  const watch = new ResizeObserver(() => {
    const [w2, h2] = [root.clientWidth, page.offsetHeight];
    // Phones change the window a little whenever the address bar hides. The canvas has room for that.
    if (w2 === w && h2 === h && Math.abs(innerHeight - view) < 140) {
      view = innerHeight;
      return ask();
    }
    [w, h] = [w2, h2];
    layout();
    h = page.offsetHeight;
    menu();
  });
  watch.observe(page);
  watch.observe(root);
  hand(() => stops, 900);
}

// Without the wall it's a normal page with text and pictures
const plain = () => {
  root.classList.remove('live');
  delete root.dataset.hand;
};
try {
  const wall = createWall(canvas);
  if (wall) start(wall);
  else plain();
} catch (e) {
  plain();
  throw e;
}
