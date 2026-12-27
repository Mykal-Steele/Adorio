import localFont from 'next/font/local';

const text = localFont({
  src: '../../app/fonts/bricolage.woff2',
  weight: '400 800',
  variable: '--font-text',
  fallback: ['system-ui', 'sans-serif'],
});
const pencil = localFont({
  src: '../../app/fonts/patrick-hand.woff2',
  weight: '400',
  variable: '--font-pencil',
  fallback: ['cursive'],
});

export const antFonts = `${text.variable} ${pencil.variable}`;

export const type = { text: text.style.fontFamily, pencil: pencil.style.fontFamily };

// A canvas doesn't wait for a font, it just draws with another one
export const fontsReady = () =>
  Promise.all([
    document.fonts.load(`800 80px ${type.text}`),
    document.fonts.load(`400 40px ${type.pencil}`),
  ]);
