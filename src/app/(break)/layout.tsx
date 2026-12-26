import type { ReactNode } from 'react';
import { breakFonts } from '@/views/Break/fonts';

export default function BreakLayout({ children }: { children: ReactNode }) {
  return <div className={breakFonts}>{children}</div>;
}
