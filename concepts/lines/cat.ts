import { drawing, type Pattern } from './letters';

// The cat at the end of the thread. Every pose is the same cat with a few stitches changed.
const threads = { o: 'orange', b: 'black', p: 'pink', y: 'yellow', r: 'red', w: 'pale' };

type Look = 'left' | 'ahead' | 'right' | 'shut' | 'glad';
export interface Pose {
  look: Look;
  tail: 0 | 1 | 2;
  paw?: boolean;
  heart?: boolean;
}

const body = `
...oo......oo...
...ooo....ooo...
...opoo..oopo...
...oooooooooo...
..oooooooooooo..
..oooooooooooo..
..oooooooooooo..
..ooooowwooooo..
..oooowppwoooo..
...oowwwwwwoo...
....oooooooo....
...oooooooooo...
..oooowwwwoooo..
..ooowwwwwwooo..
.oooowwwwwwoooo.
.oooowwwwwwoooo.
.ooooowwwwooooo.
.ooooooooooooo..
.ooowwoooowwoo..
..oowwoooowwo...`;

const tails = [
  '....oo\n.....o\n.....o\n....oo\n...oo.\n..oo..\noooo..\n.oo...',
  '......\n......\n...ooo\n..oo.o\n..oo..\n..oo..\noooo..\n.oo...',
  '......\n......\n......\n......\n....oo\n...ooo\nooooo.\n.ooo..',
];

const ball = `
....rrrr....
..rryrrrrr..
.rryrrryrrr.
.ryrrryrrrr.
rrrrryrrryrr
rrrryrrryrrr
rrryrrryrrrr
rrrrrryrrryr
.rrrryrrryr.
.rrryrrryrr.
..rrrrryrr..
....rrrr....`;

const heart = '.p.p.\nppppp\n.ppp.\n..p..';

const eyes: Record<Look, [number, number][]> = {
  left: [
    [4, 5],
    [4, 6],
    [10, 5],
    [10, 6],
  ],
  ahead: [
    [5, 5],
    [5, 6],
    [10, 5],
    [10, 6],
  ],
  right: [
    [5, 5],
    [5, 6],
    [11, 5],
    [11, 6],
  ],
  shut: [
    [4, 6],
    [5, 6],
    [10, 6],
    [11, 6],
  ],
  glad: [
    [4, 6],
    [5, 5],
    [6, 6],
    [9, 6],
    [10, 5],
    [11, 6],
  ],
};

const lay = (on: Map<string, [number, number, string]>, p: Pattern, x: number, y: number) => {
  for (const [a, b, t] of p.stitches) on.set(`${a + x},${b + y}`, [a + x, b + y, t]);
};

export const cat = { w: 38, h: 26 };

export function pose({ look, tail, paw, heart: love }: Pose): Pattern {
  const on = new Map<string, [number, number, string]>();
  const left = 1;
  const top = 6;
  lay(on, drawing(tails[tail], threads), left + 14, top + 11);
  lay(on, drawing(body, threads), left, top);
  for (const [x, y] of eyes[look]) on.set(`${x + left},${y + top}`, [x + left, y + top, 'black']);
  const push = paw ? 3 : 0;
  if (paw) lay(on, drawing('oooo..\n.ooooo\n..oowo', threads), left + 13, top + 11);
  lay(on, drawing(ball, threads), 23 + push, 14);
  if (love) lay(on, drawing(heart, threads), left + 14, 1);
  return { ...cat, stitches: [...on.values()] };
}
