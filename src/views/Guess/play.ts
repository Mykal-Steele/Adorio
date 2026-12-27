import { Board } from './board';
import { type } from './fonts';
import { Knight, type Place } from './knight';
import { Mind, type Target } from './mind';
import { scrolledTo } from './steps';
import { ground, outline, seat, type Letter } from './perch';

interface Parts {
  root: HTMLElement;
  knight: HTMLElement;
  body: SVGGElement;
  pupil: SVGCircleElement;
  canvas: HTMLCanvasElement;
  card: HTMLElement;
}

interface Seat {
  el: HTMLElement;
  // From the left and the top of the element
  dx: number;
  dy: number;
  on: HTMLElement[];
}

interface Springy {
  y: number;
  v: number;
}

const WIDTH = 34;
// On something small he's small too, and stands beside it
const BESIDE = 0.46;

export class Play {
  // Which picture the board shows now
  onShow: (name: string) => void = () => {};

  private mind = new Mind();
  private knight = new Knight();
  private board: Board;
  private targets = new Map<string, HTMLElement>();
  private goal: string | null = null;
  private seat: Seat | null = null;
  private jumped = 0;
  private over: { id: string; t: number; right: boolean; counted: boolean } | null = null;
  private last = '';
  private pointer: Place | null = null;
  private press: { x: number; y: number; id: number } | null = null;
  private springs = new Map<HTMLElement, Springy>();
  private touching = false;
  private dirty = true;
  private frame = 0;
  private time = 0;
  private card = '';
  // The word or part of the page the board belongs to now
  private shown: HTMLElement | null = null;
  private name = '';
  // What the hand stopped on. It stays on the board until you scroll on.
  private picked: HTMLElement | null = null;
  // Where the page was when the last thing was picked, and when it last moved by itself
  private from = 0;
  private led = 1;
  private handed = 0;
  private mouse = false;
  private again = 0;
  private blink = 2500;
  private cross = 0;
  private still: boolean;
  private stop = new AbortController();

  constructor(private parts: Parts) {
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = matchMedia('(max-width: 899px)').matches;
    this.board = new Board(parts.canvas, 4, small ? 3 : 4, this.still);
    this.board.fit();
    const { signal } = this.stop;
    const quiet = { signal, passive: true };
    const scrolled = () => {
      this.dirty = true;
      if (Math.abs(scrollY - this.from) < 30) return;
      this.from = scrollY;
      this.led = performance.now();
      this.picked = null;
      this.over = null;
    };
    addEventListener('scroll', scrolled, quiet);
    addEventListener(
      'resize',
      () => {
        this.board.fit();
        this.seat = null;
        this.dirty = true;
      },
      quiet,
    );
    addEventListener('pointermove', (e) => this.moved(e), quiet);
    addEventListener('pointerdown', (e) => this.touched(e), quiet);
    addEventListener('pointerup', (e) => this.lifted(e), { signal });
    addEventListener('pointercancel', (e) => this.lifted(e), { signal });
    document.documentElement.addEventListener('pointerleave', () => this.gone(), quiet);
    parts.root.addEventListener('focusin', (e) => this.focused(e), quiet);
    parts.root.addEventListener('click', (e) => this.clicked(e), { signal, capture: true });
    parts.knight.addEventListener('pointerdown', (e) => this.grabbed(e), { signal });
    const { canvas } = parts;
    canvas.addEventListener(
      'pointermove',
      (e) => this.board.move(e.clientX, e.clientY, this.time),
      quiet,
    );
    canvas.addEventListener('pointerleave', () => this.board.leave(), quiet);
    // A finger may also be on its way down the page, so it counts when it's lifted
    canvas.addEventListener(
      'pointerdown',
      (e) => e.pointerType !== 'touch' && this.pressed(e),
      quiet,
    );
    canvas.addEventListener(
      'click',
      (e) => (e as PointerEvent).pointerType === 'touch' && this.pressed(e),
      quiet,
    );
    canvas.addEventListener(
      'keydown',
      (e) => {
        if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        this.board.nudge(this.time);
      },
      { signal },
    );
    addEventListener(
      'keydown',
      (e) => {
        if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey)
          this.board.key(e.key.toLowerCase(), this.time);
      },
      quiet,
    );
  }

  start() {
    const first = this.parts.root.querySelector<HTMLElement>('[data-guess]');
    if (first) this.knight.x = this.rect(first).left + 160;
    this.time = performance.now();
    const loop = (t: number) => {
      this.frame = requestAnimationFrame(loop);
      this.tick(t);
    };
    this.frame = requestAnimationFrame(loop);
  }

  end() {
    cancelAnimationFrame(this.frame);
    this.stop.abort();
  }

  // The button on the board does what a press on it would
  act() {
    this.board.nudge(this.time);
  }

  private pressed(e: MouseEvent) {
    this.board.press(e.clientX, e.clientY, this.time);
  }

  // The page shows something else now, and the mouse may already lie on something
  changed() {
    this.touching = false;
    this.dirty = true;
    this.goal = null;
    this.seat = null;
    this.over = null;
    this.picked = null;
    this.from = scrollY;
    this.mind.noHand();
    this.again = performance.now() + 420;
    this.lies();
  }

  // What the mouse has come to lie on without moving. That isn't a move, so it doesn't count.
  private lies() {
    if (!this.mouse || !this.pointer) return;
    this.dirty = true;
    this.collect();
    this.arrived(this.under(this.pointer.x, this.pointer.y), performance.now());
    if (this.over) this.over.counted = true;
  }

  load(names: string[]) {
    this.board.load(names);
  }

  // ------------------------------------------------------------------ the hand

  private under(x: number, y: number): string | null {
    for (const el of document.elementsFromPoint(x, y)) {
      if (this.parts.knight.contains(el)) continue;
      return el.closest<HTMLElement>('[data-guess]')?.dataset.guess ?? null;
    }
    return null;
  }

  private moved(e: PointerEvent) {
    // The page moving under a hand that lies still isn't a move
    if (this.pointer?.x === e.clientX && this.pointer.y === e.clientY && !this.press) return;
    const t = (this.handed = performance.now());
    this.pointer = { x: e.clientX, y: e.clientY };
    this.mouse = e.pointerType !== 'touch';
    this.again = 0;
    if (this.press) {
      const { x, y } = this.press;
      if (this.knight.mode !== 'held' && Math.hypot(e.clientX - x, e.clientY - y) > 6) {
        this.knight.grab(e.clientX + scrollX, e.clientY + scrollY, t);
        this.parts.knight.dataset.held = '';
      }
      this.knight.carry(e.clientX + scrollX, e.clientY + scrollY, t);
      return;
    }
    if (e.pointerType === 'touch') return;
    // With your hand on him he holds still, so you can pick him up
    this.touching = this.parts.knight.contains(e.target as Node);
    if (this.touching) return;
    this.mind.hand(e.clientX, e.clientY, t);
    // Words on the way to the board are only crossed, unless the hand stops there after all
    if (this.mind.bound('board')) {
      this.over = null;
      this.again = t + 130;
      return;
    }
    this.arrived(this.under(e.clientX, e.clientY), t);
  }

  private touched(e: PointerEvent) {
    if (e.pointerType !== 'touch' || this.press) return;
    this.mind.noHand();
    this.mouse = false;
    this.pointer = { x: e.clientX, y: e.clientY };
  }

  private gone() {
    this.pointer = null;
    this.touching = false;
    this.mind.noHand();
    this.over = null;
  }

  private arrived(id: string | null, t: number) {
    if ((this.over?.id ?? null) === id) return;
    this.over = null;
    if (id === null) return;
    if (!this.targets.has(id)) {
      // Half off the screen, so he didn't have it on his list
      const el = this.parts.root.querySelector<HTMLElement>(`[data-guess="${CSS.escape(id)}"]`);
      if (!el) return;
      this.targets.set(id, el);
    }
    this.mind.reached(id, t);
    this.over = { id, t, right: this.goal === id, counted: id === this.last };
  }

  // Counts once you've stayed on something or pressed it. Passing over it isn't a move.
  private count() {
    const { over } = this;
    if (!over || over.counted) return;
    over.counted = true;
    this.last = over.id;
    const right = this.mind.took(over.id);
    if (!right) {
      // Caught out: he goes over, and gets up with a cross face
      this.cross = performance.now() + 1700;
      if (!this.still) this.knight.trip();
    }
  }

  private clicked(e: MouseEvent) {
    const el = (e.target as Element).closest<HTMLElement>('[data-guess]');
    if (!el?.dataset.guess) return;
    const id = el.dataset.guess;
    if (this.over?.id !== id) {
      this.over = null;
      this.arrived(id, performance.now());
    }
    this.count();
  }

  private focused(e: FocusEvent) {
    const el = e.target as HTMLElement;
    if (!el.dataset.guess || !el.matches(':focus-visible')) return;
    this.mind.noHand();
    this.dirty = true;
    this.collect();
    // He goes along with the keyboard, but keeps no score there
    this.arrived(el.dataset.guess, performance.now());
    if (this.over) this.over.counted = true;
  }

  private grabbed(e: PointerEvent) {
    e.preventDefault();
    this.press = { x: e.clientX, y: e.clientY, id: e.pointerId };
    this.parts.knight.setPointerCapture(e.pointerId);
  }

  private lifted(e: PointerEvent) {
    if (!this.press || this.press.id !== e.pointerId) return;
    this.press = null;
    delete this.parts.knight.dataset.held;
    if (this.knight.mode === 'held') {
      // Put down on something, he stays there
      const id = this.under(e.clientX, e.clientY) ?? this.under(e.clientX, e.clientY + 40);
      if (!this.knight.release()) {
        if (id && this.targets.has(id)) this.goal = id;
        this.send();
      }
      return;
    }
    // He's never in the way: a press on him counts for what's behind him
    if (e.type !== 'pointerup') return;
    const id = this.under(e.clientX, e.clientY);
    const el = id && this.targets.get(id);
    if (el) el.click();
    else {
      this.cross = performance.now() + 1100;
      this.knight.trip();
    }
  }

  // ------------------------------------------------------------------ places

  private rect(el: Element) {
    const r = el.getBoundingClientRect();
    return { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height };
  }

  private frameBox() {
    return (this.parts.canvas.parentElement ?? this.parts.canvas).getBoundingClientRect();
  }

  // On a phone the board lies over the top of the page. This is where it ends.
  private roof(board = this.frameBox()) {
    return board.width > innerWidth * 0.7 ? board.bottom : 0;
  }

  private collect() {
    if (!this.dirty) return;
    this.dirty = false;
    this.targets.clear();
    const list: Target[] = [];
    // What's behind the board on a phone can't be pressed
    const board = this.frameBox();
    const roof = this.roof(board);
    for (const el of this.parts.root.querySelectorAll<HTMLElement>('[data-guess]')) {
      const r = el.getBoundingClientRect();
      // Right under the board there's no room for him to stand
      if (!r.width || r.top < roof + (roof ? 44 : 4) || r.bottom > innerHeight - 4) continue;
      const id = el.dataset.guess as string;
      this.targets.set(id, el);
      list.push({
        id,
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        shy: 'shy' in el.dataset,
        likely: 'likely' in el.dataset,
      });
    }
    // On the way to the board he comes along, and it keeps showing what it shows
    if (!roof) {
      this.targets.set('board', this.parts.canvas);
      list.push({
        id: 'board',
        x: board.left,
        y: board.top,
        w: board.width,
        // With the buttons under it
        h: innerHeight - board.top,
        shy: true,
      });
    }
    this.mind.look(list);
    if (this.over && !this.targets.has(this.over.id)) this.over = null;
  }

  private choose(el: HTMLElement): Seat {
    const box = this.rect(el);
    const letters = [...el.querySelectorAll<HTMLElement>('[data-letter]')];
    const hand = this.pointer ? this.pointer.x + scrollX : null;
    if (!letters.length) {
      this.knight.wants = BESIDE;
      // On the line the words stand on, right behind them
      const text = parseFloat(getComputedStyle(el).fontSize);
      const fits = box.left + box.width + 30 < scrollX + document.documentElement.clientWidth;
      return { el, dx: fits ? box.width + 14 : -14, dy: box.height / 2 + text * 0.34, on: [] };
    }
    const style = getComputedStyle(letters[0]);
    const size = parseFloat(style.fontSize);
    const big = Math.min(1, 0.38 + size / 120);
    this.knight.wants = big;
    const word: Letter[] = letters.map((letter) => {
      const r = letter.getBoundingClientRect();
      return {
        x: r.left + scrollX,
        w: r.width,
        tops: outline(letter.textContent ?? '', type.big, style.fontWeight).map((h) => h * size),
      };
    });
    const line = this.rect(el.querySelector('[data-line]') ?? el);
    const x = seat(word, this.knight.x, hand, 64 * big);
    const { top, on } = ground(word, x, WIDTH * 0.8 * big);
    return {
      el,
      dx: x - box.left,
      dy: line.top + line.height - top - box.top,
      on: on.map((i) => letters[i]),
    };
  }

  private place(at: Seat): Place {
    const box = this.rect(at.el);
    let dip = 0;
    for (const letter of at.on) dip += (this.springs.get(letter)?.y ?? 0) / at.on.length;
    return { x: box.left + at.dx, y: box.top + at.dy + dip };
  }

  private send() {
    const aimed = this.goal ? this.targets.get(this.goal) : null;
    const el = aimed?.isConnected ? aimed : this.parts.canvas;
    if (el === this.parts.canvas) this.knight.wants = 1;
    // On the board he stands on its top edge
    this.seat =
      el === this.parts.canvas ? { el, dx: el.clientWidth * 0.9, dy: -3, on: [] } : this.choose(el);
    if (this.still) this.knight.put(this.place(this.seat));
    else this.knight.jump(this.place(this.seat));
    this.jumped = this.time;
  }

  // ------------------------------------------------------------------ every frame

  private tick(t: number) {
    const passed = Math.min(400, t - this.time);
    this.time = t;
    if (this.again && t > this.again) {
      this.again = 0;
      this.lies();
    }
    this.collect();
    const { knight, over } = this;
    const { his, yours } = this.mind.score;
    knight.resigned = this.goal === 'mail' && his + yours > 3 && his < yours;
    const stays = over && (t - over.t > 600 || (t - over.t > 170 && !this.mind.moving(t, 0.1)));
    if (stays && !over.counted) this.count();

    // Crossing a word on the way somewhere else isn't going there
    this.shown = this.source(t) ?? this.shown;
    let goal = over && !this.mind.moving(t) ? over.id : this.mind.guess(t);
    // While you scroll he goes along with what you're reading
    if (!over && this.led > this.handed) {
      const id = this.shown?.dataset.guess;
      goal = id && this.targets.has(id) ? id : null;
    }
    // Small links next to the board only when the hand really goes there
    if (goal && !over && this.mind.shy(goal)) goal = null;
    // A hand that comes for him finds him where he was
    const wanted =
      this.mouse &&
      knight.mode === 'sits' &&
      !over?.counted &&
      this.mind.moving(t, 0.02) &&
      this.mind.lands(knight.x - scrollX, knight.y - scrollY - 38 * knight.size, 34 * knight.size);
    const free = knight.mode === 'sits' || knight.mode === 'jumps' || knight.mode === 'away';
    const lost = this.seat && !this.seat.el.isConnected;
    if (
      free &&
      !((this.touching || wanted) && this.seat) &&
      (goal !== this.goal || !this.seat || lost) &&
      t - this.jumped > 50
    ) {
      this.goal = goal;
      this.send();
    }
    if (knight.done) this.send();

    const to = this.seat ? this.place(this.seat) : { x: knight.x, y: knight.y };
    const walls = {
      left: scrollX,
      right: scrollX + document.documentElement.clientWidth,
      top: scrollY,
      bottom: scrollY + innerHeight,
    };
    knight.step(passed, to, walls);
    if (knight.landed && knight.mode === 'sits') {
      if (this.goal) this.mind.landed(this.goal, t);
      for (const letter of this.seat?.on ?? []) this.push(letter, 0.34 * knight.landed);
    }
    this.settle(passed);
    this.pose(t);
    this.show(t);
  }

  private push(letter: HTMLElement, speed: number) {
    const spring = this.springs.get(letter) ?? { y: 0, v: 0 };
    spring.v += speed;
    this.springs.set(letter, spring);
  }

  // Letters give way under him and come back up when he leaves
  private settle(passed: number) {
    const carrying = this.knight.mode === 'sits' ? (this.seat?.on ?? []) : [];
    for (const letter of carrying)
      if (!this.springs.has(letter)) this.springs.set(letter, { y: 0, v: 0 });
    for (const [letter, spring] of this.springs) {
      const rest = carrying.includes(letter) ? 3 : 0;
      for (let left = passed; left > 0; left -= 8) {
        const dt = Math.min(8, left);
        spring.v += ((rest - spring.y) * 0.0009 - spring.v * 0.013) * dt;
        spring.y += spring.v * dt;
      }
      if (!rest && Math.abs(spring.y) < 0.05 && Math.abs(spring.v) < 0.002) {
        letter.style.transform = '';
        this.springs.delete(letter);
      } else letter.style.transform = `translateY(${spring.y.toFixed(2)}px)`;
    }
  }

  private pose(t: number) {
    const { knight, parts } = this;
    const wide = 1 / Math.sqrt(knight.tall);
    parts.knight.style.transform = `translate(${knight.x.toFixed(1)}px, ${knight.y.toFixed(1)}px)`;
    parts.body.style.transform =
      `translateY(${(-26 * knight.size * Math.abs(Math.sin(knight.tilt))).toFixed(1)}px) ` +
      `rotate(${knight.tilt.toFixed(3)}rad) ` +
      `scale(${(knight.face * wide * knight.size).toFixed(3)}, ${(knight.tall * knight.size).toFixed(3)})`;
    const upright = Math.abs(knight.tilt) < 0.2;
    if (knight.mode === 'sits' && upright && this.pointer && t - this.jumped > 700)
      knight.face = this.pointer.x + scrollX >= knight.x ? 1 : -1;
    if (t > this.blink + 130) this.blink = t + 1800 + Math.random() * 3600;
    parts.knight.dataset.front = this.seat?.el === parts.canvas ? 'yes' : 'no';
    parts.knight.dataset.eye =
      t > this.blink || knight.resigned ? 'shut' : t < this.cross ? 'cross' : 'open';
    const look = this.pointer
      ? Math.atan2(
          this.pointer.y + scrollY - knight.y + 44,
          (this.pointer.x + scrollX - knight.x) * knight.face,
        )
      : 0.2;
    parts.pupil.style.transform = `translate(${(Math.cos(look) * 2.6).toFixed(2)}px, ${(Math.sin(look) * 2.6).toFixed(2)}px)`;
  }

  // How far something is from where people read
  private far(part: HTMLElement) {
    const roof = this.roof();
    const eyes = roof + (innerHeight - roof) * 0.42;
    const r = part.getBoundingClientRect();
    return Math.max(r.top - eyes, eyes - r.bottom, 0);
  }

  private closest(parts: HTMLElement[]): HTMLElement | null {
    if (!parts.length) return null;
    return parts.reduce((a, b) => (this.far(b) < this.far(a) ? b : a));
  }

  private seen(el: HTMLElement | null) {
    const r = el?.isConnected ? el.getBoundingClientRect() : null;
    return Boolean(r?.width && r.bottom > this.roof() && r.top < innerHeight);
  }

  private all(what: string) {
    return [...this.parts.root.querySelectorAll<HTMLElement>(what)].filter(
      (el) => el.offsetParent !== null,
    );
  }

  // The names of the projects stand still for a while, and scrolling goes through them
  private step(): HTMLElement | null {
    const stage = this.parts.root.querySelector<HTMLElement>('[data-steps]');
    const long = stage?.offsetParent ? stage.offsetHeight - innerHeight : 0;
    const y = scrollY - (stage?.offsetTop ?? 0);
    if (!stage || this.roof() || long < innerHeight * 0.5 || y > long + innerHeight * 0.3)
      return null;
    const words = [...stage.querySelectorAll<HTMLElement>('[data-word]')];
    return words[scrolledTo(y, long, words.length)];
  }

  // Which word or part of the page the board belongs to at this moment. It only changes when you
  // stop on something or scroll, never for something you pass on the way.
  private source(t: number): HTMLElement | null {
    const { over } = this;
    // Slowly on the way to the board or the buttons under it, words are only crossed
    const passing = this.shown !== null && this.mind.toward('board', t);
    const on =
      over && !passing && (over.counted || t - over.t > 140) ? this.targets.get(over.id) : null;
    if (on?.dataset.board) {
      if (on !== this.picked) this.from = scrollY;
      this.picked = on;
    }
    if (this.picked && this.seen(this.picked)) return this.picked;
    const story = this.all('article [data-part]');
    if (story.length) {
      const words = story.map((part) => (part.firstElementChild ?? part) as HTMLElement);
      return this.closest(words)?.closest<HTMLElement>('[data-part]') ?? null;
    }
    const now = this.step();
    if (now) return now;
    // On their way out the names are read already
    const after = this.roof() ? '' : '[data-steps] ~ * ';
    return this.closest(this.all(`${after}:is([data-part], [data-board])`));
  }

  private show(t: number) {
    const at = this.shown;
    const name = at?.dataset.part ?? at?.dataset.board;
    if (name) {
      const canvas = this.rect(this.parts.canvas);
      this.board.show(name, t, [
        Math.max(0, Math.min(1, (this.knight.x - canvas.left) / canvas.width)),
        Math.max(0, Math.min(1, (this.knight.y - canvas.top) / canvas.height)),
      ]);
      if (name !== this.name) this.onShow((this.name = name));
      const text = name === 'blank' ? (at?.dataset.text ?? '') : '';
      if (text !== this.card) {
        this.card = text;
        this.parts.card.dataset.on = text ? 'yes' : 'no';
        if (text) {
          this.parts.card.children[0].textContent = at?.textContent ?? '';
          this.parts.card.children[1].textContent = text;
        }
      }
    }
    this.board.draw(t);
  }
}
