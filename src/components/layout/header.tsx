'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Car as DriverIcon, LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useDriverMode } from '@/contexts/driver-mode-context';
import { ThemeToggle } from '@/components/theme-toggle';

interface HeaderProps {
  user: {
    name?: string | null;
    username?: string;
    role?: string;
  };
}

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  finance: 'Keuangan',
  kas: 'Kas',
  spending: 'Belanja',
  cars: 'Armada',
  fuel: 'BBM',
  pengajuan: 'Pengajuan',
  perizinan: 'Perizinan',
  tax: 'Pajak',
  users: 'Pengguna',
  'program-kerja': 'Program Kerja',
  today: 'Laporan Hari Ini',
  schedules: 'Jadwal Divisi',
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  purchase: 'Isi BBM',
  report: 'Laporan',
  reports: 'Laporan',
  summary: 'Ringkasan',
  usage: 'Penggunaan',
  wallet: 'Dompet',
  new: 'Tambah Baru',
  edit: 'Edit',
  password: 'Ubah Password',
};

function buildBreadcrumbs(pathname: string, isDriverMode: boolean) {
  if (
    isDriverMode &&
    !pathname.startsWith('/dashboard/program-kerja') &&
    !pathname.startsWith('/dashboard/cars/summary')
  ) {
    return [{ label: 'Operasional Driver', href: '/dashboard' }];
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return [{ label: 'Dashboard', href: '/dashboard' }];
  }

  const crumbs: { label: string; href: string }[] = [];
  let acc = '';

  for (const segment of segments) {
    acc += `/${segment}`;
    const label = SEGMENT_LABELS[segment] ?? 'Detail';
    crumbs.push({ label, href: acc });
  }

  return crumbs;
}

export function Header({ user }: HeaderProps) {
  const pathname = usePathname();
  const { isDriverMode, isForced, toggleDriverMode } = useDriverMode();
  const breadcrumbs = buildBreadcrumbs(pathname, isDriverMode);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Kiri: SidebarTrigger + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mr-1 data-[orientation=vertical]:h-4"
        />
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <Fragment key={crumb.href}>
                  {index > 0 && (
                    <BreadcrumbSeparator className="hidden sm:block" />
                  )}
                  <BreadcrumbItem
                    className={isLast ? 'min-w-0' : 'hidden sm:inline-flex'}
                  >
                    {isLast ? (
                      <BreadcrumbPage className="truncate font-medium">
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={crumb.href}>{crumb.label}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Kanan: Driver Mode toggle + Theme + User Menu */}
      <div className="flex shrink-0 items-center gap-2">
        {!isForced && (
          <Tooltip>
            <TooltipTrigger asChild>
              <label className="flex cursor-pointer items-center gap-2 rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
                <DriverIcon
                  className={`size-4 ${isDriverMode ? 'text-primary' : ''}`}
                />
                <span className="hidden md:inline">Mode Driver</span>
                <Switch
                  checked={isDriverMode}
                  onCheckedChange={toggleDriverMode}
                  aria-label="Aktifkan Mode Driver"
                />
              </label>
            </TooltipTrigger>
            <TooltipContent>
              {isDriverMode ? 'Nonaktifkan Mode Driver' : 'Aktifkan Mode Driver'}
            </TooltipContent>
          </Tooltip>
        )}

        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex h-9 items-center gap-2 px-1.5 sm:px-2"
            >
              <Avatar className="size-7">
                <AvatarFallback className="bg-primary text-xs font-medium text-primary-foreground">
                  {user.name?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left md:block">
                <p className="text-sm leading-none font-medium text-foreground">
                  {user.name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {isDriverMode ? 'Driver' : user.role}
                </p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm leading-none font-medium">{user.name}</p>
                <div className="flex items-center gap-2">
                  {user.username && (
                    <span className="text-xs text-muted-foreground">
                      @{user.username}
                    </span>
                  )}
                  <Badge variant="secondary" className="h-5 text-[10px]">
                    {isDriverMode ? 'Driver' : user.role}
                  </Badge>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              className="cursor-pointer"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              <LogOut className="size-4" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
