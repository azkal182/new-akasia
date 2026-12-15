'use client';

import Link from 'next/link';
import { type ColumnDef } from '@tanstack/react-table';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/data-table';
import { formatDate, formatRupiah } from '@/lib/utils';

export interface SpendingRow {
  id: string;
  title: string;
  createdAt: Date | string;
  createdByName: string;
  status: string;
  budget: number;
  totalReceipts: number;
  diff: number;
}

function getStatusLabel(status: string) {
  switch (status) {
    case 'DRAFT':
      return 'Draf';
    case 'FUNDED':
      return 'Didanai';
    case 'SPENDING':
      return 'Belanja';
    case 'NEEDS_REFUND':
      return 'Perlu Pengembalian';
    case 'NEEDS_REIMBURSE':
      return 'Perlu Penggantian';
    case 'SETTLED':
      return 'Selesai';
    default:
      return status;
  }
}

function getStatusClass(status: string) {
  switch (status) {
    case 'SETTLED':
      return 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400';
    case 'NEEDS_REFUND':
    case 'NEEDS_REIMBURSE':
      return 'border-amber-500/40 text-amber-600 dark:text-amber-400';
    default:
      return 'border-primary/40 text-primary';
  }
}

const columns: ColumnDef<SpendingRow>[] = [
  {
    accessorKey: 'title',
    header: 'Judul Anggaran',
    cell: ({ row }) => (
      <div>
        <Link
          href={`/spending/${row.original.id}`}
          className="font-medium text-foreground hover:underline"
        >
          {row.original.title}
        </Link>
        <p className="text-xs text-muted-foreground">
          {formatDate(row.original.createdAt)} • {row.original.createdByName}
        </p>
      </div>
    ),
  },
  {
    accessorKey: 'budget',
    header: () => <div className="text-right">Anggaran</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {formatRupiah(row.original.budget)}
      </div>
    ),
  },
  {
    accessorKey: 'totalReceipts',
    header: () => <div className="text-right">Total Nota</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {formatRupiah(row.original.totalReceipts)}
      </div>
    ),
  },
  {
    accessorKey: 'diff',
    header: () => <div className="text-right">Selisih</div>,
    cell: ({ row }) => (
      <div
        className={`text-right font-medium tabular-nums ${
          row.original.diff >= 0
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-destructive'
        }`}
      >
        {formatRupiah(row.original.diff)}
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    filterFn: 'equals',
    cell: ({ row }) => (
      <Badge variant="outline" className={getStatusClass(row.original.status)}>
        {getStatusLabel(row.original.status)}
      </Badge>
    ),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Detail</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/spending/${row.original.id}`}>
            Detail
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    ),
  },
];

export function SpendingTable({ data }: { data: SpendingRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Cari judul anggaran atau pembuat..."
      filterColumn="status"
      filterLabel="Semua Status"
      filterOptions={[
        { label: 'Draf', value: 'DRAFT' },
        { label: 'Didanai', value: 'FUNDED' },
        { label: 'Belanja', value: 'SPENDING' },
        { label: 'Perlu Pengembalian', value: 'NEEDS_REFUND' },
        { label: 'Perlu Penggantian', value: 'NEEDS_REIMBURSE' },
        { label: 'Selesai', value: 'SETTLED' },
      ]}
      emptyTitle="Belum ada anggaran"
      emptyDescription="Buat anggaran belanja baru untuk mulai mencatat pendanaan dan nota."
    />
  );
}
