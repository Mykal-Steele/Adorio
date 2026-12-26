import type { ReactNode } from 'react';
import { machineFont } from '@/views/Vending/fonts';

export default function VendingLayout({ children }: { children: ReactNode }) {
  return <div className={machineFont.variable}>{children}</div>;
}
