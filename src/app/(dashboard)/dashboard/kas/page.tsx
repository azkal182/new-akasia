import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/utils';
import { auth } from '@/lib/auth';
import { can, type UserRole } from '@/lib/permissions';
import { getKasSummary, getKasTransactions } from '@/features/kas/actions';
import {
  getCurrentNationalYearMonth,
  getNationalMonthLabel,
} from '@/features/kas/utils';
import { KasHeaderActions } from '@/features/kas/components/kas-header-actions';
import { KasTable, type KasRow } from '@/features/kas/components/kas-table';

export default async function KasPage() {
  const session = await auth();
  const role = (session?.user?.role as UserRole) ?? 'USER';

  if (!can.inputKas(role)) {
    redirect('/dashboard');
  }

  const showSummary = can.viewKasSummary(role);
  const showReports = can.viewReports(role);
  const { year, month } = getCurrentNationalYearMonth();
  const currentMonthLabel = `${getNationalMonthLabel(month)} ${year}`;

  const [transactions, summary] = await Promise.all([
    getKasTransactions({ limit: 200 }),
    showSummary
      ? getKasSummary(year, month)
      : Promise.resolve({
          currentBalance: 0,
          previousMonthBalance: 0,
          monthlyIncome: 0,
          monthlyExpense: 0,
          monthlyNet: 0,
        }),
  ]);

  const rows: KasRow[] = transactions.map((trx) => ({
    id: trx.id,
    type: trx.type,
    amount: trx.amount,
    description: trx.description,
    date: trx.date,
    notes: trx.notes,
    attachmentUrl: trx.attachmentUrl,
    userName: trx.user?.name ?? '-',
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Kas
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola pemasukan dan pengeluaran kas terpisah (kalender nasional)
          </p>
        </div>
        <KasHeaderActions showReports={showReports} />
      </div>

      {/* Stats Cards — hanya ADMIN */}
      {showSummary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-primary">
                Saldo Kas Saat Ini
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`truncate text-2xl font-bold tabular-nums ${
                  summary.currentBalance >= 0
                    ? 'text-foreground'
                    : 'text-destructive'
                }`}
              >
                {formatRupiah(summary.currentBalance)}
              </div>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                Saldo bulan lalu: {formatRupiah(summary.previousMonthBalance)}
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
                {formatRupiah(summary.monthlyIncome)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {currentMonthLabel}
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
                {formatRupiah(summary.monthlyExpense)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {currentMonthLabel}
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
                  summary.monthlyNet >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-destructive'
                }`}
              >
                {summary.monthlyNet >= 0 ? '+' : ''}
                {formatRupiah(summary.monthlyNet)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Pemasukan dikurangi pengeluaran kas
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Kas Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Transaksi Kas</CardTitle>
        </CardHeader>
        <CardContent>
          <KasTable data={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
