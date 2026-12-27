// The drawings. Black and white only, the ground of the page is the third colour.
// Both sides of a test share every shape that doesn't change, so only the difference moves at the edge.
const K = '#111';
const W = '#fff';

const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, turn = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"` : ''}/>`;
const ghost = (x: number, y: number, w: number, h: number, r = 0, turn = 0) =>
  `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="${Math.max(r - 5, 0)}" fill="none" stroke="${K}" stroke-width="10" stroke-dasharray="26 18"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"` : ''}/>`;
const dot = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const word = (s: string, x: number, y: number, size: number, fill: string, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
const line = (d: string, color: string, wide: number) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${wide}"/>`;
const turned = (inner: string, deg: number, x: number, y: number) =>
  `<g transform="rotate(${deg} ${x} ${y})">${inner}</g>`;
const tick = (x: number, y: number, k: number, color: string) =>
  line(`M${x - k} ${y}L${x - k * 0.25} ${y + k * 0.7}L${x + k} ${y - k * 0.75}`, color, k * 0.42);
const cross = (x: number, y: number, k: number, color: string) =>
  line(`M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}`, color, k * 0.48);
const sign = (s: string, x: number, y: number, w: number, turn = 0, dark = true) =>
  turned(
    box(x, y, w, 118, dark ? K : W, 18) + word(s, x + w / 2, y + 87, 84, dark ? W : K),
    turn,
    x + w / 2,
    y + 59,
  );

const card = (x: number, y: number, turn: number, counted: boolean) =>
  turned(
    (counted ? box(x, y, 250, 158, W, 20) : ghost(x, y, 250, 158, 20)) +
      line(
        [20, 42, 64]
          .map(
            (r) =>
              `M${x + 100 + r * 0.7} ${y + 79 - r * 0.7}A${r} ${r} 0 0 1 ${x + 100 + r * 0.7} ${y + 79 + r * 0.7}`,
          )
          .join(''),
        K,
        11,
      ),
    turn,
    x + 125,
    y + 79,
  );
const checkIn = (n: number) =>
  card(120, 90, -11, true) +
  card(430, 70, 9, n === 2) +
  box(90, 310, 620, 440, K, 44) +
  box(140, 360, 520, 280, W, 18) +
  word(String(n), 400, 612, 330, K) +
  [0, 1, 2, 3, 4].map((i) => dot(320 + i * 40, 695, 11, W)).join('');

const coin = (s: string, x: number, y: number, there: boolean) =>
  (there
    ? dot(x, y, 100, W)
    : `<circle cx="${x}" cy="${y}" r="95" fill="none" stroke="${K}" stroke-width="10" stroke-dasharray="26 18"/>`) +
  word(s, x, y + 32, 96, K);
const wallet = (sum: number, both: boolean) =>
  coin('+100', 270, 160, true) +
  coin('+50', 530, 160, both) +
  box(70, 300, 660, 440, K, 56) +
  word(String(sum), 110, 625, 300, W, 'start') +
  box(560, 440, 200, 160, W, 44) +
  dot(625, 520, 26, K);

const site = (up: boolean) =>
  box(60, 70, 680, 430, K, 36) +
  [0, 1, 2].map((i) => dot(110 + i * 38, 107, 12, W)).join('') +
  box(84, 144, 632, 332, W, 14) +
  word(up ? 'Oakar Oo' : 'No answer', 400, 362, up ? 178 : 152, K) +
  turned(box(90, 580, 270, 170, K, 22) + cross(225, 665, 42, W), -7, 225, 665) +
  (up
    ? box(550, 496, 40, 100, K) + box(435, 580, 270, 170, K, 22) + tick(570, 665, 52, W)
    : ghost(435, 580, 270, 170, 22));

const bot = (source: boolean) =>
  box(60, 80, 680, 520, K, 60) +
  `<path d="M150 580V740L320 590Z" fill="${K}"/>` +
  [520, 450, 540].map((w, i) => box(120, 145 + i * 74, w, 38, W, 10)).join('') +
  (source
    ? box(120, 385, 540, 160, W, 24) +
      `<path d="M160 425V505L225 465Z" fill="${K}"/>` +
      word('1:39:19', 442, 514, 146, K)
    : word('?', 170, 552, 210, W));

const hours = (on: number[] | 'all', price: string) =>
  Array.from({ length: 24 }, (_, i) => {
    const x = 70 + (i % 8) * 84;
    const y = 90 + Math.floor(i / 8) * 124;
    return on === 'all' || on.includes(i) ? box(x, y, 72, 108, K, 12) : ghost(x, y, 72, 108, 12);
  }).join('') + word(price, 400, 730, 330, K);

const replies: [string, number][] = [
  ['Qxb4', 41],
  ['f6', 28],
  ['Qh4', 16],
  ['Nf6', 15],
];
const chess = (guessing: boolean) =>
  replies
    .map(([move, sure], i) => {
      const y = 80 + i * 172;
      const w = guessing ? sure * 12 : 492;
      return (
        word(move, 60, y + 104, 104, K, 'start') +
        (guessing || i === 2 ? box(280, y, w, 136, K, 16) : ghost(280, y, w, 136, 16)) +
        (guessing
          ? word(`${sure}%`, 280 + w - 18, y + 104, i > 1 ? 84 : 110, W, 'end')
          : i === 2
            ? word('Perfect', 526, y + 104, 110, W)
            : '')
      );
    })
    .join('');

const king = `<path d="M-120 0H120V-50H90L62 -270H98V-312H-98V-270H-62L-90 -50H-120ZM-84 -330L-112 -450Q0 -510 112 -450L84 -330ZM-20 -486V-530H-60V-568H-20V-610H20V-568H60V-530H20V-486Z" fill="${K}"/>`;
const beaten =
  box(40, 690, 720, 34, K) + `<g transform="translate(110 566) rotate(90)">${king}</g>`;

const pieces: [string, number, number, number, number][] = [
  ['Settings', 60, 90, 330, -9],
  ['Databases', 350, 210, 370, 12],
  ['API', 110, 380, 200, 16],
  ['Web app', 330, 480, 320, -13],
];
const setup = (commands: boolean) =>
  commands
    ? box(50, 80, 700, 330, K, 36) +
      word('bun run setup', 95, 212, 106, W, 'start') +
      word('bun run dev:local', 95, 346, 106, W, 'start') +
      sign('Settings', 50, 450, 336, 0, false) +
      sign('Databases', 414, 450, 336, 0, false) +
      sign('API', 50, 596, 336, 0, false) +
      sign('Web app', 414, 596, 336, 0, false)
    : pieces.map(([s, x, y, w, turn]) => sign(s, x, y, w, turn, false)).join('');

const clock = (long: boolean) =>
  dot(400, 300, 250, K) +
  (long ? `<path d="M400 300V80A220 220 0 0 1 590.5 410Z" fill="${W}"/>` : '') +
  Array.from({ length: 12 }, (_, i) =>
    long && i < 5 ? '' : turned(box(394, 76, 12, 34, W), i * 30, 400, 300),
  ).join('') +
  (long ? '' : line('M400 300V120M400 300V170', W, 22)) +
  (long
    ? word('20 minutes', 400, 730, 200, K)
    : box(50, 590, 700, 160, K, 26) + word('npm create adorex', 400, 704, 98, W));

const heart = `<path d="M400 520L150 285C70 200 110 70 230 60C310 54 370 100 400 160C430 100 490 54 570 60C690 70 730 200 650 285Z" fill="${K}"/>`;
const letter = (x: number, y: number, k: number) =>
  box(x, y, 110 * k, 76 * k, W, 8 * k) +
  line(
    `M${x + 8 * k} ${y + 10 * k}L${x + 55 * k} ${y + 46 * k}L${x + 102 * k} ${y + 10 * k}`,
    K,
    8 * k,
  );
const likes = (n: number) =>
  heart +
  word(String(n), 400, 345, 270, W) +
  (n > 1
    ? Array.from({ length: n }, (_, i) =>
        letter(85 + (i % 5) * 130, 570 + Math.floor(i / 5) * 96, 1),
      ).join('')
    : letter(290, 580, 2));

const page =
  box(70, 90, 300, 400, W, 14) +
  [0, 1, 2, 3, 4].map((i) => box(112, 150 + i * 62, i === 4 ? 120 : 216, 26, K, 6)).join('');
const share = (linked: boolean) =>
  page +
  (linked
    ? line('M400 290H560M500 220L570 290L500 360', K, 34) +
      box(60, 560, 680, 180, K, 90) +
      word('oakar.dev/h/hello', 400, 684, 98, W)
    : sign('Server', 450, 100, 270, 7) +
      sign('Domain', 430, 260, 290, -8) +
      sign('Hosting', 455, 410, 290, 10) +
      sign('Certificate', 90, 560, 390, -6) +
      sign('Deploy', 480, 590, 270, 5));

const calendar =
  box(110, 130, 580, 600, K, 44) +
  box(140, 290, 520, 410, W, 20) +
  box(230, 70, 44, 130, K, 22) +
  box(526, 70, 44, 130, K, 22) +
  word('June', 400, 262, 130, W) +
  word('2027', 400, 598, 290, K);

export const art: Record<string, { without: string; with?: string }> = {
  'nfc-attendance': { without: checkIn(2), with: checkIn(1) },
  'smartcity-financial': { without: wallet(374, false), with: wallet(424, true) },
  adorio: { without: site(false), with: site(true) },
  chronochunk: { without: bot(false), with: bot(true) },
  'coding-challenges': { without: hours('all', '$60'), with: hours([13, 14, 20], '$6') },
  cognimax: { without: chess(false), with: chess(true) },
  stockfish: { without: beaten },
  uniloom: { without: setup(false), with: setup(true) },
  'create-adorex': { without: clock(true), with: clock(false) },
  social: { without: likes(10), with: likes(1) },
  hosting: { without: share(false), with: share(true) },
  contact: { without: calendar },
};
