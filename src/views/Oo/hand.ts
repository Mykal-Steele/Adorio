// Scrolling from page to page. A push moves the page a little and it gets heavier, until it gives
// way and turns, always at the page's own speed. A push that isn't enough settles back. However
// hard it was, one push turns one page.
// Fingers use the browser's own snapping, see `html[data-hand='finger']`, with help for slow swipes.

// What it takes to turn a page. The same finger sends several times as many px on one computer as
// on another, so speed counts a little less than distance does. Chromium on Linux sends the most,
// and there it's 5 to 7 mm on a trackpad
export const WEIGHT = { linux: 320, others: 225 };
const force = (size: number, ms: number) => (size / ms) ** 0.85 * ms;
const QUIET = 140; // ms without an event: the hand may have left
const STALL = 400; // ms a busy page can hold events back
const HOLD = 180; // ms a pull stays where it is before it settles back
const LIFTED = 40; // ms without an event: the fingers have left
const ROLL = 230; // ms in which a free roll loses most of its speed
const SLIP = 12; // px the other way that a finger can slip when it lifts

// Tells one push from the next. A trackpad goes on sending events for a second or more after the
// fingers have left, and a busy page gets several of them as one, so the size of an event says
// little. This looks at the speed: what rolls out only gets slower.
export class Push {
  at = 0; // how far the page is pulled, 1 or -1 is where it turns
  constructor(private weight = WEIGHT.others) {}
  private log: { from: number; to: number; size: number }[] = [];
  private last = -Infinity;
  private way = 0;
  private slip = 0;
  private spent = false; // this push has turned its page
  private peak = 0;
  private low = 0;
  private steady = Infinity;

  // 1 or -1 when this event turns the page, otherwise 0. moving: the page is still turning.
  // notch: it comes from a mouse with a wheel that clicks, and a click is a whole push
  read(now: number, delta: number, moving = false, notch = false) {
    if (!this.follow(now, delta, moving)) return 0;
    const { from, to, size } = this.log[this.log.length - 1];
    this.at += (this.way * force(size, to - from || 1)) / this.weight;
    if (notch && this.log.length === 1) this.at = this.way;
    if (Math.abs(this.at) < 1) return 0;
    const way = Math.sign(this.at);
    this.spend();
    return way;
  }

  // True when a hand is behind this event, and not the rest of a push that has done its work
  follow(now: number, delta: number, moving = false) {
    const way = Math.sign(delta);
    const size = Math.abs(delta);
    if (!way) return false;
    const gap = now - this.last;
    if (gap <= QUIET && this.way && way !== this.way) {
      this.slip += size;
      if (this.slip < SLIP) {
        // As if that time hadn't been, or the rest looks like a new push after a pause
        for (const e of this.log) [e.from, e.to] = [e.from + gap, e.to + gap];
        this.last = now;
        return false;
      }
      this.fresh();
    } else if (gap > QUIET && !this.late(gap, size, way)) this.fresh();
    this.slip = 0;
    this.way = way;
    this.log = this.log.filter((e) => e.to > now - STALL);
    this.log.push({ from: this.log.length ? this.last : now - 16, to: now, size });
    this.last = now;
    if (this.spent && this.again(now, moving)) this.fresh(this.log.at(-1));
    return !this.spent;
  }

  // The page has gone where this push wanted. What still comes from it doesn't count
  spend() {
    this.at = 0;
    this.spent = true;
    this.peak = this.low = this.speed(this.last, 80);
    this.steady = Infinity;
  }

  // px per ms the hand still had when it let go. 0 while events come, and when it had stopped first
  left(now: number) {
    if (this.spent || now - this.last < LIFTED) return 0;
    const speed = this.speed(this.last, 80);
    return speed < 0.5 ? 0 : this.way * speed;
  }

  // Lets the page settle back when nobody pulls
  ease(now: number, dt: number) {
    const left = Math.min((now - this.last - HOLD) / 150, 1);
    if (left > 0) this.at *= Math.exp(-dt * 10 * left);
    if (Math.abs(this.at) < 0.01) this.at = 0;
  }

  private fresh(first?: { from: number; to: number; size: number }) {
    this.log = first ? [first] : [];
    this.spent = false;
  }

  // px per ms over some time, with every event spread over the time it stands for
  private speed(to: number, ms: number) {
    let sum = 0;
    for (const e of this.log) {
      const part = Math.min(e.to, to) - Math.max(e.from, to - ms);
      if (part > 0) sum += (e.size * part) / (e.to - e.from || 1);
    }
    return sum / ms;
  }

  // The page stood still for a moment and gets what rolled out meanwhile
  private late(gap: number, size: number, way: number) {
    if (!this.spent || way !== this.way || gap > STALL) return false;
    const before = this.speed(this.last, 100);
    const rolling = this.log.filter((e) => e.to > this.last - 100).length > 3;
    return rolling && size / gap > before * 0.3 && size / gap < before * 1.1;
  }

  // After a push has turned its page: it got clearly faster again, or it keeps its speed long
  // after the page has landed, so the fingers are still there
  private again(now: number, moving: boolean) {
    const speed = this.speed(now, 80);
    if (speed > this.peak && this.low >= this.peak * 0.6) this.peak = this.low = speed;
    const kept = this.speed(now, 120);
    // Over a longer time than the rise, so one late event isn't a dip
    this.low = Math.min(this.low, Math.max(speed, kept));
    if (this.low < this.peak * 0.6 && speed > this.low * 1.6 + 0.15) return true;
    const holds =
      !moving &&
      kept >= this.speed(now - 120, 120) * 0.85 &&
      kept >= Math.min(0.25, this.peak * 0.5);
    this.steady = holds ? Math.min(this.steady, now) : Infinity;
    return now - this.steady >= 200;
  }
}

// How far the page shows a pull, from 0 to 1. It follows the hand and gets heavier
export const resist = (at: number) => Math.sign(at) * (1 - (1 - Math.min(Math.abs(at), 1)) ** 2);
// A page turning: it's already moving when it gives way, and it lands softly
export const turning = (t: number) => t * (1 + t * (1 - t));

// The stop a step goes to, or null when there's none that way
export function target(y: number, stops: number[], way: number) {
  if (way > 0) return y > stops[stops.length - 1] - 2 ? null : stops.find((s) => s > y + 2)!;
  return stops.findLast((s) => s < y - 2) ?? null;
}

const PULL = 30; // px a finger moves the page before it means the next stop
// Where a finger that moved the page from one place to another wants it to stop, or null when the
// browser knows best
export function carried(from: number, now: number, stops: number[]) {
  const way = Math.sign(now - from);
  const last = stops[stops.length - 1];
  if (Math.abs(now - from) < PULL) return null;
  if (from > last + 2) return now < last ? last : null;
  const next = target(from, stops, way);
  if (next === null) return null;
  const ahead = stops.filter((s) => (s - next) * way >= 0);
  return ahead.reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a));
}

const out = (t: number) => 1 - (1 - t) ** 3;

export interface Hand {
  to(y: number, ms?: number): void;
  stop(): void;
}

// stops() gives the places to stop, from the top down. Below the last one the page scrolls freely.
// ms is how long a page takes to turn
export function hand(stops: () => number[], ms = 480): Hand {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const push = new Push(/Linux/.test(navigator.userAgent) ? WEIGHT.linux : WEIGHT.others);
  let frame = 0;
  let last = 0;
  let trip: {
    from: number;
    to: number;
    began: number;
    ms: number;
    curve(t: number): number;
    then?(): void;
  } | null = null;
  let next = 0; // one more page, asked for while this one turns
  let base = 0; // where the page rests while it's pulled
  let shown = 0; // px it's pulled from there
  let put = 0;
  let glide: number | null = null; // where the page is going on its way up through the reading
  let at = 0; // and where it is, with the parts of a pixel
  let rolls = false; // with nobody's hand behind it
  let heard = 0; // the last event of the hand that moves it
  let clicks = false; // from a mouse with a wheel that clicks, which has no roll

  const place = (y: number) => {
    scrollTo({ top: y, behavior: 'instant' });
    put = scrollY;
  };
  const end = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    trip = glide = null;
    rolls = false;
    next = shown = push.at = 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };
  function draw(now: number) {
    frame = 0;
    const dt = Math.max(0, now - last) / 1000;
    last = now;
    if (trip) {
      const { from, to, began, curve, then } = trip;
      const t = Math.min(1, Math.max(0, now - began) / trip.ms);
      place(from + (to - from) * curve(t));
      if (t < 1) return wake();
      trip = null;
      base = to;
      shown = 0;
      then?.();
      const way = next;
      next = 0;
      if (way) step(way);
      if (push.at) wake();
      return;
    }
    // Somebody else moved the page, such as the scrollbar or a search
    if (Math.abs(scrollY - put) > 3) return end();
    push.ease(now, dt);
    if (glide !== null) {
      const pace = rolls || clicks || calm.matches ? 0 : push.left(now);
      if (pace) {
        const bottom = stops().at(-1)!;
        rolls = true;
        glide = at + pace * ROLL;
        if (glide <= bottom) {
          push.spend();
          travel(bottom, Math.min(500, Math.max(200, (3 * (bottom - at)) / pace)));
          return;
        }
      }
      at += (glide - at) * (calm.matches ? 1 : 1 - Math.exp(-dt * (rolls ? 1000 / ROLL : 40)));
      // While the hand may still be there, it can turn into a roll
      if (Math.abs(glide - at) > 0.5 || (!rolls && !clicks && now - heard < LIFTED * 2)) {
        place(at);
        return wake();
      }
      place((base = glide));
      glide = null;
      rolls = false;
    }
    const goal = calm.matches ? 0 : resist(push.at) * reach(Math.sign(push.at));
    shown += (goal - shown) * (1 - Math.exp(-dt * 25));
    if (!push.at && Math.abs(shown) < 0.5) shown = 0;
    place(base + shown);
    if (push.at || shown) wake();
  }
  // How far a pull can move the page before it gives way
  const reach = (way: number) => {
    const goal = target(base, stops(), way);
    return goal === null ? 0 : Math.min(Math.abs(goal - base) * 0.22, innerHeight * 0.14);
  };
  const travel = (y: number, time: number, curve = out, then?: () => void) => {
    push.at = next = 0;
    glide = null;
    rolls = false;
    trip = { from: scrollY, to: y, began: performance.now(), ms: time, curve, then };
    wake();
  };
  // Where the page is, or where it's going
  const here = () => trip?.to ?? glide ?? (frame ? base : scrollY);
  function step(way: number) {
    const goal = target(here(), stops(), way);
    if (goal === null) return false;
    if (trip && Math.sign(trip.to - trip.from) === way) next = way;
    else travel(goal, calm.matches ? 1 : ms, turning);
    return true;
  }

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
    const bottom = all[all.length - 1];
    if (rolls) {
      glide = at;
      rolls = false;
    }
    const y = here();
    const size =
      e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    const now = e.timeStamp;
    const notch = e.deltaMode === 1 || (e as { wheelDeltaY?: number }).wheelDeltaY! % 120 === 0;
    if (y > bottom + 2 || (y >= bottom - 2 && size > 0)) {
      // Free reading. What's left of the push that came here doesn't run on into it
      if (!push.follow(now, size, !!trip) || trip) return e.preventDefault();
      push.at = 0;
      if (size > 0) {
        if (glide !== null) end();
        return;
      }
      // On the way up the page moves itself. A browser that has begun to scroll can't be held
      // back, and a hard push would fly past the last stop
      if (!e.cancelable) return;
      e.preventDefault();
      if (glide === null) at = put = scrollY;
      heard = now;
      clicks = notch;
      glide = Math.max(bottom, y + size);
      shown = 0;
      if (glide === bottom) push.spend();
      return wake();
    }
    // The browser was already scrolling and went past the last stop
    if (!e.cancelable && size < 0 && !frame) {
      push.follow(now, size);
      push.spend();
      return travel(bottom, 260);
    }
    if (y <= all[0] + 2 && size < 0 && !trip) return void push.follow(now, size);
    e.preventDefault();
    if (!frame) {
      base = put = scrollY;
      shown = 0;
    }
    const way = push.read(now, size, !!trip, notch);
    if (way) step(way);
    else if (push.at) wake();
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const el = e.target as HTMLElement;
    if (el.closest('input,textarea,select,[contenteditable]')) return;
    if (e.key === ' ' && el.closest('button,a')) return;
    const way = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[
      e.key
    ];
    if (!way || here() > stops().at(-1)! + 2) return;
    root.dataset.hand = 'wheel';
    if ((e.repeat && trip) || step(way)) e.preventDefault();
  };
  let down = 0;
  let watch = 0;
  const finger = () => {
    end();
    cancelAnimationFrame(watch);
    root.dataset.hand = 'finger';
    down = scrollY;
  };
  // Browsers snap a slow swipe back to where it began. When that happens, the page still goes on
  const lift = (e: TouchEvent) => {
    if (e.touches.length || root.dataset.hand !== 'finger') return;
    const goal = carried(down, scrollY, stops());
    if (goal === null) return;
    const way = Math.sign(goal - down);
    let was = scrollY;
    let back = 0;
    let still = 0;
    let left = 90;
    const look = () => {
      const gone = (scrollY - was) * way;
      was = scrollY;
      if (Math.abs(goal - was) < 2 || !left--) return;
      if (gone < -0.5) back++;
      still = Math.abs(gone) < 0.3 ? still + 1 : 0;
      if (back < 2 && still < 5) return void (watch = requestAnimationFrame(look));
      root.dataset.hand = 'pull';
      travel(goal, 380, out, () => (root.dataset.hand = 'finger'));
    };
    watch = requestAnimationFrame(look);
  };
  // Let go of the scrollbar between two stops: on to the nearest
  const settle = () => {
    if (frame || root.dataset.hand !== 'wheel') return;
    const all = stops();
    if (scrollY > all[all.length - 1]) return;
    const near = all.reduce((a, b) => (Math.abs(b - scrollY) < Math.abs(a - scrollY) ? b : a));
    if (Math.abs(near - scrollY) > 2) travel(near, 260);
  };

  // A window that gets another size keeps the stop it was on
  let high = innerHeight;
  let on = -1;
  const mark = () => {
    if (innerHeight === high) on = stops().findIndex((stop) => Math.abs(stop - scrollY) < 3);
  };
  const resize = () => {
    if (innerHeight === high) return;
    // The page measures itself first
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        high = innerHeight;
        const y = stops()[on];
        if (y !== undefined && Math.abs(y - scrollY) > 1) {
          end();
          scrollTo({ top: y, behavior: 'instant' });
        }
      }),
    );
  };
  mark();

  const resting = () => (matchMedia('(hover: none)').matches ? 'finger' : 'wheel');
  root.dataset.hand = resting();
  addEventListener('wheel', wheel, { passive: false });
  addEventListener('keydown', key);
  addEventListener('touchstart', finger, { passive: true });
  addEventListener('touchend', lift, { passive: true });
  addEventListener('scrollend', settle);
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', resize);
  return {
    to(y, time = ms) {
      // The browser's own snapping would jump there at once
      root.dataset.hand = 'pull';
      travel(y, time, out, () => (root.dataset.hand = resting()));
    },
    stop() {
      end();
      delete root.dataset.hand;
      removeEventListener('wheel', wheel);
      removeEventListener('keydown', key);
      removeEventListener('touchstart', finger);
      removeEventListener('touchend', lift);
      removeEventListener('scrollend', settle);
      removeEventListener('scroll', mark);
      removeEventListener('resize', resize);
    },
  };
}
