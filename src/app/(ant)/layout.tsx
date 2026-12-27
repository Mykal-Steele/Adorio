import type { ReactNode } from 'react';
import { antFonts } from '@/views/Ant/fonts';

export default function AntLayout({ children }: { children: ReactNode }) {
  return <div className={antFonts}>{children}</div>;
}
