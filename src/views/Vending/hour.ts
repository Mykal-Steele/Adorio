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
  above: [0.34, 0.46, 0.66],
  below: [0.12, 0.12, 0.15],
  strength: 0.85,
  air: [0.05, 0.065, 0.095],
};
const dawn: Sky = {
  day: 0.45,
  lamp: 0.35,
  above: [0.5, 0.68, 0.82],
  below: [0.24, 0.26, 0.28],
  strength: 1.1,
  air: [0.24, 0.35, 0.43],
};
const noon: Sky = {
  day: 1,
  lamp: 0,
  above: [0.92, 0.97, 1],
  below: [0.46, 0.45, 0.42],
  strength: 2.7,
  air: [0.72, 0.79, 0.82],
};
const dusk: Sky = {
  day: 0.4,
  lamp: 0.85,
  above: [0.72, 0.42, 0.4],
  below: [0.4, 0.22, 0.16],
  strength: 0.95,
  air: [0.42, 0.24, 0.22],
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
