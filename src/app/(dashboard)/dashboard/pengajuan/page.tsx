import Link from 'next/link';
import { Plus, Clock, XCircle, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getPengajuans } from '@/features/pengajuan/actions';
import {
  PengajuanTable,
  type PengajuanRow,
} from '@/features/pengajuan/components/pengajuan-table';

export default async function PengajuanPage() {
  const pengajuans = await getPengajuans();

  const pendingCount = pengajuans.filter((p) => p.status === 'PENDING').length;
  const approvedCount = pengajuans.filter((p) => p.status === 'APPROVED').length;
  const rejectedCount = pengajuans.filter((p) => p.status === 'REJECTED').length;

  const rows: PengajuanRow[] = pengajuans.map((p) => ({
    id: p.id,
    code: `Pengajuan #${p.id.slice(-6).toUpperCase()}`,
    createdAt: p.createdAt,
    itemCount: p.items.length,
    totalEstimation: p.items.reduce((sum, item) => sum + item.estimation, 0),
    status: p.status,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Pengajuan
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola pengajuan pembelian dan perbaikan armada
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/dashboard/pengajuan/new">
            <Plus className="size-4" />
            Buat Pengajuan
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
              {pendingCount}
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
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <XCircle className="size-4 text-destructive" />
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

      {/* Pengajuan Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Pengajuan</CardTitle>
        </CardHeader>
        <CardContent>
          <PengajuanTable data={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
