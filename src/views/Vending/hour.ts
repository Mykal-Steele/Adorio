export type RGB = [number, number, number];

export interface Sky {
  // 0 at night, 1 in full daylight
  day: number;
  // How strongly the street lamp burns
  lamp: number;
  // Light from the sky and light bouncing off the ground
  above: RGB;
  below: RGB;
  strength: number;
  // Colour of the air behind everything
  air: RGB;
}

// It rains, so noon is a grey noon. Bangkok's sun goes up around 6:30 and down around 18:00.
const night: Sky = {
  day: 0,
  lamp: 1,
  above: [0.2, 0.27, 0.36],
  below: [0.05, 0.05, 0.06],
  strength: 0.16,
  air: [0.027, 0.031, 0.039],
};
const dawn: Sky = {
  day: 0.4,
  lamp: 0.75,
  above: [0.42, 0.56, 0.68],
  below: [0.32, 0.24, 0.19],
  strength: 0.85,
  air: [0.2, 0.27, 0.33],
};
const noon: Sky = {
  day: 1,
  lamp: 0,
  above: [0.78, 0.86, 0.89],
  below: [0.3, 0.31, 0.3],
  strength: 1.9,
  air: [0.56, 0.63, 0.65],
};
const dusk: Sky = {
  day: 0.4,
  lamp: 0.85,
  above: [0.36, 0.47, 0.62],
  below: [0.42, 0.25, 0.14],
  strength: 0.8,
  air: [0.17, 0.21, 0.28],
};

const stages: [number, Sky][] = [
  [0, night],
  [5.2, night],
  [6.5, dawn],
  [8.2, noon],
  [16.6, noon],
  [18.1, dusk],
  [19.3, night],
  [24, night],
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: RGB, b: RGB, t: number): RGB => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

export function skyAt(hour: number): Sky {
  const at = ((hour % 24) + 24) % 24;
  const next = Math.max(
    1,
    stages.findIndex(([from]) => from > at),
  );
  const [from, a] = stages[next - 1];
  const [to, b] = stages[next];
  const t = (at - from) / (to - from);
  return {
    day: mix(a.day, b.day, t),
    lamp: mix(a.lamp, b.lamp, t),
    above: blend(a.above, b.above, t),
    below: blend(a.below, b.below, t),
    strength: mix(a.strength, b.strength, t),
    air: blend(a.air, b.air, t),
  };
}

// Thailand has no summer time, so it's always seven hours ahead
export function bangkokClock(now: Date) {
  const minutes = (now.getUTCHours() * 60 + now.getUTCMinutes() + 7 * 60) % (24 * 60);
  return { hour: Math.floor(minutes / 60), minute: minutes % 60 };
}
