'use client';

import { type ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/data-table';
import { formatDate, formatRupiah } from '@/lib/utils';

export interface PengajuanRow {
  id: string;
  code: string;
  createdAt: Date | string;
  itemCount: number;
  totalEstimation: number;
  status: string;
}

const columns: ColumnDef<PengajuanRow>[] = [
  {
    accessorKey: 'code',
    header: 'Kode Pengajuan',
    cell: ({ row }) => (
      <span className="font-medium text-foreground">{row.original.code}</span>
    ),
  },
  {
    accessorKey: 'createdAt',
    header: 'Tanggal',
    cell: ({ row }) => (
      <span className="tabular-nums">{formatDate(row.original.createdAt)}</span>
    ),
  },
  {
    accessorKey: 'itemCount',
    header: () => <div className="text-right">Jumlah Item</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {row.original.itemCount} item
      </div>
    ),
  },
  {
    accessorKey: 'totalEstimation',
    header: () => <div className="text-right">Total Estimasi</div>,
    cell: ({ row }) => (
      <div className="text-right font-semibold tabular-nums text-foreground">
        {formatRupiah(row.original.totalEstimation)}
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    filterFn: 'equals',
    cell: ({ row }) => {
      const status = row.original.status;
      return (
        <Badge
          variant="outline"
          className={
            status === 'APPROVED'
              ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              : status === 'REJECTED'
                ? 'border-destructive/40 text-destructive'
                : 'border-amber-500/40 text-amber-600 dark:text-amber-400'
          }
        >
          {status === 'APPROVED'
            ? 'Disetujui'
            : status === 'REJECTED'
              ? 'Ditolak'
              : 'Menunggu'}
        </Badge>
      );
    },
  },
];

export function PengajuanTable({ data }: { data: PengajuanRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Cari kode pengajuan..."
      filterColumn="status"
      filterLabel="Semua Status"
      filterOptions={[
        { label: 'Menunggu', value: 'PENDING' },
        { label: 'Disetujui', value: 'APPROVED' },
        { label: 'Ditolak', value: 'REJECTED' },
      ]}
      emptyTitle="Belum ada pengajuan"
      emptyDescription="Buat pengajuan pembelian atau perbaikan armada baru."
    />
  );
}
