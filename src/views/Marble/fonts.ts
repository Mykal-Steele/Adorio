import localFont from 'next/font/local';

const text = localFont({
  src: '../../app/fonts/gabarito.woff2',
  weight: '400 900',
  variable: '--font-text',
  fallback: ['system-ui', 'sans-serif'],
});

export const marbleFonts = text.variable;
export const type = text.style.fontFamily;

// A canvas doesn't wait for a font, it just draws with another one
export const fontsReady = () => document.fonts.load(`700 80px ${type}`);
