import type { ReactNode } from 'react';
import { ooFonts } from '@/views/Oo/fonts';

export default function OoLayout({ children }: { children: ReactNode }) {
  return <div className={ooFonts}>{children}</div>;
}
