import localFont from 'next/font/local';

const text = localFont({
  src: [
    { path: '../../app/fonts/port-text.woff2', weight: '400' },
    { path: '../../app/fonts/port-text-bold.woff2', weight: '600' },
  ],
  variable: '--font-text',
  fallback: ['system-ui', 'sans-serif'],
});
const paint = localFont({
  src: '../../app/fonts/port-paint.woff2',
  weight: '700',
  variable: '--font-paint',
  fallback: ['Arial Narrow', 'sans-serif'],
});

export const craneFonts = `${text.variable} ${paint.variable}`;

export const type = { text: text.style.fontFamily, paint: paint.style.fontFamily };

// A canvas doesn't wait for a font, it just draws with another one
export const fontsReady = () =>
  Promise.all([
    document.fonts.load(`700 80px ${type.paint}`),
    document.fonts.load(`400 40px ${type.text}`),
    document.fonts.load(`600 40px ${type.text}`),
  ]);
