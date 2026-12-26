// How far a packet is torn, from 0 (closed) to 1 (the strip comes off)
export const tearTo = (now: number, finger: number) => Math.max(now, Math.min(1, finger));

// How much the strip has come away at a point across the packet. It's still attached
// where the tear hasn't reached yet.
export const liftAt = (across: number, torn: number) =>
  across >= torn ? 0 : Math.min(1, (torn - across) / 0.45);

// The torn edge, between -1 and 1 for each point along it
export const jagged = (i: number) =>
  Math.sin(i * 2.17 + 0.6) * 0.45 + Math.sin(i * 5.3 + 1.9) * 0.35 + (i % 2 ? 0.2 : -0.2);
