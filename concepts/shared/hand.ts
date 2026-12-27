// Scrolling from stop to stop. One gesture is one step, however hard it was.
// Fingers use the browser's own snapping, see `html[data-hand='finger']`. A wheel or a trackpad is
// read here, because browsers snap those back to where they started.

const QUIET = 140; // ms without an event: the hand has left the wheel
const PACE = 560; // ms between steps while it keeps turning
const PUSH = 36; // px before a push means anything

export class Reader {
  private last = -Infinity;
  private stepped = -Infinity;
  private sum = 0;
  private size = 0;
  private low = Infinity;
  private way = 0;
  private spent = false;

  // 1 or -1 when this event completes a step, otherwise 0
  read(now: number, delta: number) {
    const way = Math.sign(delta);
    const size = Math.abs(delta);
    if (!way) return 0;
    if (now - this.last > QUIET || way !== this.way) this.fresh(way);
    // What rolls on after a flick only gets weaker. When it gets stronger, that's a new one
    else if (this.spent && size > this.low * 1.6 + 6) this.fresh(way);
    // The same strong push again and again is a hand that keeps turning
    else if (this.spent && now - this.stepped > PACE && size >= 60 && size >= this.size * 0.9)
      this.fresh(way);
    this.last = now;
    this.size = Math.max(this.size, size);
    this.low = Math.min(this.low, size);
    if (this.spent) return 0;
    this.sum += size;
    if (this.sum < PUSH) return 0;
    this.spent = true;
    this.stepped = now;
    return way;
  }

  private fresh(way: number) {
    this.way = way;
    this.sum = 0;
    this.size = 0;
    this.low = Infinity;
    this.spent = false;
  }
}

// The stop a step goes to, or null when there's none that way
export function target(y: number, stops: number[], way: number) {
  if (way > 0) return y > stops[stops.length - 1] - 2 ? null : stops.find((s) => s > y + 2)!;
  return stops.findLast((s) => s < y - 2) ?? null;
}

const out = (t: number) => 1 - (1 - t) ** 3;

export interface Hand {
  to(y: number, ms?: number): void;
  stop(): void;
}

// stops() gives the places to stop, from the top down. Below the last one the page scrolls freely.
export function hand(stops: () => number[], ms = 480): Hand {
  const root = document.documentElement;
  const reader = new Reader();
  let frame = 0;
  let aim: number | null = null;

  const end = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    aim = null;
  };
  const to = (y: number, time = ms) => {
    cancelAnimationFrame(frame);
    aim = y;
    const from = scrollY;
    const began = performance.now();
    const go = (now: number) => {
      const t = Math.min(1, Math.max(0, now - began) / time);
      scrollTo({ top: from + (y - from) * out(t), behavior: 'instant' });
      if (t < 1) frame = requestAnimationFrame(go);
      else end();
    };
    frame = requestAnimationFrame(go);
  };
  const step = (way: number) => {
    const next = target(aim ?? scrollY, stops(), way);
    if (next !== null) to(next);
    return next !== null;
  };

  const holds = (el: EventTarget | null) => {
    for (let e = el as HTMLElement | null; e && e !== document.body; e = e.parentElement)
      if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY))
        return true;
    return false;
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || holds(e.target)) return;
    root.dataset.hand = 'wheel';
    const all = stops();
    const last = all[all.length - 1];
    const y = aim ?? scrollY;
    const size =
      e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (y > last + 2) {
      // Free reading. Coming back up it stops at the last stop, it doesn't run past it
      reader.read(e.timeStamp, size);
      if (size < 0 && y + size <= last) {
        e.preventDefault();
        if (aim === null) to(last, 260);
      }
      return;
    }
    const way = reader.read(e.timeStamp, size);
    if (y >= last - 2 && size > 0 && aim === null) return;
    e.preventDefault();
    if (way) step(way);
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const el = e.target as HTMLElement;
    if (el.closest('input,textarea,select,[contenteditable]')) return;
    if (e.key === ' ' && el.closest('button,a')) return;
    const way = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[
      e.key
    ];
    if (!way || (aim ?? scrollY) > stops().at(-1)! + 2) return;
    root.dataset.hand = 'wheel';
    if (step(way)) e.preventDefault();
  };
  const finger = () => {
    end();
    root.dataset.hand = 'finger';
  };
  // Let go of the scrollbar between two stops: on to the nearest
  const settle = () => {
    if (frame || root.dataset.hand !== 'wheel') return;
    const all = stops();
    if (scrollY > all[all.length - 1]) return;
    const near = all.reduce((a, b) => (Math.abs(b - scrollY) < Math.abs(a - scrollY) ? b : a));
    if (Math.abs(near - scrollY) > 2) to(near, 260);
  };

  root.dataset.hand = matchMedia('(hover: none)').matches ? 'finger' : 'wheel';
  addEventListener('wheel', wheel, { passive: false });
  addEventListener('keydown', key);
  addEventListener('touchstart', finger, { passive: true });
  addEventListener('scrollend', settle);
  return {
    to,
    stop() {
      end();
      delete root.dataset.hand;
      removeEventListener('wheel', wheel);
      removeEventListener('keydown', key);
      removeEventListener('touchstart', finger);
      removeEventListener('scrollend', settle);
    },
  };
}
