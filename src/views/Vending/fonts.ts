import localFont from 'next/font/local';

const text = localFont({
  src: '../../app/fonts/hanken-grotesk.woff2',
  weight: '400 800',
  variable: '--font-machine',
  fallback: ['system-ui', 'sans-serif'],
});
const bagel = localFont({ src: '../../app/fonts/packet-bagel-fat-one.woff2', preload: false });
const chango = localFont({ src: '../../app/fonts/packet-chango.woff2', preload: false });
const lilita = localFont({ src: '../../app/fonts/packet-lilita-one.woff2', preload: false });
const shrikhand = localFont({ src: '../../app/fonts/packet-shrikhand.woff2', preload: false });
const rammetto = localFont({ src: '../../app/fonts/packet-rammetto-one.woff2', preload: false });
const dela = localFont({ src: '../../app/fonts/packet-dela-gothic-one.woff2', preload: false });

export const machineFont = text;

// Family names for drawing on a canvas. The packet fonts only hold the letters printed on
// the packets, so a new product name needs a new file.
export const type = {
  text: text.style.fontFamily,
  bagel: bagel.style.fontFamily,
  chango: chango.style.fontFamily,
  lilita: lilita.style.fontFamily,
  shrikhand: shrikhand.style.fontFamily,
  rammetto: rammetto.style.fontFamily,
  dela: dela.style.fontFamily,
};

export const poster = (phone: boolean) => `/vending/night${phone ? '-phone' : ''}.webp`;

// A canvas doesn't wait for a font, it just draws with another one
export const fontsReady = () =>
  Promise.all(Object.values(type).map((family) => document.fonts.load(`700 40px ${family}`)));
