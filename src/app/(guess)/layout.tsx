import type { ReactNode } from 'react';
import { guessFonts } from '@/views/Guess/fonts';

export default function GuessLayout({ children }: { children: ReactNode }) {
  return <div className={guessFonts}>{children}</div>;
}
