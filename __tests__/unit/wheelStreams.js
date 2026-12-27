// Wheel events the way a hand and a browser make them, as [ms since the last event, delta].
// A finger wobbles while it moves. After it lifts, the browser rolls the page out by itself with
// Chromium's curve (fling_curve.cc), and a busy page gets several events at once.

// The same numbers every run
export function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FRAME = 1000 / 60;

// speeds: px per ms at the start, the middle and the end of the movement
export function finger(ms, [a, b, c], r, wobble = 0.35) {
  const out = [];
  let rest = 0;
  for (let t = FRAME; t <= ms; t += FRAME) {
    const u = t / ms;
    const v = u < 0.5 ? a + (b - a) * u * 2 : b + (c - b) * (u * 2 - 1);
    rest += v * FRAME * (1 + (r() * 2 - 1) * wobble);
    const d = Math.trunc(rest);
    rest -= d;
    out.push([FRAME, d]);
  }
  return out;
}

// What the browser adds after the lift. v in px per ms
export function roll(v) {
  const [A, B, G] = [-5707.62, 172, 3.7];
  const at = (t) => A * Math.exp(-G * t) - B * t - A;
  const speed = (t) => -A * G * Math.exp(-G * t) - B;
  const [way, fast] = [Math.sign(v), Math.abs(v) * 1000];
  if (fast < 50) return [];
  const end = -Math.log(B / (-A * G)) / G;
  const t0 = -Math.log((fast + B) / (-A * G)) / G;
  const out = [];
  let had = 0;
  for (let t = t0 + FRAME / 1000; t < end && speed(t) > 0; t += FRAME / 1000) {
    const d = Math.round(at(t) - at(t0)) - had;
    had += d;
    out.push([FRAME, way * d]);
  }
  return out;
}

// A busy page: some frames are late and their events arrive as one
export function busy(events, r, often = 0.12) {
  const out = [];
  let [wait, sum, hold] = [0, 0, 0];
  for (const [ms, d] of events) {
    wait += ms;
    sum += d;
    if (!hold && r() < often) hold = 1 + Math.floor(r() * 4);
    if (hold && --hold) continue;
    if (sum) {
      out.push([wait, sum]);
      wait = 0;
    }
    sum = 0;
  }
  if (sum) out.push([wait, sum]);
  return out;
}

export const pushes = {
  slight: (r) => finger(120 + r() * 120, [0.1, 0.5 + r() * 0.4, 0.1], r),
  gentle: (r) => {
    const v = 0.8 + r() * 0.8;
    return [...finger(200 + r() * 200, [0.1, v, v * 0.7], r), ...roll(v * 0.7)];
  },
  hard: (r) => {
    const v = 3 + r() * 6;
    return [...finger(70 + r() * 90, [0.5, v, v], r), ...roll(v)];
  },
  slow: (r) => finger(1200 + r() * 800, [0.05, 0.2 + r() * 0.15, 0.1], r, 0.6),
};
