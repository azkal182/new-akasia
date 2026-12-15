import Link from 'next/link';
import { FileText, Plus, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getSpendingTasks } from '@/features/spending/actions';
import {
  SpendingTable,
  type SpendingRow,
} from '@/features/spending/components/spending-table';

export default async function SpendingTasksPage() {
  const tasks = await getSpendingTasks();

  const rows: SpendingRow[] = tasks.map((task) => ({
    id: task.id,
    title: task.title,
    createdAt: task.createdAt,
    createdByName: task.createdBy?.name ?? '-',
    status: task.status,
    budget: task.summary.budget,
    totalReceipts: task.summary.totalReceipts,
    diff: task.summary.diff,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Anggaran Belanja
          </h1>
          <p className="text-sm text-muted-foreground">
            Pendataan pembelanjaan berbasis anggaran
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/spending/report">
              <FileText className="size-4" />
              Laporan
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/spending/wallet">
              <Wallet className="size-4" />
              Dompet
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/spending/new">
              <Plus className="size-4" />
              Anggaran Baru
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Anggaran</CardTitle>
        </CardHeader>
        <CardContent>
          <SpendingTable data={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
