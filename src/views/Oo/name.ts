// "Oakar" in the round font at 400 px, measured: the tall letters, the low ones and the width
const CAP = 279;
const LOW = 179;
const LONG = 1102;
const LEFT = -6;

export const SIZE = 400;

// His name with the two circles behind it, in the drawing's own units
export function layName(stack: boolean) {
  if (stack) {
    // The two get a line of their own, as wide as the letters above
    const gap = LONG * 0.05;
    const big = (LONG - gap) / 2 / (1 + LOW / CAP);
    const lil = (big * LOW) / CAP;
    const floor = CAP + LONG * 0.07 + big * 2;
    return {
      w: LONG,
      h: floor + 4,
      x: LEFT,
      y: CAP,
      eyes: [
        { x: big, y: floor - big, r: big },
        { x: big * 2 + gap + lil, y: floor - lil, r: lil },
      ],
    };
  }
  const [R, r] = [CAP / 2, LOW / 2];
  const start = LONG + SIZE * 0.2;
  const next = start + R * 2 + SIZE * 0.05;
  return {
    w: next + r * 2,
    h: CAP + 6,
    x: LEFT,
    y: CAP,
    eyes: [
      { x: start + R, y: CAP - R, r: R },
      { x: next + r, y: CAP - r, r },
    ],
  };
}
