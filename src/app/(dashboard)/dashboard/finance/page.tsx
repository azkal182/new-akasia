import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Download,
  Upload,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  getTransactions,
  getBalance,
  getHijriMonthlyStats,
  getTransactionsByHijriMonth,
} from '@/features/finance/actions';
import { getCars } from '@/features/cars/actions';
import { getCurrentHijriDate } from '@/features/fuel/actions';
import { TransactionType } from '@/generated/prisma/enums';
import { TransactionActions } from '@/features/finance/components/transaction-actions';
import { auth } from '@/lib/auth';
import { can, type UserRole } from '@/lib/permissions';

type CarOption = {
  id: string;
  name: string;
  licensePlate: string | null;
};

export default async function FinancePage() {
  const session = await auth();
  const role = (session?.user?.role as UserRole) ?? 'USER';
  const showSummary = can.viewFinanceSummary(role);
  const showReports = can.viewReports(role);

  const hijri = await getCurrentHijriDate();
  const [
    transactions,
    balance,
    monthlyStats,
    hijriMonthlyReport,
    incomeTransactions,
    expenseTransactions,
    cars,
  ] = await Promise.all([
    getTransactions({ limit: 20 }),
    showSummary ? getBalance() : Promise.resolve(0),
    showSummary
      ? getHijriMonthlyStats(hijri.hijriYear, hijri.hijriMonth)
      : Promise.resolve({ totalIncome: 0, totalExpense: 0, net: 0 }),
    showSummary
      ? getTransactionsByHijriMonth(hijri.hijriYear, hijri.hijriMonth)
      : Promise.resolve({ stats: { previousMonthBalance: 0 } }),
    getTransactions({ type: TransactionType.INCOME, limit: 50 }),
    getTransactions({ type: TransactionType.EXPENSE, limit: 50 }),
    getCars(),
  ]);

  const carOptions: CarOption[] = cars.map((car) => ({
    id: car.id,
    name: car.name,
    licensePlate: car.licensePlate,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Keuangan
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola pemasukan dan pengeluaran operasional
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showReports && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/finance/report">
                <FileText className="size-4" />
                Laporan
              </Link>
            </Button>
          )}
          <Button size="sm" asChild>
            <Link href="/dashboard/finance/income">
              <Download className="size-4" />
              Pemasukan
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/finance/expense">
              <Upload className="size-4" />
              Pengeluaran
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards — hanya ADMIN */}
      {showSummary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-primary">
                Saldo Saat Ini
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="truncate text-2xl font-bold tabular-nums text-foreground">
                {formatRupiah(balance)}
              </div>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                Saldo bulan lalu: {formatRupiah(hijriMonthlyReport.stats.previousMonthBalance)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pemasukan Bulan Ini
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="truncate text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatRupiah(monthlyStats.totalIncome)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Bulan Hijriah berjalan
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pengeluaran Bulan Ini
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="truncate text-2xl font-bold tabular-nums text-destructive">
                {formatRupiah(monthlyStats.totalExpense)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Bulan Hijriah berjalan
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Selisih Bulan Ini
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`truncate text-2xl font-bold tabular-nums ${
                  monthlyStats.net >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-destructive'
                }`}
              >
                {monthlyStats.net >= 0 ? '+' : ''}
                {formatRupiah(monthlyStats.net)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Pemasukan dikurangi pengeluaran
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle>Transaksi Terakhir</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="recent" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="recent">Transaksi Terakhir</TabsTrigger>
              <TabsTrigger value="income">Pemasukan</TabsTrigger>
              <TabsTrigger value="expense">Pengeluaran</TabsTrigger>
            </TabsList>
            <TabsContent value="recent">
              <TransactionList
                transactions={transactions}
                cars={carOptions}
                emptyLabel="Belum ada transaksi"
              />
            </TabsContent>
            <TabsContent value="income">
              <TransactionList
                transactions={incomeTransactions}
                cars={carOptions}
                emptyLabel="Belum ada pemasukan"
              />
            </TabsContent>
            <TabsContent value="expense">
              <TransactionList
                transactions={expenseTransactions}
                cars={carOptions}
                emptyLabel="Belum ada pengeluaran"
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function TransactionList({
  transactions,
  cars,
  emptyLabel,
}: {
  transactions: Awaited<ReturnType<typeof getTransactions>>;
  cars: CarOption[];
  emptyLabel: string;
}) {
  if (transactions.length === 0) {
    return (
      <Empty className="border-0 py-8">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle className="text-base">{emptyLabel}</EmptyTitle>
          <EmptyDescription>
            Catat pemasukan atau pengeluaran untuk melihat riwayat transaksi.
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
                  : 'bg-destructive/10 text-destructive'
              }`}
            >
              {trx.type === 'INCOME' ? (
                <ArrowUpRight className="size-5" />
              ) : (
                <ArrowDownRight className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">
                {trx.description ||
                  `Service / sparepart ${trx.expense?.items[0]?.car?.name ?? ''}`}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatDate(trx.date)} • {trx.user?.name}
              </p>
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <div className="text-left sm:text-right">
              <p
                className={`font-semibold tabular-nums ${
                  trx.type === 'INCOME'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-destructive'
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
                    : trx.type === 'FUEL_PURCHASE'
                      ? 'border-amber-500/40 text-amber-600 dark:text-amber-400'
                      : 'border-destructive/40 text-destructive'
                }`}
              >
                {trx.type === 'INCOME'
                  ? 'Pemasukan'
                  : trx.type === 'FUEL_PURCHASE'
                    ? 'BBM'
                    : 'Pengeluaran'}
              </Badge>
            </div>
            <TransactionActions transaction={trx} cars={cars} />
          </div>
        </div>
      ))}
    </div>
  );
}
