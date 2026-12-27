import { hand, type Hand } from './hand';

// Pins one window and gives every card its own stop on the page. The page's HTML is
//   [.first]  .deck > .pin > cards  .read
// Below the deck it scrolls freely. Without a script, or when a card doesn't fit the window, the
// cards just follow each other.
interface Options {
  // One per stop, with a space between two. A link to #id goes to the first stop that has it.
  // Asked again when the window gets a new size, because a phone can need other stops
  ids: string[] | (() => string[]);
  // How much of the page brings the next card, in svh
  gap?: number;
  // How long a step takes with the wheel or the keys
  ms?: number;
  // What the keyboard can reach, and the stop that shows it. Without shows, card k is at stop k
  cards?: HTMLElement[];
  shows?(k: number): number;
  // False when the words don't fit on this window
  fits(): boolean;
  measure?(): void;
  // q is the stop the page is at, with everything in between. deep is how far below the deck
  move(q: number, deep: number): void;
}

export interface Deck {
  readonly live: boolean;
  readonly q: number;
  go(stop: number, ms?: number): void;
  // Hold the page at q while something is pulled by hand, and let it rest again
  pull(q: number): void;
  rest(stop: number): void;
  // The visitor takes over, wherever the page is
  free(): void;
}

export function pileUp({
  ids,
  gap = 55,
  ms,
  cards,
  shows = (k) => k,
  fits,
  measure,
  move,
}: Options): Deck {
  const one = <T extends Element>(s: string) => document.querySelector<T>(s);
  const root = document.documentElement;
  const deck = one<HTMLElement>('.deck')!;
  const read = one<HTMLElement>('.read')!;
  const first = one<HTMLElement>('main > .first');
  const wanted = () => (typeof ids === 'function' ? ids() : ids);
  const known = new Set(wanted().flatMap((s) => s.split(' ')));
  const named = [...document.querySelectorAll<HTMLElement>('.pin [id]')].filter((el) =>
    known.has(el.id),
  );
  const names = named.map((el) => el.id);
  root.style.setProperty('--gap', `${gap}svh`);
  let spots: HTMLElement[] = [];
  function mark() {
    const seen = new Set<string>();
    for (const at of spots) at.remove();
    spots = wanted().map((list, k) => {
      const at = document.createElement('i');
      at.className = 'at';
      at.style.top = `calc(var(--gap) * ${k})`;
      for (const id of list.split(' ')) {
        if (!id || seen.has(id)) continue;
        seen.add(id);
        at.append(Object.assign(document.createElement('i'), { id }));
      }
      return at;
    });
    deck.style.setProperty('--cards', String(spots.length));
    deck.append(...spots);
  }

  let live = false;
  let moves: Hand | undefined;
  let step = 1;
  let top = 0;
  let end = 0;
  let waiting = false;
  const resting = () => (matchMedia('(hover: none)').matches ? 'finger' : 'wheel');
  const q = () => {
    const at = Math.min(Math.max((scrollY - top) / step, 0), spots.length - 1);
    // Less than a pixel away is there, or a sliver of the next card shows
    return Math.abs(at - Math.round(at)) * step < 1 ? Math.round(at) : at;
  };
  const stops = () => {
    const over = first ? first.offsetHeight - innerHeight : 0;
    const before = first ? (over > 2 ? [0, over] : [0]) : [];
    return [...before, ...spots.map((_, k) => top + k * step), end];
  };
  const show = () => {
    waiting = false;
    if (live) move(q(), scrollY - (end - innerHeight));
  };
  const wake = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(show);
  };

  function pinned(on: boolean) {
    live = on;
    root.classList.toggle('live', on);
    named.forEach((el, i) => (el.id = on ? '' : names[i]));
    if (on) mark();
    else for (const at of spots) at.remove();
    if (on) moves ??= hand(stops, ms);
    else {
      moves?.stop();
      moves = undefined;
    }
  }
  function fit() {
    // The browser may follow a card to its new place and leave the first screen
    if (scrollY < 3 && !location.hash)
      requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' }));
    pinned(true);
    if (!fits()) return pinned(false);
    // Not offsetTop, its rounding adds up to several pixels by the last card
    const y = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
    top = y(deck);
    end = y(read);
    step = spots.length > 1 ? (y(spots[spots.length - 1]) - top) / (spots.length - 1) : 1;
    measure?.();
    show();
  }
  let calm: ReturnType<typeof setTimeout>;
  const glide = (stop: number, time = ms ?? 480) => {
    clearTimeout(calm);
    // The browser's own snapping would jump there at once
    root.dataset.hand = 'pull';
    moves?.to(top + stop * step, time);
    calm = setTimeout(() => {
      if (live) root.dataset.hand = resting();
    }, time + 60);
  };

  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const goal = a && document.getElementById(a.hash.slice(1));
    if (!goal || !live || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    const y = goal.closest('.first') && first ? top : goal.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: 'instant' });
  });
  // Tab reaches the links on every card, so the page goes there too
  cards?.forEach((el, k) =>
    el.addEventListener('focusin', (e) => {
      if (live && (e.target as Element).matches(':focus-visible'))
        scrollTo({ top: top + shows(k) * step, behavior: 'instant' });
    }),
  );
  const goal = location.hash.slice(1);
  document.fonts.ready.then(() => {
    fit();
    if (goal) document.getElementById(goal)?.scrollIntoView({ behavior: 'instant' });
  });
  fit();
  addEventListener('scroll', wake, { passive: true });
  let wide = innerWidth;
  let high = innerHeight;
  addEventListener('resize', () => {
    // A phone's address bar sliding away isn't a new size
    if (innerWidth === wide && Math.abs(innerHeight - high) < 120) return wake();
    const [was, far] = [q(), scrollY > end - 2];
    wide = innerWidth;
    high = innerHeight;
    fit();
    // The same card stays in view
    if (live && !far && scrollY > 2)
      scrollTo({ top: top + Math.round(was) * step, behavior: 'instant' });
  });
  return {
    get live() {
      return live;
    },
    get q() {
      return q();
    },
    go: glide,
    pull(to) {
      clearTimeout(calm);
      root.dataset.hand = 'pull';
      scrollTo({ top: top + to * step, behavior: 'instant' });
    },
    rest: (stop) => glide(stop, 240),
    free() {
      clearTimeout(calm);
      if (live) root.dataset.hand = resting();
    },
  };
}
