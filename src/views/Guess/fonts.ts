import localFont from 'next/font/local';

const text = localFont({
  src: '../../app/fonts/board-text.woff2',
  weight: '200 900',
  variable: '--font-text',
  fallback: ['system-ui', 'sans-serif'],
});
const big = localFont({
  src: '../../app/fonts/board-big.woff2',
  weight: '880',
  variable: '--font-big',
  fallback: ['Arial Black', 'sans-serif'],
});

export const guessFonts = `${text.variable} ${big.variable}`;

export const type = { text: text.style.fontFamily, big: big.style.fontFamily };

// A canvas doesn't wait for a font, it just draws with another one
export const fontsReady = () =>
  Promise.all([
    document.fonts.load(`600 40px ${type.text}`),
    document.fonts.load(`880 40px ${type.big}`),
  ]);
