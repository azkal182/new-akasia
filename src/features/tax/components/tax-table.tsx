'use client';

import { type ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/data-table';
import { formatDate, formatRupiah } from '@/lib/utils';
import { TaxPaymentButton } from '@/features/tax/components/tax-payment-button';

export interface TaxRow {
  id: string;
  type: 'ANNUAL' | 'FIVE_YEAR';
  dueDate: Date | string;
  isPaid: boolean;
  carName: string;
  licensePlate: string | null;
  totalPaid: number;
  statusKey: 'PAID' | 'OVERDUE' | 'PENDING';
}

const columns: ColumnDef<TaxRow>[] = [
  {
    accessorKey: 'carName',
    header: 'Armada',
    cell: ({ row }) => (
      <div>
        <p className="font-medium text-foreground">{row.original.carName}</p>
        <p className="text-xs text-muted-foreground">
          {row.original.licensePlate ?? '-'}
        </p>
      </div>
    ),
  },
  {
    accessorKey: 'type',
    header: 'Jenis Pajak',
    cell: ({ row }) =>
      row.original.type === 'FIVE_YEAR' ? 'STNK 5 Tahunan' : 'Pajak Tahunan',
  },
  {
    accessorKey: 'dueDate',
    header: 'Jatuh Tempo',
    cell: ({ row }) => (
      <span className="tabular-nums">{formatDate(row.original.dueDate)}</span>
    ),
  },
  {
    accessorKey: 'totalPaid',
    header: () => <div className="text-right">Dibayar</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {row.original.totalPaid > 0 ? (
          <span className="font-medium text-emerald-600 dark:text-emerald-400">
            {formatRupiah(row.original.totalPaid)}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'statusKey',
    header: 'Status',
    filterFn: 'equals',
    cell: ({ row }) => {
      const { statusKey } = row.original;
      return (
        <Badge
          variant="outline"
          className={
            statusKey === 'PAID'
              ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              : statusKey === 'OVERDUE'
                ? 'border-destructive/40 text-destructive'
                : 'border-amber-500/40 text-amber-600 dark:text-amber-400'
          }
        >
          {statusKey === 'PAID'
            ? 'Lunas'
            : statusKey === 'OVERDUE'
              ? 'Terlambat'
              : 'Menunggu'}
        </Badge>
      );
    },
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Aksi</span>,
    cell: ({ row }) =>
      !row.original.isPaid ? (
        <div className="flex justify-end">
          <TaxPaymentButton
            taxId={row.original.id}
            taxType={row.original.type}
            carLabel={`${row.original.carName} • ${row.original.licensePlate ?? '-'}`}
            dueDate={new Date(row.original.dueDate)}
          />
        </div>
      ) : null,
  },
];

export function TaxTable({ data }: { data: TaxRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Cari armada atau plat nomor..."
      filterColumn="statusKey"
      filterLabel="Semua Status"
      filterOptions={[
        { label: 'Menunggu', value: 'PENDING' },
        { label: 'Terlambat', value: 'OVERDUE' },
        { label: 'Lunas', value: 'PAID' },
      ]}
      emptyTitle="Belum ada data pajak"
      emptyDescription="Tambahkan jadwal pajak kendaraan untuk mulai memantau jatuh tempo."
    />
  );
}
