// node concepts/inks/plates.mjs  prints the photos as two plates, pink and blue, in img/. Run it again when a photo changes.
import { join } from 'node:path';
import sharp from 'sharp';

const here = import.meta.dirname;
const from = join(here, '../../public/projects/nfc-attendance');
const inks = { pink: [255, 72, 176], blue: [0, 98, 190] };

// A dot screen: big dots where it's dark, small ones where it's light, turned by its own angle
const screen = (tone, x, y, cell, angle) => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const u = ((x * c + y * s) / cell) * Math.PI * 2;
  const v = ((y * c - x * s) / cell) * Math.PI * 2;
  return tone > 0.5 + (Math.cos(u) + Math.cos(v)) / 4;
};

for (const [name, wide] of [
  ['finished-box', 800],
  ['inside-case', 800],
  ['breadboard-build', 800],
  ['team-presenting', 1100],
]) {
  const { data, info } = await sharp(join(from, `${name}.webp`))
    .resize(wide)
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (const [ink, rgb] of Object.entries(inks)) {
    const out = Buffer.alloc(info.width * info.height * 4);
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        const i = y * info.width + x;
        const dark = 1 - data[i * info.channels] / 255;
        // Pink carries the light half of the picture, blue comes in where it gets dark
        const tone =
          ink === 'pink' ? Math.min(1, dark * 1.25) * 0.85 : Math.max(0, dark * 1.45 - 0.42);
        const on = screen(tone, x, y, 5.2, ink === 'pink' ? 1.31 : 0.26);
        out.set(on ? [...rgb, 255] : [...rgb, 0], i * 4);
      }
    await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
      .webp({ lossless: true, effort: 6 })
      .toFile(join(here, 'img', `${name}-${ink}.webp`));
  }
}
