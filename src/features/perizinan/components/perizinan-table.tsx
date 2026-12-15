'use client';

import { type ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/data-table';
import { formatDate } from '@/lib/utils';
import PerizinanActions from '@/features/perizinan/components/perizinan-actions';

export interface PerizinanRow {
  id: string;
  name: string;
  destination: string;
  purpose: string;
  numberOfPassengers: number;
  estimation: number;
  date: Date | string;
  carName: string;
  status: string;
}

const columns: ColumnDef<PerizinanRow>[] = [
  {
    accessorKey: 'name',
    header: 'Pemohon',
    cell: ({ row }) => (
      <div>
        <p className="font-medium text-foreground">{row.original.name}</p>
        <p className="text-xs text-muted-foreground">
          {row.original.purpose} • {row.original.numberOfPassengers} penumpang
        </p>
      </div>
    ),
  },
  {
    accessorKey: 'carName',
    header: 'Armada',
  },
  {
    accessorKey: 'destination',
    header: 'Tujuan',
  },
  {
    accessorKey: 'date',
    header: 'Tanggal & Estimasi',
    cell: ({ row }) => (
      <div className="tabular-nums">
        <p>{formatDate(row.original.date)}</p>
        <p className="text-xs text-muted-foreground">
          Est. {row.original.estimation} hari
        </p>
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
  {
    id: 'actions',
    header: () => <span className="sr-only">Aksi</span>,
    cell: ({ row }) =>
      row.original.status === 'PENDING' ? (
        <div className="flex justify-end">
          <PerizinanActions
            perizinanId={row.original.id}
            status={row.original.status}
          />
        </div>
      ) : null,
  },
];

export function PerizinanTable({ data }: { data: PerizinanRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Cari pemohon, tujuan, atau armada..."
      filterColumn="status"
      filterLabel="Semua Status"
      filterOptions={[
        { label: 'Menunggu', value: 'PENDING' },
        { label: 'Disetujui', value: 'APPROVED' },
        { label: 'Ditolak', value: 'REJECTED' },
      ]}
      emptyTitle="Belum ada data perizinan"
      emptyDescription="Buat perizinan baru atau bagikan link formulir publik."
    />
  );
}
