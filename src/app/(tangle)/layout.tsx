import type { ReactNode } from 'react';
import localFont from 'next/font/local';

const tangle = localFont({
  src: '../fonts/familjen-grotesk.woff2',
  weight: '400 700',
  variable: '--font-tangle',
  fallback: ['system-ui', 'sans-serif'],
});

export default function TangleLayout({ children }: { children: ReactNode }) {
  return <div className={tangle.variable}>{children}</div>;
}
