import type { P } from '../draw/ink';
import { C, type Sheet } from '../draw/sheet';
import { move } from './table';

interface Look {
  body?: string;
  dark?: string;
  line?: string;
  turn?: number;
  // -1 looks to the left
  way?: 1 | -1;
}

// Pieces stand on x, y. At size 1 a knight is 360 high.
const stand =
  (x: number, y: number, size: number, turn = 0, way = 1) =>
  (p: P[]) =>
    move(
      p.map(([a, b]): P => [a * way, b]),
      x,
      y,
      size,
      turn,
    );

function foot(s: Sheet, at: (p: P[]) => P[], body: string, dark: string, line: string, w: number) {
  const low = at([
    [-98, -34],
    [98, -34],
    [104, -12],
    [96, 6],
    [40, 14],
    [-40, 14],
    [-96, 6],
    [-104, -12],
  ]);
  s.fill(low, body);
  s.fill(
    at([
      [20, -34],
      [98, -34],
      [104, -12],
      [96, 6],
      [40, 14],
      [10, 14],
    ]),
    dark,
  );
  s.edges(low, { w, c: line });
  const mid = at([
    [-74, -66],
    [74, -66],
    [84, -34],
    [-84, -34],
  ]);
  s.fill(mid, body).fill(
    at([
      [22, -66],
      [74, -66],
      [84, -34],
      [22, -34],
    ]),
    dark,
  );
  s.edges(mid, { w, c: line });
}

export function knight(s: Sheet, x: number, y: number, size: number, o: Look = {}) {
  const { body = C.white, dark = C.ink, line = C.ink, turn = 0, way = 1 } = o;
  const at = stand(x, y, size, turn, way);
  const w = 9 * Math.max(0.7, size);
  // Looks to the right: chest in front, mane at the back
  const head: P[] = [
    [-66, -66],
    [-84, -120],
    [-88, -176],
    [-76, -236],
    [-46, -288],
    [-12, -316],
    [2, -350],
    [22, -322],
    [34, -320],
    [50, -342],
    [56, -306],
    [78, -282],
    [104, -236],
    [132, -200],
    [136, -176],
    [120, -156],
    [98, -152],
    [84, -166],
    [58, -164],
    [32, -156],
    [38, -132],
    [58, -104],
    [66, -66],
  ];
  const shape = at(head);
  s.fill(shape, body);
  // Shadow: the mane side and under the jaw
  s.fill(
    at([
      [-66, -66],
      [-84, -120],
      [-88, -176],
      [-76, -236],
      [-46, -288],
      [-14, -318],
      [-26, -262],
      [-44, -204],
      [-42, -142],
      [-22, -66],
    ]),
    dark,
  );
  s.fill(
    at([
      [-22, -66],
      [-4, -112],
      [32, -156],
      [38, -132],
      [58, -104],
      [66, -66],
    ]),
    dark,
  );
  s.edges(shape, { w, c: line });
  // Mane, cut in with the pen
  for (const [a, b] of [
    [
      [-80, -214],
      [-46, -224],
    ],
    [
      [-86, -170],
      [-48, -178],
    ],
    [
      [-82, -126],
      [-46, -134],
    ],
    [
      [-60, -262],
      [-32, -264],
    ],
  ] as [P, P][])
    s.line(at([a, b]), { w: w * 0.7, c: body, to: 0.2 });
  // Eye, nostril, mouth, cheek
  s.fill(
    at([
      [38, -274],
      [64, -262],
      [46, -254],
    ]),
    line,
  );
  s.line(
    at([
      [112, -190],
      [120, -184],
    ]),
    { w: w * 0.8, c: line },
  );
  s.line(
    at([
      [86, -166],
      [104, -174],
      [116, -172],
    ]),
    { w: w * 0.55, c: line, smooth: true },
  );
  s.line(
    at([
      [20, -240],
      [2, -212],
      [10, -182],
      [34, -166],
    ]),
    { w: w * 0.6, c: line, smooth: true, to: 0.2 },
  );
  s.line(
    at([
      [20, -318],
      [26, -298],
    ]),
    { w: w * 0.6, c: line },
  );
  foot(s, at, body, dark, line, w);
}

// A piece turned on a lathe, from its half outline
function turned(s: Sheet, half: P[], x: number, y: number, size: number, o: Look) {
  const { body = C.white, dark = C.ink, line = C.ink, turn = 0 } = o;
  const at = stand(x, y, size, turn);
  const w = 9 * Math.max(0.7, size);
  const all = at([...half, ...half.map(([a, b]): P => [-a, b]).reverse()]);
  s.fill(all, body);
  s.fill(at([...half, ...[...half].reverse().map(([a, b]): P => [a * 0.25, b])]), dark);
  s.edges(all, { w, c: line });
  return { at, w, line, body, dark };
}

export function king(s: Sheet, x: number, y: number, size: number, o: Look = {}) {
  const { at, w, line, body } = turned(
    s,
    [
      [0, -330],
      [34, -326],
      [66, -300],
      [40, -236],
      [54, -226],
      [54, -212],
      [34, -204],
      [40, -130],
      [62, -66],
    ],
    x,
    y,
    size,
    o,
  );
  const cross = at([
    [-9, -326],
    [-9, -346],
    [-30, -346],
    [-30, -364],
    [-9, -364],
    [-9, -386],
    [9, -386],
    [9, -364],
    [30, -364],
    [30, -346],
    [9, -346],
    [9, -326],
  ]);
  s.fill(cross, body).edges(cross, { w: w * 0.8, c: line });
  s.line(
    at([
      [-54, -219],
      [54, -219],
    ]),
    { w: w * 0.5, c: line },
  );
  foot(s, at, body, o.dark ?? C.ink, line, w);
}

export function rook(s: Sheet, x: number, y: number, size: number, o: Look = {}) {
  const { at, w, line, body, dark } = turned(
    s,
    [
      [0, -236],
      [44, -236],
      [44, -222],
      [38, -130],
      [58, -66],
    ],
    x,
    y,
    size,
    o,
  );
  const top = at([
    [-66, -300],
    [-38, -300],
    [-38, -276],
    [-16, -276],
    [-16, -300],
    [16, -300],
    [16, -276],
    [38, -276],
    [38, -300],
    [66, -300],
    [62, -236],
    [-62, -236],
  ]);
  s.fill(top, body);
  s.fill(
    at([
      [16, -300],
      [16, -276],
      [38, -276],
      [38, -300],
      [66, -300],
      [62, -236],
      [16, -236],
    ]),
    dark,
  );
  s.edges(top, { w, c: line });
  foot(s, at, body, dark, line, w);
}
