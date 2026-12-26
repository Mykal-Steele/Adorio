import localFont from 'next/font/local';

const text = localFont({
  src: '../../app/fonts/figtree.woff2',
  weight: '400 700',
  variable: '--font-text',
  fallback: ['system-ui', 'sans-serif'],
});
const round = localFont({
  src: '../../app/fonts/league-spartan.woff2',
  weight: '400 800',
  variable: '--font-round',
  fallback: ['Futura', 'Century Gothic', 'sans-serif'],
});

export const ooFonts = `${text.variable} ${round.variable}`;
export const roundFont = round.style.fontFamily;

// A canvas doesn't wait for a font, it just draws with another one
export const fontReady = () => document.fonts.load(`700 80px ${roundFont}`);
