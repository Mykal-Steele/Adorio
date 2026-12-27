import { at, drawing, together, words, type Pattern, type Stitch } from './letters';
import { bait, checks, hours, moved, wall, wallet } from './demos';

const block = (x: number, y: number, w: number, h: number, thread: string): Pattern => ({
  w: x + w,
  h: y + h,
  stitches: Array.from(
    { length: w * h },
    (_, i): Stitch => [x + Math.floor(i / h), y + (i % h), thread],
  ),
});

// Four sounds, straight from the code: hertz, milliseconds, and when the next one starts
export const sounds: Record<string, { hz: number; ms: number; next: number }[]> = {
  Happy: [
    { hz: 2000, ms: 100, next: 120 },
    { hz: 3000, ms: 100, next: 120 },
  ],
  Strict: [
    { hz: 800, ms: 150, next: 200 },
    { hz: 800, ms: 150, next: 150 },
  ],
  Sad: [
    { hz: 200, ms: 400, next: 450 },
    { hz: 150, ms: 400, next: 450 },
  ],
  Neutral: [{ hz: 1500, ms: 200, next: 250 }],
};
const soundThreads = ['green', 'red', 'navy', 'yellow'];

// Each beep is a block: as wide as it's long, as tall as it's high
const beeps = (i: number) => {
  let x = 0;
  const notes = Object.values(sounds)[i].map(({ hz, ms, next }) => {
    const tall = Math.round((Math.log2(hz / 110) / Math.log2(3000 / 110)) * 26);
    const note = block(Math.round(x / 18), 28 - tall, Math.round(ms / 18), tall, soundThreads[i]);
    x += next;
    return note;
  });
  return together(...notes);
};

const answers: (0 | 1)[] = [1, 1, 0, 1, 1, 0, 0, 1, 1, 1];
const tick = '......g\n.....gg\ngg..gg.\n.gggg..\n..gg...';
const cross = 'r...r\nrr.rr\n.rrr.\nrr.rr\nr...r';
const site = (failures: number) => {
  const start = 46;
  const wide = 9;
  const y = { main: 17, spare: 35 };
  const parts = [at(words('main', 'navy'), 0, 11), at(words('spare', 'orange'), 0, 29)];
  let last: string | undefined;
  checks(answers, failures).forEach(({ ok, spare }, i) => {
    const x = start + i * wide;
    parts.push(at(drawing(ok ? tick : cross, { g: 'green', r: 'red' }), x + 1, 1));
    const on = spare ? 'spare' : 'main';
    const thread = spare ? 'orange' : 'navy';
    if (last && last !== on) parts.push(block(x - 1, 19, 2, 16, thread));
    parts.push(
      block(
        x + (last && last !== on ? 1 : 0),
        y[on],
        wide - (last && last !== on ? 1 : 0),
        2,
        thread,
      ),
    );
    last = on;
  });
  return together(...parts);
};

// A month: 30 days next to each other, 24 hours down
const month = (on: number): Pattern => {
  const { stitches } = block(0, 0, 30, 24, 'orange');
  return { w: 30, h: 24, stitches: stitches.slice(0, on), blank: stitches.slice(on) };
};

const men: Record<string, string> = {
  p: '.....\n.....\n..#..\n.###.\n..#..\n.###.',
  r: '.....\n#.#.#\n#####\n.###.\n.###.\n#####',
  n: '..#..\n.###.\n####.\n..##.\n.###.\n#####',
  b: '..#..\n.###.\n.#.#.\n.###.\n..#..\n#####',
  q: '#.#.#\n#.#.#\n#####\n.###.\n.###.\n#####',
  k: '..#..\n.###.\n..#..\n#####\n.###.\n#####',
};
const board = (position: string) => {
  const under = new Map<string, Stitch>();
  position.split(' ').forEach((row, y) =>
    [...row].forEach((c, x) => {
      if ((x + y) % 2)
        for (const s of block(x * 7, y * 7, 7, 7, 'pale').stitches) under.set(`${s[0]},${s[1]}`, s);
      if (c === '.') return;
      const man = drawing(men[c.toLowerCase()], { '#': c === c.toUpperCase() ? 'red' : 'black' });
      for (const [a, b, t] of man.stitches) {
        const s: Stitch = [x * 7 + 1 + a, y * 7 + (6 - man.h) + b, t];
        under.set(`${s[0]},${s[1]}`, s);
      }
    }),
  );
  return { w: 56, h: 56, stitches: [...under.values()] };
};

// Six posts, and the print of the next four
const waiting = (): Pattern => {
  const all = posts(10, 'now', 0);
  const first = posts(6, 'now', 0);
  const there = new Set(first.stitches.map(([x, y]) => `${x},${y}`));
  return { ...first, h: all.h, blank: all.stitches.filter(([x, y]) => !there.has(`${x},${y}`)) };
};

const programs = () =>
  together(
    ...[
      ['uniauth', 'sky'],
      ['api', 'green'],
      ['web', 'pink'],
      ['worker', 'yellow'],
    ].map(([name, thread], i) => at(words(name, thread), i * 7, i * 13)),
  );

const posts = (n: number, how: 'now' | 'before', from: number) => {
  const jumped = from ? moved(from, n, how) : [];
  return together(
    ...wall(n, how).flatMap((column, i) =>
      column.map((post, j) => {
        const thread = jumped.includes(post) ? 'red' : from && post > from ? 'yellow' : 'sky';
        const number = words(String(post), thread);
        const x = i * 26;
        const y = j * 14;
        const frame = [
          block(x, y, 22, 1, thread),
          block(x, y + 12, 22, 1, thread),
          block(x, y + 1, 1, 11, thread),
          block(x + 21, y + 1, 1, 11, thread),
        ];
        return together(...frame, at(number, x + Math.floor((22 - number.w) / 2), y + 2));
      }),
    ),
  );
};

const money = (how: 'now' | 'before') => {
  const { left } = wallet(how, 500, [100, 50]);
  const first = words('500 ', 'navy');
  const one = words('- 100', how === 'now' ? 'red' : 'pale');
  const two = words('- 50', 'red');
  return together(
    first,
    at(one, 26, 0),
    at(two, 26 + one.w + 5, 0),
    at(words(`= ${left}`, 'navy'), 0, 14),
  );
};

// Everything a demo can show, one drawing for each choice
export const pictures: Record<string, Pattern[]> = {
  'smartcity-financial': [money('now'), money('before')],
  'nfc-attendance': [0, 1, 2, 3].map(beeps),
  adorio: [site(2), site(1)],
  'coding-challenges': [month(hours(6, 0.22)), month(720)],
  cognimax: bait.boards.map(board),
  uniloom: [programs()],
  social: [waiting(), posts(10, 'now', 6), posts(10, 'before', 6)],
  hosting: [words('0 views', 'red')],
};
export const views = (n: number) => words(`${n} ${n === 1 ? 'view' : 'views'}`, 'red');

// The bands between the parts, one repeat of each. Long samplers were divided like this.
const threads: Record<string, string> = {
  r: 'red',
  n: 'navy',
  g: 'green',
  p: 'pink',
  o: 'orange',
  b: 'black',
  v: 'violet',
  s: 'sky',
  y: 'yellow',
};
const band = (art: string) => drawing(art, threads);
export const bands: Record<string, Pattern> = {
  // Coins
  'smartcity-financial': band(
    '..rrrr....\n.r....r...\nr..rr..r..\nr.r..r.r.n\nr..rr..r..\n.r....r...\n..rrrr....',
  ),
  // The waves on the box
  'nfc-attendance': band(
    'g...g...g...\n.g...g...g..\n..g...g...g.\n...g...g...g\n..g...g...g.\n.g...g...g..\ng...g...g...',
  ),
  // Houses, because it moved so often
  adorio: band(
    '.....n.......\n....nnn......\n...nnnnn.....\n..nnnnnnn....\n.nnnnnnnnn..o\n..n.....n..oo\n..n.oo..n.ooo\n..n.oo..n..o.\n..nnnnnnn..o.',
  ),
  // Speech bubbles
  chronochunk: band(
    '.ppppppp...ssssssss.\nppppppppp.ssssssssss\np.p.p.p.p.s.sss.ssss\nppppppppp.ssssssssss\n.ppppppp...ssssssss.\n..pp...........ss...\n..p.............s...',
  ),
  // On, and mostly off
  'coding-challenges': band('oo..o..o..o..o..\noo..............\noo..o..o..o..o..'),
  cognimax: band('bbbb....\nbbbb....\nbbbb....\nbbbb....\n....bbbb\n....bbbb\n....bbbb\n....bbbb'),
  // Four threads over and under each other
  uniloom: band('s...v...\n.s.v.v..\n..s...v.\n.v.s...v\nv...s.v.\n.v...s..\n..v.v.s.\n...v...s'),
  // Trees
  'create-adorex': band(
    '....g.....\n...ggg....\n..ggggg...\n...ggg....\n..ggggg...\n.ggggggg.r\n....o....g\n....o....g',
  ),
  // Hearts
  social: band(
    '.ss.ss....\nsssssss...\nsssssss...\n.sssss....\n..sss...s.\n...s...sss\n........s.',
  ),
  // Arrows going up
  hosting: band('...r....\n..rrr...\n.rrrrr..\n...r....\n...r...r\n...r....'),
  messages: band('n..p..y..g..\n.n..p..y..g.\n..n..p..y..g\n.n..p..y..g.\nn..p..y..g..'),
  smaller: band('.y....\nyyy..s\n.y....'),
  work: band('...o......\n..ooo.....\n.oo.oo....\noo.v.oo..v\n.oo.oo....\n..ooo.....\n...o......'),
  skills: band('r.r.r.r.\n.r.r.r.r\n........\nn.n.n.n.\n.n.n.n.n'),
  certificates: band(
    '..yy....\n.yyyy...\nyyyyyy..\nyyyyyy.r\n.yyyy...\n..rr....\n.r..r...\n.r..r...',
  ),
  contact: band('.rrr....\nr...r..r\n.....rr.'),
};
