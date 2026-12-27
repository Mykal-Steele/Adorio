import type { ReactNode } from 'react';
import { marbleFonts } from '@/views/Marble/fonts';

export default function MarbleLayout({ children }: { children: ReactNode }) {
  return <div className={marbleFonts}>{children}</div>;
}
