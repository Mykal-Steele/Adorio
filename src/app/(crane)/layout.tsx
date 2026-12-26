import type { ReactNode } from 'react';
import { craneFonts } from '@/views/Crane/fonts';

export default function CraneLayout({ children }: { children: ReactNode }) {
  return <div className={craneFonts}>{children}</div>;
}
