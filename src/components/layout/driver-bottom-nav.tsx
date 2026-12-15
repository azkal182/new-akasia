'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Car, Compass, CalendarCheck2, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDriverMode } from '@/contexts/driver-mode-context';

const driverTabs = [
  {
    title: 'Operasional',
    href: '/dashboard',
    icon: Compass,
    match: (pathname: string) =>
      !pathname.startsWith('/dashboard/program-kerja') &&
      !pathname.startsWith('/dashboard/cars/summary'),
  },
  {
    title: 'Armada',
    href: '/dashboard/cars/summary',
    icon: Car,
    match: (pathname: string) => pathname.startsWith('/dashboard/cars/summary'),
  },
  {
    title: 'Laporan',
    href: '/dashboard/program-kerja/today',
    icon: CalendarCheck2,
    match: (pathname: string) =>
      pathname === '/dashboard/program-kerja/today' ||
      pathname.startsWith('/dashboard/program-kerja/today/'),
  },
  {
    title: 'Jadwal',
    href: '/dashboard/program-kerja/schedules',
    icon: CalendarDays,
    match: (pathname: string) =>
      pathname === '/dashboard/program-kerja/schedules' ||
      pathname.startsWith('/dashboard/program-kerja/schedules/'),
  },
];

export function DriverBottomNav() {
  const pathname = usePathname();
  const { isDriverMode } = useDriverMode();

  if (!isDriverMode) {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi Driver"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
    >
      <div className="grid h-16 grid-cols-4">
        {driverTabs.map((tab) => {
          const isActive = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <tab.icon
                className={cn('size-5', isActive && 'stroke-[2.25]')}
              />
              <span className="truncate">{tab.title}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
