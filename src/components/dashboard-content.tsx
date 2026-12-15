'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useDriverMode } from '@/contexts/driver-mode-context';
import { DriverView } from '@/components/driver-view';

interface DashboardContentProps {
  children: ReactNode;
}

export function DashboardContent({ children }: DashboardContentProps) {
  const { isDriverMode } = useDriverMode();
  const pathname = usePathname();

  const isDriverAllowedPage =
    pathname.startsWith('/dashboard/program-kerja') ||
    pathname.startsWith('/dashboard/cars/summary');

  const content =
    isDriverMode && !isDriverAllowedPage ? <DriverView /> : children;

  if (isDriverMode) {
    return <div className="pb-20 md:pb-0">{content}</div>;
  }

  return <>{content}</>;
}
