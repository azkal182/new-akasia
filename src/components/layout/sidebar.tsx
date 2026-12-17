'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Car,
  Wallet,
  Banknote,
  ClipboardList,
  Fuel,
  FileText,
  Shield,
  Receipt,
  CalendarCheck2,
  CalendarDays,
  Users,
} from 'lucide-react';
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { can, type UserRole } from '@/lib/permissions';
import { useDriverMode } from '@/contexts/driver-mode-context';

export interface SidebarBadges {
  perizinan?: number;
  pengajuan?: number;
  tax?: number;
}

interface SidebarProps {
  user: {
    name?: string | null;
    username?: string;
    role?: string;
  };
  badges?: SidebarBadges;
}

type NavItem = {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: keyof SidebarBadges;
  exact?: boolean;
};

const overviewItems: NavItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    exact: true,
  },
];

const fleetItems: NavItem[] = [
  {
    title: 'Armada',
    href: '/dashboard/cars',
    icon: Car,
  },
  {
    title: 'BBM',
    href: '/dashboard/fuel',
    icon: Fuel,
  },
  {
    title: 'Perizinan',
    href: '/dashboard/perizinan',
    icon: Shield,
    badgeKey: 'perizinan',
  },
  {
    title: 'Pajak',
    href: '/dashboard/tax',
    icon: Receipt,
    badgeKey: 'tax',
  },
];

const financeItems: NavItem[] = [
  {
    title: 'Keuangan',
    href: '/dashboard/finance',
    icon: Wallet,
  },
  {
    title: 'Kas',
    href: '/dashboard/kas',
    icon: Banknote,
  },
  {
    title: 'Belanja',
    href: '/spending',
    icon: ClipboardList,
  },
  {
    title: 'Pengajuan',
    href: '/dashboard/pengajuan',
    icon: FileText,
    badgeKey: 'pengajuan',
  },
];

const programKerjaItems: NavItem[] = [
  {
    title: 'Laporan Hari Ini',
    href: '/dashboard/program-kerja/today',
    icon: CalendarCheck2,
  },
  {
    title: 'Jadwal Divisi',
    href: '/dashboard/program-kerja/schedules',
    icon: CalendarDays,
  },
];

const adminMenuItems: NavItem[] = [
  {
    title: 'Pengguna',
    href: '/dashboard/users',
    icon: Users,
  },
];

const driverMenuItems = [
  {
    title: 'Operasional',
    href: '/dashboard',
    icon: Car,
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
    title: 'Laporan Hari Ini',
    href: '/dashboard/program-kerja/today',
    icon: CalendarCheck2,
    match: (pathname: string) =>
      pathname === '/dashboard/program-kerja/today' ||
      pathname.startsWith('/dashboard/program-kerja/today/'),
  },
  {
    title: 'Jadwal Divisi',
    href: '/dashboard/program-kerja/schedules',
    icon: CalendarDays,
    match: (pathname: string) =>
      pathname === '/dashboard/program-kerja/schedules' ||
      pathname.startsWith('/dashboard/program-kerja/schedules/'),
  },
];

export function Sidebar({ user, badges }: SidebarProps) {
  const pathname = usePathname();
  const { isDriverMode } = useDriverMode();
  const { setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    setOpenMobile(false);
  };

  const renderGroup = (label: string, items: NavItem[]) => (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const badgeCount = item.badgeKey ? (badges?.[item.badgeKey] ?? 0) : 0;

            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={item.title}
                >
                  <Link href={item.href} onClick={handleLinkClick}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
                {badgeCount > 0 && (
                  <SidebarMenuBadge className="rounded-full bg-primary/15 px-1.5 text-[11px] font-semibold text-primary tabular-nums">
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  const showMainMenu = can.viewMainMenu((user.role as UserRole) ?? 'USER');

  return (
    <ShadcnSidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Akasia">
              <Link href="/dashboard" onClick={handleLinkClick}>
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Car className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Akasia</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {isDriverMode ? 'Mode Driver' : 'Fleet Management'}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {isDriverMode ? (
          <SidebarGroup>
            <SidebarGroupLabel>Menu Driver</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {driverMenuItems.map((item) => {
                  const isActive = item.match(pathname);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                      >
                        <Link href={item.href} onClick={handleLinkClick}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : (
          <>
            {showMainMenu && (
              <>
                {renderGroup('Utama', overviewItems)}
                {renderGroup('Operasional Armada', fleetItems)}
                {renderGroup('Keuangan & Pengadaan', financeItems)}
              </>
            )}

            {renderGroup('Program Kerja', programKerjaItems)}

            {user.role === 'ADMIN' && renderGroup('Admin', adminMenuItems)}
          </>
        )}
      </SidebarContent>

      <SidebarRail />
    </ShadcnSidebar>
  );
}
