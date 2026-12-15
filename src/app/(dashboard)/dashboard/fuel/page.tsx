import { Suspense } from 'react';
import Link from 'next/link';
import { Plus, Fuel, ArrowUpRight, ClipboardList } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { formatRupiah, formatDate } from '@/lib/utils';
import {
  getFuelTransactions,
  getCurrentHijriDate,
  getFuelMonthlyReport,
} from '@/features/fuel/actions';
import { FuelTransactionActions } from '@/features/fuel/components/fuel-transaction-actions';
import { getCars } from '@/features/cars/actions';
import { auth } from '@/lib/auth';
import { can, type UserRole } from '@/lib/permissions';

type FuelTransaction = Awaited<ReturnType<typeof getFuelTransactions>>[number];

function FuelStatsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-28" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-7 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function FuelListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

async function FuelStats() {
  const hijri = await getCurrentHijriDate();
  const report = await getFuelMonthlyReport(hijri.hijriYear, hijri.hijriMonth);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <Card className="border-amber-500/40 bg-amber-500/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-amber-600 dark:text-amber-400">
            Saldo Bulan Lalu
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="truncate text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatRupiah(report.previousMonthBalance)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Saldo Saat Ini
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={`truncate text-xl font-bold ${
              report.currentBalance >= 0 ? 'text-foreground' : 'text-destructive'
            }`}
          >
            {formatRupiah(report.currentBalance)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Pemasukan Bulan Ini
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="truncate text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatRupiah(report.totalIncome)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Pengeluaran Bulan Ini
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="truncate text-xl font-bold text-destructive">
            {formatRupiah(report.totalExpense)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Net Bulan Ini
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={`truncate text-xl font-bold ${
              report.balance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-destructive'
            }`}
          >
            {formatRupiah(report.balance)}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function FuelTransactionsList() {
  const [transactions, cars] = await Promise.all([
    getFuelTransactions({ allTime: true, limit: 20 }),
    getCars(),
  ]);
  const [incomeTransactions, purchaseTransactions] = await Promise.all([
    getFuelTransactions({ allTime: true, type: 'INCOME', limit: 50 }),
    getFuelTransactions({ allTime: true, type: 'FUEL_PURCHASE', limit: 50 }),
  ]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaksi Terakhir</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="recent" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="recent">Transaksi Terakhir</TabsTrigger>
            <TabsTrigger value="income">Pemasukan</TabsTrigger>
            <TabsTrigger value="purchase">Pengeluaran/BBM</TabsTrigger>
          </TabsList>
          <TabsContent value="recent">
            <FuelTransactionList
              transactions={transactions}
              cars={cars}
              emptyLabel="Belum ada transaksi BBM"
            />
          </TabsContent>
          <TabsContent value="income">
            <FuelTransactionList
              transactions={incomeTransactions}
              cars={cars}
              emptyLabel="Belum ada pemasukan BBM"
            />
          </TabsContent>
          <TabsContent value="purchase">
            <FuelTransactionList
              transactions={purchaseTransactions}
              cars={cars}
              emptyLabel="Belum ada pembelian BBM"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function FuelTransactionList({
  transactions,
  cars,
  emptyLabel,
}: {
  transactions: FuelTransaction[];
  cars: Awaited<ReturnType<typeof getCars>>;
  emptyLabel: string;
}) {
  if (transactions.length === 0) {
    return (
      <Empty className="border-0 py-8">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Fuel />
          </EmptyMedia>
          <EmptyTitle className="text-base">{emptyLabel}</EmptyTitle>
          <EmptyDescription>
            Riwayat pemasukan dan pengisian bahan bakar akan muncul di sini.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-3">
      {transactions.map((trx) => (
        <div
          key={trx.id}
          className="flex flex-col gap-3 rounded-lg bg-muted/60 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4"
        >
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <div
              className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                trx.type === 'INCOME'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {trx.type === 'INCOME' ? (
                <ArrowUpRight className="size-5" />
              ) : (
                <Fuel className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">{trx.description}</p>
              <p className="text-sm text-muted-foreground">
                {formatDate(trx.date)} • {trx.user?.name}
              </p>
              {trx.fuelPurchase && (
                <p className="truncate text-xs text-muted-foreground">
                  {trx.fuelPurchase.car?.name}
                  {trx.fuelPurchase.notes ? ` • ${trx.fuelPurchase.notes}` : ''}
                </p>
              )}
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <div className="text-left sm:text-right">
              <p
                className={`font-semibold ${
                  trx.type === 'INCOME'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {trx.type === 'INCOME' ? '+' : '-'}
                {formatRupiah(trx.amount)}
              </p>
              <Badge
                variant="outline"
                className={`text-xs ${
                  trx.type === 'INCOME'
                    ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                    : 'border-amber-500/40 text-amber-600 dark:text-amber-400'
                }`}
              >
                {trx.type === 'INCOME' ? 'Pemasukan' : 'BBM'}
              </Badge>
            </div>
            <FuelTransactionActions transaction={trx} cars={cars} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function FuelPage() {
  const session = await auth();
  const role = (session?.user?.role as UserRole) ?? 'USER';
  const showSummary = can.viewFuelSummary(role);
  const showReports = can.viewReports(role);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Bahan Bakar
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola cashflow BBM (kalender Hijriah)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showReports && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/fuel/report">
                <ClipboardList className="size-4" />
                Laporan
              </Link>
            </Button>
          )}
          <Button size="sm" asChild>
            <Link href="/dashboard/fuel/income">
              <Plus className="size-4" />
              Pemasukan
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/fuel/purchase">
              <Fuel className="size-4" />
              Isi BBM
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats — hanya ADMIN */}
      {showSummary && (
        <Suspense fallback={<FuelStatsSkeleton />}>
          <FuelStats />
        </Suspense>
      )}

      {/* Transactions */}
      <Suspense fallback={<FuelListSkeleton />}>
        <FuelTransactionsList />
      </Suspense>
    </div>
  );
}
