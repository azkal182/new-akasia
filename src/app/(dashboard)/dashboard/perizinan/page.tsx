import Link from 'next/link';
import { Plus, CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getPerizinans, getPendingPerizinans } from '@/features/perizinan/actions';
import TokenGenerator from '@/features/perizinan/components/token-generator';
import {
  PerizinanTable,
  type PerizinanRow,
} from '@/features/perizinan/components/perizinan-table';

export default async function PerizinanPage() {
  const [allPerizinans, pendingPerizinans] = await Promise.all([
    getPerizinans(),
    getPendingPerizinans(),
  ]);

  const approvedCount = allPerizinans.filter((p) => p.status === 'APPROVED').length;
  const rejectedCount = allPerizinans.filter((p) => p.status === 'REJECTED').length;

  const rows: PerizinanRow[] = allPerizinans.map((p) => ({
    id: p.id,
    name: p.name,
    destination: p.destination,
    purpose: p.purpose,
    numberOfPassengers: p.numberOfPassengers,
    estimation: p.estimation,
    date: p.date,
    carName: p.car.name,
    status: p.status,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Perizinan
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola izin penggunaan kendaraan
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/dashboard/perizinan/new">
            <Plus className="size-4" />
            Buat Perizinan
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Clock className="size-4 text-amber-600 dark:text-amber-400" />
              Menunggu Persetujuan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {pendingPerizinans.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" />
              Disetujui
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {approvedCount}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ditolak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {rejectedCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Token Generator */}
      <TokenGenerator />

      {/* Perizinan Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Perizinan</CardTitle>
        </CardHeader>
        <CardContent>
          <PerizinanTable data={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
