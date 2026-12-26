// Where the knight can stand on a word

export interface Letter {
  x: number;
  w: number;
  // How high the letter reaches above the line, strip by strip from left to right
  tops: number[];
}

// What's under his feet when he stands around x
export function ground(word: Letter[], x: number, feet: number) {
  let top = 0;
  const on: number[] = [];
  word.forEach((letter, i) => {
    const strip = letter.w / letter.tops.length;
    let carries = false;
    letter.tops.forEach((height, s) => {
      const left = letter.x + s * strip;
      if (left + strip <= x - feet / 2 || left >= x + feet / 2 || height <= 0) return;
      carries = true;
      top = Math.max(top, height);
    });
    if (carries) on.push(i);
  });
  return { top, on };
}

// The middle of the letter that's closest to him and not under the hand
export function seat(word: Letter[], from: number, hand: number | null, room: number) {
  const middles = word.filter((l) => l.tops.some((h) => h > 0)).map((l) => l.x + l.w / 2);
  const free = middles.filter((m) => hand === null || Math.abs(m - hand) >= room);
  const near = (list: number[], to: number, sign: 1 | -1) =>
    list.reduce((a, b) => (sign * Math.abs(b - to) < sign * Math.abs(a - to) ? b : a));
  if (free.length) return near(free, from, 1);
  return near(middles, hand ?? from, -1);
}

const cache = new Map<string, number[]>();
const STRIPS = 14;

// Draws a letter once and looks where its ink begins. Heights are parts of the font size.
export function outline(char: string, family: string, weight: string): number[] {
  const key = `${char}|${family}|${weight}`;
  const known = cache.get(key);
  if (known) return known;
  const size = 100;
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 200;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return [0];
  pen.font = `${weight} ${size}px ${family}`;
  pen.fillText(char, 0, 150);
  const wide = Math.max(1, Math.ceil(pen.measureText(char).width));
  const { data } = pen.getImageData(0, 0, wide, 200);
  const tops = new Array<number>(STRIPS).fill(0);
  for (let x = 0; x < wide; x++) {
    const strip = Math.min(STRIPS - 1, Math.floor((x / wide) * STRIPS));
    for (let y = 0; y < 150; y++)
      if (data[(y * wide + x) * 4 + 3] > 120) {
        tops[strip] = Math.max(tops[strip], (150 - y) / size);
        break;
      }
  }
  cache.set(key, tops);
  return tops;
}
