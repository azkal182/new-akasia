import Link from 'next/link';
import { Plus, AlertTriangle, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getTaxes, getUpcomingTaxes } from '@/features/tax/actions';
import { TaxTable, type TaxRow } from '@/features/tax/components/tax-table';

export default async function TaxPage() {
  const [allTaxes, upcomingTaxes] = await Promise.all([
    getTaxes(),
    getUpcomingTaxes(30),
  ]);

  const pendingCount = allTaxes.filter((t) => !t.isPaid).length;
  const paidCount = allTaxes.filter((t) => t.isPaid).length;
  const now = new Date();

  const rows: TaxRow[] = allTaxes.map((tax) => {
    const isOverdue = !tax.isPaid && new Date(tax.dueDate) < now;
    const totalPaid = tax.payments.reduce((sum, p) => sum + p.amount, 0);
    return {
      id: tax.id,
      type: tax.type,
      dueDate: tax.dueDate,
      isPaid: tax.isPaid,
      carName: tax.car.name,
      licensePlate: tax.car.licensePlate,
      totalPaid,
      statusKey: tax.isPaid ? 'PAID' : isOverdue ? 'OVERDUE' : 'PENDING',
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Pajak Kendaraan
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola jadwal pajak tahunan dan STNK 5 tahunan
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/dashboard/tax/new">
            <Plus className="size-4" />
            Tambah Pajak
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
              Jatuh Tempo 30 Hari
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {upcomingTaxes.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Belum Dibayar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {pendingCount}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" />
              Sudah Dibayar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {paidCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tax Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Pajak</CardTitle>
        </CardHeader>
        <CardContent>
          <TaxTable data={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
