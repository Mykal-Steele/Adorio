import type { P } from '../draw/ink';
import { C, lay, type Sheet } from '../draw/sheet';
import type { Look, V } from '../draw/space';
import { block, curve, firm, on, oval, ribbon, slab, smooth, type Tones } from './shapes';
import { move } from './table';

// A server: a tower with drawers and two lamps
export function server(
  s: Sheet,
  look: Look,
  spot: Parameters<typeof block>[2],
  size: V,
  o: Tones & { lit?: boolean; rows?: number; lamp?: string } = {},
) {
  const { lit = true, rows = 5, w = 8, line = C.ink } = o;
  const b = block(s, look, spot, size, o);
  const gap = 0.05;
  const each = (0.94 - gap * rows) / (rows + 0.6);
  for (let i = 0; i < rows; i++) {
    const y = 0.95 - (i + 1) * each - i * gap;
    const slot = on(b.front, 0.1, y, 0.8, each);
    s.fill(slot, lit ? C.white : C.night).edges(slot, { w: w * 0.6, c: line });
    s.line([b.front(0.18, y + each * 0.5), b.front(0.56, y + each * 0.5)], { w: w * 0.7, c: line });
    const r = Math.abs(b.front(0.06, 0)[0] - b.front(0, 0)[0]) * 0.75;
    const [x, z] = b.front(0.8, y + each * 0.5);
    s.round(oval(x, z, r, r, 10), lit ? (o.lamp ?? C.green) : line);
    s.loop(oval(x, z, r, r, 10), { w: w * 0.45, c: line });
  }
  return b;
}

// The site, as a lit sign on two legs
export function sign(
  s: Sheet,
  x: number,
  y: number,
  size: number,
  turn = 0,
  lit = true,
  legs = true,
) {
  const at = (p: P[]) => move(p, x, y, size, turn);
  if (legs)
    for (const k of [-120, 120])
      s.line(
        at([
          [k, -40],
          [k * 0.9, 4],
        ]),
        { w: 16 * size, from: 1, to: 1 },
      );
  const board = at(slab(-240, -190, 480, 156, 26));
  s.fill(
    at([
      [-226, -30],
      [226, -30],
      [252, -168],
      [262, -160],
      [250, -20],
      [-214, -16],
    ]),
    C.ink,
  );
  smooth(s, board, lit ? C.pink : C.night, { w: 10 * size });
  if (lit)
    for (let i = 0; i < 9; i++)
      for (const v of [-176, -48]) s.round(at(oval(-200 + i * 50, v, 6, 6, 8)), C.white);
  const [a, b, c] = at([
    [0, -84],
    [1, -84],
    [0, -83],
  ]);
  s.words('Adorio', [0, 0], 100, {
    font: 'a',
    anchor: 'middle',
    matrix: lay(a, b, c),
    c: lit ? C.ink : C.dusk,
  });
}

export interface BotLook {
  lean?: number;
  mood?: 'loose' | 'stiff';
  body?: string;
  dark?: string;
  line?: string;
}

// The class bot: a small printing clock. How it stands says how it's doing.
export function bot(s: Sheet, x: number, y: number, size: number, o: BotLook = {}) {
  const { lean = 0, mood = 'loose', body = C.pink, dark = C.ink, line = C.ink } = o;
  const at = (p: P[]) => move(p, x, y, size, lean);
  const w = 9 * Math.max(0.6, size);
  const foot = (k: number) => at(slab(k - 34, -40, 68, 40, 12));
  for (const k of [-62, 62]) smooth(s, foot(k), dark, { w, c: line });
  // Antenna
  const wire: P[] =
    mood === 'stiff'
      ? [
          [44, -318],
          [44, -380],
          [44, -440],
        ]
      : [
          [44, -318],
          [58, -372],
          [104, -392],
          [140, -360],
        ];
  curve(s, at(wire), { w: 12 * size, from: 1, to: 1, c: line });
  const [ex, ey] = wire.at(-1)!;
  s.round(at(oval(ex, ey, 22)), body).loop(at(oval(ex, ey, 22)), { w: w * 0.8, c: line });
  const shell = at(slab(-128, -320, 256, 290, 46));
  s.round(firm(shell), body);
  s.fill(
    at([
      [70, -320],
      [82, -320],
      [115, -306],
      [128, -274],
      [128, -76],
      [115, -44],
      [82, -30],
      [-40, -30],
      [60, -66],
      [88, -110],
    ]),
    dark,
  );
  s.loop(firm(shell), { w, c: line, from: 0.9, to: 0.9 });
  const dial = at(oval(-12, -206, 78, 78, 26));
  s.round(dial, C.white).loop(dial, { w, c: line });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    s.line(
      at([
        [-12 + Math.cos(a) * 66, -206 + Math.sin(a) * 66],
        [-12 + Math.cos(a) * 56, -206 + Math.sin(a) * 56],
      ]),
      { w: w * 0.5, c: line },
    );
  }
  const hands: P[][] =
    mood === 'stiff'
      ? [
          [
            [-12, -206],
            [-12, -258],
          ],
          [
            [-12, -206],
            [-12, -168],
          ],
        ]
      : [
          [
            [-12, -206],
            [32, -222],
          ],
          [
            [-12, -206],
            [-40, -180],
          ],
        ];
  for (const h of hands) s.line(at(h), { w: w * 0.9, from: 1, to: 0.7, c: line });
  s.round(at(oval(-12, -206, 8, 8, 8)), line);
  const slot = at(slab(-86, -104, 148, 22, 9));
  s.round(firm(slot), line);
  // Where the paper comes out
  return { mouth: at([[-12, -92]])[0], at };
}

export function paper(s: Sheet, points: P[], width: number, w = 7) {
  const [shape, left, right] = ribbon(points, width);
  s.fill(shape, C.white);
  curve(s, left, { w, from: 0.8, to: 0.8 });
  curve(s, right, { w, from: 0.8, to: 0.8 });
  const n = left.length - 1;
  s.line([left[n], right[n]], { w }).line([left[0], right[0]], { w });
}

export function bubble(
  s: Sheet,
  x: number,
  y: number,
  bw: number,
  bh: number,
  tail: P,
  o: { c?: string; words?: string; size?: number; lines?: number; w?: number; line?: string } = {},
) {
  const { c = C.white, w = 8, line = C.ink } = o;
  const shape = firm(slab(x - bw / 2, y - bh / 2, bw, bh, Math.min(bh / 2, 44)));
  const side = tail[0] < x ? -1 : 1;
  const low: P[] = [
    [x + side * bw * 0.12, y + bh / 2 - 6],
    tail,
    [x + side * bw * 0.3, y + bh / 2 - 8],
  ];
  s.fill(low, c).line([low[0], tail], { w, c: line }).line([tail, low[2]], { w, c: line });
  s.round(shape, c).loop(shape, { w, c: line });
  s.fill(
    [
      [low[0][0], y + bh / 2 - 9],
      [low[2][0], y + bh / 2 - 9],
      [low[2][0], y + bh / 2 - 1 + w / 2],
      [low[0][0], y + bh / 2 - 1 + w / 2],
    ],
    c,
  );
  if (o.words)
    s.words(o.words, [x, y + (o.size ?? 60) * 0.32], o.size ?? 60, {
      font: 'a',
      anchor: 'middle',
      c: line,
    });
  for (let i = 0; i < (o.lines ?? 0); i++) {
    const at = y - bh / 2 + (bh * (i + 1)) / ((o.lines ?? 0) + 1);
    s.line(
      [
        [x - bw * 0.36, at],
        [x + bw * (i % 2 ? 0.2 : 0.34), at],
      ],
      { w: w * 1.1, from: 1, to: 1, c: line === C.ink ? C.shade : line },
    );
  }
}
