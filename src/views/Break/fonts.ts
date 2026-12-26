import localFont from 'next/font/local';

const text = localFont({
  src: '../../app/fonts/onest.woff2',
  weight: '100 900',
  variable: '--font-text',
  fallback: ['system-ui', 'sans-serif'],
});
const cut = localFont({
  src: '../../app/fonts/londrina-solid.woff2',
  weight: '400',
  variable: '--font-cut',
  fallback: ['Impact', 'sans-serif'],
});
const pencil = localFont({ src: '../../app/fonts/pencil-nanum-pen.woff2', preload: false });

export const breakFonts = `${text.variable} ${cut.variable}`;

export const type = {
  text: text.style.fontFamily,
  cut: cut.style.fontFamily,
  pencil: pencil.style.fontFamily,
};

// A canvas doesn't wait for a font, it just draws with another one
export const fontsReady = () =>
  Promise.all(Object.values(type).map((family) => document.fonts.load(`40px ${family}`)));
