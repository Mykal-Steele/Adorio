// The drawings. Each one is two plates on the same 900 x 760 sheet: pink is what people see, blue is what's behind it.
// White takes ink away from its own plate only, so the paper or the other plate shows through.

export interface Plates {
  pink: string;
  blue: string;
}

const P = 'var(--p)';
const p1 = 'url(#p1)';
const p2 = 'url(#p2)';
const B = 'var(--b)';
const b1 = 'url(#b1)';
const b2 = 'url(#b2)';
const W = '#fff';

const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const dot = (x: number, y: number, r: number, fill: string, more = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const shape = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, ink: string, w = 10, more = '') =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const say = (x: number, y: number, size: number, words: string, fill: string, more = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${words}</text>`;
const times = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

// A database: a drum with rings
const drum = (x: number, y: number, w: number, h: number, ink: string, tint: string, rings = 3) => {
  const e = w * 0.16;
  const side = `M${x} ${y}v${h}a${w / 2} ${e} 0 0 0 ${w} 0v${-h}`;
  return (
    shape(`${side}Z`, W) +
    shape(`${side}Z`, tint) +
    `<ellipse cx="${x + w / 2}" cy="${y}" rx="${w / 2}" ry="${e}" fill="${ink}"/>` +
    times(rings, (i) =>
      line(`M${x} ${y + (h / rings) * (i + 1)}a${w / 2} ${e} 0 0 0 ${w} 0`, ink, 9),
    ).join('') +
    line(`M${x} ${y}v${h}M${x + w} ${y}v${h}`, ink, 9)
  );
};

const knight =
  'M250 700 L250 650 C262 560 352 500 366 424 C330 448 292 462 262 470 C226 478 196 452 202 418 C212 366 262 330 288 268 C300 228 330 190 380 176 L384 112 L436 166 C560 186 640 300 640 470 C640 560 622 620 626 650 L626 700 Z';

export const drawings: Record<string, Plates> = {
  // The box from the photos: a lid that slopes, a screen in it, a round buzzer, and the card
  'nfc-attendance': {
    pink:
      shape('M200 270 L590 270 L690 440 L100 440 Z', p2) +
      shape('M100 440 H690 V700 H100 Z', P) +
      shape('M322 296 L500 296 L536 396 L292 396 Z', P) +
      shape('M340 308 L486 308 L514 384 L314 384 Z', W) +
      line('M376 346 L406 370 L460 322', P, 15) +
      dot(236, 366, 25, P) +
      `<g transform="rotate(-14 700 150)">${box(560, 50, 280, 178, P, 20)}${line('M690 104a62 62 0 0 1 0 74M722 82a100 100 0 0 1 0 118M754 60a140 140 0 0 1 0 160', W, 11)}</g>`,
    blue:
      line('M560 262C520 214 470 206 424 246M610 290C540 158 420 138 344 246', B, 12) +
      box(206, 500, 210, 92, B, 6) +
      box(226, 520, 74, 52, W, 3) +
      times(9, (i) => box(218 + i * 21, 592, 9, 22, B)).join('') +
      times(9, (i) => box(218 + i * 21, 478, 9, 22, B)).join('') +
      line(
        'M340 396C300 430 236 420 232 478M372 396C366 452 282 430 274 478M404 396C420 470 330 440 316 478M440 396C470 470 380 440 358 478M236 392C200 440 420 430 400 478',
        B,
        8,
      ) +
      line('M416 546H560C600 546 600 600 640 600H716', B, 12) +
      drum(716, 540, 150, 160, B, b1) +
      shape('M682 578 L716 600 L682 622 Z', B),
  },

  // A phone with the balance; two payments run into the same drum
  'smartcity-financial': {
    pink:
      box(290, 40, 320, 560, P, 44) +
      box(314, 92, 272, 446, W, 10) +
      say(450, 178, 74, '฿424', P, 'text-anchor="middle"') +
      times(49, (i) => {
        const x = i % 7;
        const y = Math.floor(i / 7);
        const corner = (x < 2 && y < 2) || (x > 4 && y < 2) || (x < 2 && y > 4);
        return corner || (x * 5 + y * 3 + x * y) % 4 < 2
          ? box(366 + x * 24, 212 + y * 24, 24.5, 24.5, P)
          : '';
      }).join('') +
      box(346, 420, 208, 58, P, 29) +
      box(410, 60, 80, 12, W, 6),
    blue:
      drum(330, 560, 240, 130, B, b1, 2) +
      shape('M40 150h150v-52l108 92-108 92v-52H40Z', B) +
      say(64, 210, 58, '+100', W) +
      shape('M860 150H710V98L602 190l108 92v-52h150Z', B) +
      say(712, 210, 58, '+50', W) +
      line('M210 330C210 480 230 540 312 588M690 330C690 480 670 540 588 588', B, 14) +
      shape('M282 548 L334 600 L266 618 Z', B) +
      shape('M618 548 L566 600 L634 618 Z', B),
  },

  // A question and an answer; behind them the recording, cut in pieces, with the one that was right
  chronochunk: {
    pink:
      shape(
        'M80 60H500a34 34 0 0 1 34 34V174a34 34 0 0 1-34 34H190l-58 54V208H80a34 34 0 0 1-34-34V94a34 34 0 0 1 34-34Z',
        p2,
      ) +
      box(88, 98, 320, 20, P, 10) +
      box(88, 146, 220, 20, P, 10) +
      shape(
        'M290 280H826a34 34 0 0 1 34 34V494a34 34 0 0 1-34 34H770v60l-66-60H290a34 34 0 0 1-34-34V314a34 34 0 0 1 34-34Z',
        P,
      ) +
      box(300, 322, 470, 22, W, 11) +
      box(300, 368, 516, 22, W, 11) +
      box(300, 414, 380, 22, W, 11),
    blue:
      times(3, (r) =>
        times(11, (i) => {
          const hit = r === 1 && i === 5;
          return (
            box(30 + i * 77, 600 + (r - 1) * 52, 66, 42, hit ? B : b1, 5) +
            (hit
              ? ''
              : line(
                  `M${42 + i * 77} ${622 + (r - 1) * 52}h${14 + ((i * 7 + r * 11) % 5) * 7}`,
                  B,
                  7,
                ))
          );
        }).join(''),
      ).join('') +
      line('M448 594C448 540 392 552 392 494', B, 12) +
      box(298, 448, 220, 60, B, 30) +
      say(408, 491, 40, '1:39:19', W, 'text-anchor="middle"') +
      dot(690, 160, 78, W) +
      dot(690, 160, 78, 'none', `stroke="${B}" stroke-width="16"`) +
      line('M748 218L826 296', B, 26) +
      line('M690 118V160H724', B, 12),
  },

  // Night: the computer is off, its switch says so. The window has a green light
  'coding-challenges': {
    pink:
      box(66, 300, 420, 290, W, 14) +
      box(66, 300, 420, 290, p1, 14) +
      box(66, 300, 420, 50, P, 14) +
      times(3, (i) => dot(94 + i * 26, 325, 8, W)).join('') +
      box(96, 384, 190, 18, P, 9) +
      box(126, 420, 240, 18, P, 9) +
      box(126, 456, 150, 18, P, 9) +
      box(96, 492, 60, 18, P, 9) +
      dot(410, 516, 50, P) +
      line('M386 516L404 536L436 498', W, 12) +
      dot(690, 150, 86, P) +
      dot(730, 128, 74, W),
    blue:
      box(0, 0, 900, 760, B) +
      dot(690, 150, 86, W) +
      dot(730, 128, 74, B) +
      times(16, (i) => dot(60 + ((i * 197) % 780), 40 + ((i * 83) % 210), 3 + (i % 3) * 2, W)).join(
        '',
      ) +
      box(66, 300, 420, 290, W, 14) +
      box(570, 280, 250, 410, W, 12) +
      times(5, (i) => box(604, 318 + i * 30, 182, 13, B, 6)).join('') +
      dot(695, 556, 74, B) +
      dot(695, 556, 58, W) +
      line('M695 556V512M695 556L728 574', B, 11) +
      box(604, 650, 60, 18, B, 9) +
      dot(614, 659, 6, W) +
      line('M570 660C480 700 420 640 340 690S160 700 40 690', W, 10) +
      box(20, 672, 36, 36, W, 5),
  },

  // A knight, and every answer it expects, thicker when it's likelier
  cognimax: {
    pink:
      times(16, (i) =>
        (i + Math.floor(i / 4)) % 2
          ? box((i % 4) * 190 + 40, Math.floor(i / 4) * 170 + 50, 190, 170, p1)
          : '',
      ).join('') +
      shape(knight, P) +
      dot(352, 300, 17, W) +
      line('M250 700H630', P, 40),
    blue:
      (
        [
          [700, 90, 30, 34],
          [800, 240, 14, 22],
          [820, 380, 44, 44],
          [800, 530, 9, 17],
          [720, 660, 20, 27],
        ] as const
      )
        .map(
          ([x, y, w, r]) =>
            line(`M470 380C560 ${380 + (y - 380) * 0.2} 600 ${y} ${x} ${y}`, B, w) +
            dot(x, y, r, B),
        )
        .join('') +
      dot(470, 380, 48, B) +
      dot(820, 380, 20, W) +
      line('M640 90H640', B, 1),
  },

  // The site in a window, standing on five hosts one after the other. The dashed line is the spare
  adorio: {
    pink:
      box(110, 40, 680, 400, P, 20) +
      box(134, 98, 632, 318, W, 8) +
      times(3, (i) => dot(146 + i * 28, 69, 9, W)).join('') +
      `<circle cx="258" cy="212" r="56" fill="none" stroke="${P}" stroke-width="34"/><circle cx="366" cy="230" r="34" fill="none" stroke="${P}" stroke-width="26"/>` +
      box(462, 140, 270, 26, P, 13) +
      box(462, 186, 220, 16, p2, 8) +
      box(462, 218, 246, 16, p2, 8) +
      times(4, (i) => box(166 + i * 146, 312, 122, 78, i % 2 ? p2 : P, 10)).join(''),
    blue:
      ['Render', 'DigitalOcean', 'Azure', 'Northflank', 'Google Cloud']
        .map((name, i) => {
          const x = 22 + i * 174;
          const on = i === 4;
          return (
            box(x, 560, 160, 120, on ? B : W, 10) +
            box(x + 5, 565, 150, 110, on ? B : b1, 8, on ? '' : `stroke="${B}" stroke-width="9"`) +
            times(
              3,
              (r) =>
                box(x + 24, 586 + r * 28, 74, 10, on ? W : B, 5) +
                dot(x + 130, 591 + r * 28, 7, on ? W : B),
            ).join('') +
            say(x + 80, 722, 23, name, B, 'text-anchor="middle"')
          );
        })
        .join('') +
      line('M450 440V500H798V552', B, 14) +
      shape('M774 530H822L798 562Z', B) +
      line('M420 440V512H624V552', B, 9, 'stroke-dasharray="4 20"') +
      dot(450, 440, 20, B),
  },

  // One line, and the sheets that fall out of it
  'create-adorex': {
    pink:
      box(40, 70, 820, 150, P, 26) +
      say(84, 166, 62, 'npm create adorex', W) +
      box(770, 112, 18, 68, W),
    blue: ['Express', 'TypeScript', 'Prisma', 'SQLite']
      .map((name, i) => {
        const x = 26 + i * 214;
        const y = 268 + [40, 0, 96, 30][i];
        const sheet = `M${x} ${y}h148l58 58v292h-206Z`;
        return `<g transform="rotate(${[-7, 4, -4, 7][i]} ${x + 103} ${y + 175})">${shape(sheet, W)}${shape(sheet, i % 2 ? b1 : b2, `stroke="${B}" stroke-width="10" stroke-linejoin="round"`)}${shape(`M${x + 148} ${y}v58h58Z`, B)}${box(x, y + 96, 206, 62, B)}${say(x + 103, y + 138, 29, name, W, 'text-anchor="middle"')}${times(4, (r) => box(x + 28, y + 190 + r * 34, 150 - ((r * 53) % 80), 13, B, 6)).join('')}</g>`;
      })
      .join(''),
  },

  // A loom. Neither plate is cloth until the other one runs through it
  uniloom: {
    pink: times(
      9,
      (r) =>
        times(12, (i) => ((i + r) % 2 ? '' : box(60 + i * 65, 70 + r * 70, 78, 46, P))).join('') +
        line(`M20 ${93 + r * 70}H880`, P, 11),
    ).join(''),
    blue:
      times(
        12,
        (i) =>
          times(9, (r) => ((i + r) % 2 ? box(70 + i * 65, 62 + r * 70, 44, 76, B) : '')).join('') +
          line(`M${92 + i * 65} 20V740`, B, 11),
      ).join('') +
      box(40, 8, 820, 26, B, 13) +
      box(40, 726, 820, 26, B, 13),
  },

  // Taped photos in two columns; behind them each one has a side and a number
  social: {
    pink: (
      [
        [90, 60, 330, 250, -3],
        [500, 40, 320, 330, 2.5],
        [80, 380, 330, 320, 2],
        [500, 440, 330, 250, -2],
      ] as const
    )
      .map(
        ([x, y, w, h, turn], i) =>
          `<g transform="rotate(${turn} ${x + w / 2} ${y + h / 2})">${box(x, y, w, h, P, 4)}${box(x + 18, y + 18, w - 36, h - 78, W)}${box(x + 18, y + 18, w - 36, h - 78, i % 2 ? p2 : p1)}${
            [
              shape(
                `M${x + 18} ${y + h - 60}l${w * 0.3} -90 ${w * 0.22} 60 ${w * 0.16} -40 ${w * 0.21} 70Z`,
                P,
              ) + dot(x + w - 90, y + 70, 24, P),
              dot(x + w / 2, y + 120, 58, P) +
                shape(
                  `M${x + 50} ${y + h - 60}c0 -80 50 -100 ${w / 2 - 50} -100s${w / 2 - 50} 20 ${w / 2 - 50} 100Z`,
                  P,
                ),
              box(x + 60, y + 90, 70, h - 150, P) +
                box(x + 150, y + 50, 60, h - 110, P) +
                box(x + 230, y + 130, 60, h - 190, P),
              dot(x + w / 2, y + 95, 54, P) + dot(x + w / 2, y + 95, 26, W),
            ][i]
          }${shape(`M${x + w - 54} ${y + h - 14}c-26-18-22-34-10-34 6 0 9 4 10 8 1-4 4-8 10-8 12 0 16 16-10 34Z`, W)}</g>`,
      )
      .join(''),
    blue:
      line('M254 14V746M664 14V746', B, 10, 'stroke-dasharray="2 22"') +
      (
        [
          [96, 82, 1],
          [812, 74, 2],
          [90, 404, 3],
          [820, 462, 4],
        ] as const
      )
        .map(
          ([x, y, n]) =>
            dot(x, y, 58, W) +
            dot(x, y, 50, B) +
            say(x, y + 22, 60, String(n), W, 'text-anchor="middle"'),
        )
        .join('') +
      line('M420 190H478M500 330L432 408M420 556H478', B, 16) +
      shape('M470 158L512 190L470 222Z', B) +
      shape('M446 372L410 432L476 418Z', B) +
      shape('M470 524L512 556L470 588Z', B),
  },

  // A file with a link on it; behind it everybody who opened it
  hosting: {
    pink:
      shape('M300 130H540L640 230V660H300Z', P) +
      shape('M540 130V230H640Z', W) +
      shape('M540 130V230H640Z', p2) +
      line(
        'M452 330l-34 34a44 44 0 0 0 62 62l30-30M488 366l34-34a44 44 0 0 0-62-62l-30 30',
        W,
        22,
      ) +
      line('M452 384l36-36', W, 22),
    blue:
      times(26, (i) => {
        const a = (i / 26) * Math.PI * 2 + 0.12;
        const far = 330 + (i % 3) * 38;
        const x = 470 + Math.cos(a) * far * 1.16;
        const y = 395 + Math.sin(a) * far * 0.92;
        return (
          line(`M${470 + Math.cos(a) * 170} ${395 + Math.sin(a) * 190}L${x} ${y}`, B, 5) +
          dot(x, y, 13 + (i % 4) * 3, B)
        );
      }).join('') +
      box(356, 480, 230, 116, W, 14) +
      box(356, 480, 230, 116, B, 14) +
      times(
        3,
        (i) =>
          box(370 + i * 69, 494, 63, 88, W, 6) +
          say(401 + i * 69, 564, 70, '026'[i], B, 'text-anchor="middle"'),
      ).join(''),
  },
};

// The dots that make the lighter tones, once for the whole page
export const screens = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
${[
  ['p1', P, 3.1, 40],
  ['p2', P, 5.4, 40],
  ['b1', B, 2.7, 14],
  ['b2', B, 4.6, 14],
]
  .map(
    ([id, ink, r, turn]) =>
      `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><circle cx="7" cy="7" r="${r}" fill="${ink}"/></pattern>`,
  )
  .join('')}
</defs></svg>`;

export const plate = (id: string, ink: 'pink' | 'blue') =>
  `<svg class="plate ${ink}" viewBox="0 0 900 760" aria-hidden="true">${drawings[id][ink]}</svg>`;
