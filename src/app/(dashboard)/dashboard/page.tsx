import { Suspense } from 'react';
import Link from 'next/link';
import {
  Car,
  Wallet,
  Fuel,
  FileText,
  ArrowRight,
  Receipt,
  Shield,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { DashboardDriverStatus } from '@/components/dashboard-driver-status';
import {
  DashboardCashflowChart,
  type CashflowPoint,
} from '@/components/dashboard-cashflow-chart';
import { formatDate, formatRupiah } from '@/lib/utils';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { can, type UserRole } from '@/lib/permissions';
import {
  getBalance,
  getTransactions,
  getHijriCashflowSeries,
} from '@/features/finance/actions';
import {
  getCarOptions,
  getCurrentUserDrivingStatus,
} from '@/features/cars/actions';
import { getUpcomingTaxes } from '@/features/tax/actions';
import {
  getCurrentHijriDate,
  getFuelMonthlyExpenseSummary,
} from '@/features/fuel/actions';

const HIJRI_SHORT_MONTHS = [
  'Muh',
  'Saf',
  'Rab I',
  'Rab II',
  'Jum I',
  'Jum II',
  'Raj',
  'Sya',
  'Ram',
  'Syw',
  'Dzq',
  'Dzh',
];

function getLastSixHijriMonths(currentYear: number, currentMonth: number) {
  const result: { year: number; month: number; label: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    let m = currentMonth - i;
    let y = currentYear;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    result.push({
      year: y,
      month: m,
      label: HIJRI_SHORT_MONTHS[m - 1] ?? `B${m}`,
    });
  }
  return result;
}

function CashflowChartSkeleton() {
  return (
    <Card className="min-w-0 overflow-hidden lg:col-span-2">
      <CardHeader className="space-y-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-4 w-64" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-[220px] w-full rounded-lg sm:h-[260px]" />
      </CardContent>
    </Card>
  );
}

async function CashflowChartCard({
  months,
}: {
  months: { year: number; month: number; label: string }[];
}) {
  const cashflowData: CashflowPoint[] = await getHijriCashflowSeries(months);

  return (
    <Card className="min-w-0 overflow-hidden lg:col-span-2">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div className="min-w-0">
          <CardTitle className="text-base">Tren Cashflow Keuangan</CardTitle>
          <CardDescription>
            Perbandingan pemasukan &amp; pengeluaran 6 bulan Hijriah terakhir
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="-mr-2 h-8 shrink-0 text-xs"
        >
          <Link href="/dashboard/finance/report">
            Laporan
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="px-2 sm:px-6">
        <DashboardCashflowChart data={cashflowData} />
      </CardContent>
    </Card>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  const role = (session?.user?.role as UserRole) ?? 'USER';
  const showFinanceSummary = can.viewFinanceSummary(role);

  const hijri = await getCurrentHijriDate();
  const lastSixMonths = getLastSixHijriMonths(hijri.hijriYear, hijri.hijriMonth);

  const [
    balance,
    cars,
    totalPengajuans,
    pendingPengajuans,
    pendingPerizinanCount,
    recentTransactions,
    upcomingTaxes,
    fuelSummary,
    drivingStatus,
  ] = await Promise.all([
    showFinanceSummary ? getBalance() : Promise.resolve(0),
    getCarOptions(),
    prisma.pengajuan.count(),
    prisma.pengajuan.count({ where: { status: 'PENDING' } }),
    prisma.perizinan.count({ where: { status: 'PENDING' } }),
    getTransactions({ limit: 3 }),
    getUpcomingTaxes(30),
    getFuelMonthlyExpenseSummary(hijri.hijriYear, hijri.hijriMonth),
    getCurrentUserDrivingStatus(),
  ]);

  const availableCars = cars.filter((car) => car.status === 'AVAILABLE').length;
  const inUseCars = cars.filter((car) => car.status === 'IN_USE').length;

  const stats = [
    ...(showFinanceSummary
      ? [
          {
            title: 'Total Saldo',
            value: formatRupiah(balance),
            subtitle: 'Saldo bersih operasional',
            icon: Wallet,
            href: '/dashboard/finance',
          },
        ]
      : []),
    {
      title: 'Jumlah Armada',
      value: String(cars.length),
      subtitle: `${availableCars} tersedia • ${inUseCars} digunakan`,
      icon: Car,
      href: '/dashboard/cars',
    },
    {
      title: 'Pengeluaran BBM',
      value: formatRupiah(fuelSummary.totalExpense),
      subtitle: `${fuelSummary.hijriMonth} ${fuelSummary.hijriYear}H`,
      icon: Fuel,
      href: '/dashboard/fuel',
    },
    {
      title: 'Pengajuan Menunggu',
      value: String(pendingPengajuans),
      subtitle: `Total ${totalPengajuans} pengajuan`,
      icon: FileText,
      href: '/dashboard/pengajuan',
    },
  ];

  const actionItems = [
    {
      title: 'Perizinan menunggu persetujuan',
      count: pendingPerizinanCount,
      href: '/dashboard/perizinan',
      icon: Shield,
      tone: 'amber' as const,
    },
    {
      title: 'Pengajuan menunggu persetujuan',
      count: pendingPengajuans,
      href: '/dashboard/pengajuan',
      icon: FileText,
      tone: 'amber' as const,
    },
    {
      title: 'Pajak jatuh tempo (≤ 30 hari)',
      count: upcomingTaxes.length,
      href: '/dashboard/tax',
      icon: Receipt,
      tone: 'destructive' as const,
    },
  ].filter((item) => item.count > 0);

  return (
    <div className="space-y-6">
      {/* Page Header + Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan operasional armada dan keuangan
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          <Button size="sm" asChild className="w-full sm:w-auto">
            <Link href="/dashboard/finance/expense">
              <Plus className="size-4 shrink-0" />
              <span className="truncate">Pengeluaran</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="w-full sm:w-auto">
            <Link href="/dashboard/fuel/purchase">
              <Fuel className="size-4 shrink-0" />
              <span className="truncate">Isi BBM</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="w-full sm:w-auto">
            <Link href="/dashboard/perizinan/new">
              <Shield className="size-4 shrink-0" />
              <span className="truncate">Perizinan</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Driver Status Card */}
      <DashboardDriverStatus initialDrivingStatus={drivingStatus} />

      {/* Stats Grid */}
      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          stats.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        }`}
      >
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href} className="group block">
            <Card className="h-full transition-colors group-hover:border-primary/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <stat.icon className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="truncate text-2xl font-bold tabular-nums text-foreground">
                  {stat.value}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stat.subtitle}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Decision Row: Cashflow Chart (streamed) + Perlu Tindakan */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        {showFinanceSummary && (
          <Suspense fallback={<CashflowChartSkeleton />}>
            <CashflowChartCard months={lastSixMonths} />
          </Suspense>
        )}

        <Card className={showFinanceSummary ? 'min-w-0' : 'min-w-0 lg:col-span-3'}>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertCircle className="size-4 shrink-0 text-primary" />
                Perlu Tindakan
              </CardTitle>
              {actionItems.length > 0 && (
                <Badge variant="secondary" className="shrink-0 tabular-nums">
                  {actionItems.reduce((sum, item) => sum + item.count, 0)}
                </Badge>
              )}
            </div>
            <CardDescription>
              Daftar tugas yang membutuhkan persetujuan atau tindak lanjut
            </CardDescription>
          </CardHeader>
          <CardContent>
            {actionItems.length === 0 ? (
              <Empty className="border-0 py-8">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CheckCircle2 />
                  </EmptyMedia>
                  <EmptyTitle className="text-sm">Semua beres!</EmptyTitle>
                  <EmptyDescription>
                    Tidak ada perizinan, pengajuan, atau pajak mendesak saat
                    ini.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="space-y-2.5">
                {actionItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3 transition-colors hover:border-primary/40 hover:bg-muted"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                          item.tone === 'destructive'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <item.icon className="size-4" />
                      </div>
                      <span className="line-clamp-2 text-sm font-medium text-foreground">
                        {item.title}
                      </span>
                    </div>
                    <Badge
                      variant="outline"
                      className={`shrink-0 tabular-nums ${
                        item.tone === 'destructive'
                          ? 'border-destructive/40 text-destructive'
                          : 'border-amber-500/40 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {item.count}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards */}
      <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="truncate text-base">Transaksi Terakhir</CardTitle>
            <Button variant="ghost" size="sm" asChild className="-mr-2 h-8 shrink-0 text-xs">
              <Link href="/dashboard/finance">
                Lihat Semua
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <Empty className="border-0 p-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Wallet />
                  </EmptyMedia>
                  <EmptyTitle className="text-sm">Belum ada transaksi</EmptyTitle>
                  <EmptyDescription>
                    Transaksi keuangan terbaru akan tampil di sini.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="space-y-3">
                {recentTransactions.map((trx) => (
                  <div
                    key={trx.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {trx.description ||
                          `Pengeluaran untuk ${trx.expense?.items[0]?.car?.name ?? 'armada'}`}
                      </p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {formatDate(trx.date)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-medium tabular-nums ${
                        trx.type === 'INCOME'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-destructive'
                      }`}
                    >
                      {trx.type === 'INCOME' ? '+' : '-'}
                      {formatRupiah(trx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <CardTitle className="truncate text-base">Status Armada</CardTitle>
              <Badge
                variant="outline"
                className="shrink-0 border-emerald-500/40 tabular-nums text-emerald-600 dark:text-emerald-400"
              >
                {availableCars} Tersedia
              </Badge>
            </div>
            <Button variant="ghost" size="sm" asChild className="-mr-2 h-8 shrink-0 text-xs">
              <Link href="/dashboard/cars">
                Lihat Semua
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {cars.length === 0 ? (
              <Empty className="border-0 p-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Car />
                  </EmptyMedia>
                  <EmptyTitle className="text-sm">Belum ada armada</EmptyTitle>
                  <EmptyDescription>
                    Tambahkan kendaraan operasional terlebih dahulu.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="space-y-3">
                {cars.slice(0, 3).map((car) => {
                  const statusLabel =
                    car.status === 'AVAILABLE'
                      ? 'Tersedia'
                      : car.status === 'IN_USE'
                        ? 'Digunakan'
                        : 'Perawatan';
                  const statusClass =
                    car.status === 'AVAILABLE'
                      ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                      : car.status === 'IN_USE'
                        ? 'border-amber-500/40 text-amber-600 dark:text-amber-400'
                        : 'border-destructive/40 text-destructive';
                  return (
                    <Link
                      key={car.id}
                      href={`/dashboard/cars/${car.id}`}
                      className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 p-3 transition-colors hover:bg-muted"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {car.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {car.licensePlate ?? '-'}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`shrink-0 ${statusClass}`}
                      >
                        {statusLabel}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <CardTitle className="truncate text-base">Pajak Mendatang</CardTitle>
              {upcomingTaxes.length > 0 && (
                <Badge
                  variant="outline"
                  className="shrink-0 border-destructive/40 tabular-nums text-destructive"
                >
                  {upcomingTaxes.length}
                </Badge>
              )}
            </div>
            <Button variant="ghost" size="sm" asChild className="-mr-2 h-8 shrink-0 text-xs">
              <Link href="/dashboard/tax">
                Lihat Semua
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingTaxes.length === 0 ? (
              <Empty className="border-0 p-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Receipt />
                  </EmptyMedia>
                  <EmptyTitle className="text-sm">
                    Tidak ada pajak mendatang
                  </EmptyTitle>
                  <EmptyDescription>
                    Semua pajak kendaraan aman dalam 30 hari ke depan.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="space-y-3">
                {upcomingTaxes.slice(0, 3).map((tax) => (
                  <div
                    key={tax.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {tax.car.name} ({tax.car.licensePlate ?? '-'})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tax.type === 'FIVE_YEAR'
                          ? 'STNK 5 Tahunan'
                          : 'Pajak Tahunan'}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-amber-600 dark:text-amber-400">
                      {formatDate(tax.dueDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
