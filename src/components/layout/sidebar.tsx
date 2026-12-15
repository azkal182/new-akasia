'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Car,
  Wallet,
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
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { can, type UserRole } from '@/lib/permissions';
import { useDriverMode } from '@/contexts/driver-mode-context';

interface SidebarProps {
  user: {
    name?: string | null;
    username?: string;
    role?: string;
  };
}

const menuItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Keuangan',
    href: '/dashboard/finance',
    icon: Wallet,
  },
  {
    title: 'Belanja',
    href: '/spending',
    icon: ClipboardList,
  },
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
    title: 'Pengajuan',
    href: '/dashboard/pengajuan',
    icon: FileText,
  },
  {
    title: 'Perizinan',
    href: '/dashboard/perizinan',
    icon: Shield,
  },
  {
    title: 'Pajak',
    href: '/dashboard/tax',
    icon: Receipt,
  },
];

const programKerjaItems = [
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

const adminMenuItems = [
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

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const { isDriverMode } = useDriverMode();
  const { setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    setOpenMobile(false);
  };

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
            {can.viewMainMenu((user.role as UserRole) ?? 'USER') && (
              <SidebarGroup>
                <SidebarGroupLabel>Menu Utama</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {menuItems.map((item) => {
                      const isActive =
                        item.href === '/dashboard'
                          ? pathname === '/dashboard'
                          : pathname === item.href ||
                            pathname.startsWith(`${item.href}/`);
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
            )}

            <SidebarGroup>
              <SidebarGroupLabel>Program Kerja</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {programKerjaItems.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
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

            {user.role === 'ADMIN' && (
              <SidebarGroup>
                <SidebarGroupLabel>Admin</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {adminMenuItems.map((item) => {
                      const isActive =
                        pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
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
            )}
          </>
        )}
      </SidebarContent>

      <SidebarRail />
    </ShadcnSidebar>
  );
}
