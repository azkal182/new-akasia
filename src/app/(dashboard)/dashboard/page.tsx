import Link from 'next/link';
import { Car, Wallet, Fuel, FileText, ArrowRight, Receipt } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { DashboardDriverStatus } from '@/components/dashboard-driver-status';
import { formatDate, formatRupiah } from '@/lib/utils';
import { getBalance, getTransactions } from '@/features/finance/actions';
import { getCars } from '@/features/cars/actions';
import { getPengajuans } from '@/features/pengajuan/actions';
import { getUpcomingTaxes } from '@/features/tax/actions';
import { getCurrentHijriDate, getFuelMonthlyReport } from '@/features/fuel/actions';

export default async function DashboardPage() {
  const hijri = await getCurrentHijriDate();
  const [
    balance,
    cars,
    pengajuans,
    recentTransactions,
    upcomingTaxes,
    fuelReport,
  ] = await Promise.all([
    getBalance(),
    getCars(),
    getPengajuans(),
    getTransactions({ limit: 3 }),
    getUpcomingTaxes(30),
    getFuelMonthlyReport(hijri.hijriYear, hijri.hijriMonth),
  ]);

  const availableCars = cars.filter((car) => car.status === 'AVAILABLE').length;
  const inUseCars = cars.filter((car) => car.status === 'IN_USE').length;
  const pendingPengajuans = pengajuans.filter((p) => p.status === 'PENDING').length;

  const stats = [
    {
      title: 'Total Saldo',
      value: formatRupiah(balance),
      subtitle: 'Saldo bersih operasional',
      icon: Wallet,
      href: '/dashboard/finance',
    },
    {
      title: 'Jumlah Armada',
      value: String(cars.length),
      subtitle: `${availableCars} tersedia • ${inUseCars} digunakan`,
      icon: Car,
      href: '/dashboard/cars',
    },
    {
      title: 'Pengeluaran BBM',
      value: formatRupiah(fuelReport.totalExpense),
      subtitle: `${fuelReport.hijriMonth} ${fuelReport.hijriYear}H`,
      icon: Fuel,
      href: '/dashboard/fuel',
    },
    {
      title: 'Pengajuan Pending',
      value: String(pendingPengajuans),
      subtitle: `Total ${pengajuans.length} pengajuan`,
      icon: FileText,
      href: '/dashboard/pengajuan',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Ringkasan operasional armada dan keuangan</p>
      </div>

      {/* Driver Status Card */}
      <DashboardDriverStatus />

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                <div className="truncate text-2xl font-bold text-foreground">{stat.value}</div>
                <p className="mt-1 text-xs text-muted-foreground">{stat.subtitle}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Transaksi Terakhir</CardTitle>
            <Button variant="ghost" size="sm" asChild className="-mr-2 h-8 text-xs">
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
                  <EmptyDescription>Transaksi keuangan terbaru akan tampil di sini.</EmptyDescription>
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
                        {trx.description || `Pengeluaran untuk ${trx.expense?.items[0]?.car?.name ?? 'armada'}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(trx.date)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-medium ${
                        trx.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Status Armada</CardTitle>
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                {availableCars} Tersedia
              </Badge>
            </div>
            <Button variant="ghost" size="sm" asChild className="-mr-2 h-8 text-xs">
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
                  <EmptyDescription>Tambahkan kendaraan operasional terlebih dahulu.</EmptyDescription>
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
                        <p className="truncate text-sm font-medium text-foreground">{car.name}</p>
                        <p className="text-xs text-muted-foreground">{car.licensePlate ?? '-'}</p>
                      </div>
                      <Badge variant="outline" className={`shrink-0 ${statusClass}`}>
                        {statusLabel}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Pajak Mendatang</CardTitle>
              {upcomingTaxes.length > 0 && (
                <Badge variant="outline" className="border-destructive/40 text-destructive">
                  {upcomingTaxes.length}
                </Badge>
              )}
            </div>
            <Button variant="ghost" size="sm" asChild className="-mr-2 h-8 text-xs">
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
                  <EmptyTitle className="text-sm">Tidak ada pajak mendatang</EmptyTitle>
                  <EmptyDescription>Semua pajak kendaraan aman dalam 30 hari ke depan.</EmptyDescription>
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
                        {tax.type === 'FIVE_YEAR' ? 'STNK 5 Tahunan' : 'Pajak Tahunan'}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-amber-600 dark:text-amber-400">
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
