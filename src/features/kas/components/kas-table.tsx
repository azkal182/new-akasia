'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { type ColumnDef } from '@tanstack/react-table';
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileImage,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataTable } from '@/components/data-table';
import { formatDate, formatRupiah } from '@/lib/utils';
import { normalizeStorageUrl } from '@/lib/normalize-storage-url';
import { deleteKasTransaction } from '@/features/kas/actions';
import {
  KasFormDialog,
  type EditableKasTransaction,
} from './kas-form-dialog';

export interface KasRow {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  description: string;
  date: Date | string;
  notes: string | null;
  attachmentUrl: string | null;
  userName: string;
}

export function KasTable({ data }: { data: KasRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<EditableKasTransaction | null>(null);
  const [deleting, setDeleting] = useState<KasRow | null>(null);
  const [preview, setPreview] = useState<{
    url: string;
    title: string;
    date: Date | string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteKasTransaction(deleting.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success('Transaksi kas berhasil dihapus');
      setDeleting(null);
      router.refresh();
    } catch {
      toast.error('Gagal menghapus transaksi kas');
    } finally {
      setIsDeleting(false);
    }
  }

  const columns: ColumnDef<KasRow>[] = [
    {
      accessorKey: 'description',
      header: 'Keterangan',
      cell: ({ row }) => {
        const item = row.original;
        const isIncome = item.type === 'INCOME';
        return (
          <div className="flex min-w-[200px] items-start gap-3">
            <div
              className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
                isIncome
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-destructive/10 text-destructive'
              }`}
            >
              {isIncome ? (
                <ArrowDownLeft className="size-4" />
              ) : (
                <ArrowUpRight className="size-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-foreground">{item.description}</p>
              {item.notes && (
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {item.notes}
                </p>
              )}
              <p className="text-xs text-muted-foreground sm:hidden">
                {formatDate(item.date)} • {item.userName}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'date',
      header: 'Tanggal',
      cell: ({ row }) => (
        <span className="whitespace-nowrap tabular-nums text-muted-foreground">
          {formatDate(row.original.date)}
        </span>
      ),
    },
    {
      accessorKey: 'userName',
      header: 'Dicatat Oleh',
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.userName}</span>
      ),
    },
    {
      accessorKey: 'type',
      header: 'Jenis',
      filterFn: 'equals',
      cell: ({ row }) => {
        const isIncome = row.original.type === 'INCOME';
        return (
          <Badge
            variant="outline"
            className={
              isIncome
                ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                : 'border-destructive/40 text-destructive'
            }
          >
            {isIncome ? 'Pemasukan' : 'Pengeluaran'}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'amount',
      header: () => <div className="text-right">Nominal</div>,
      cell: ({ row }) => {
        const isIncome = row.original.type === 'INCOME';
        return (
          <div
            className={`whitespace-nowrap text-right font-semibold tabular-nums ${
              isIncome
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-destructive'
            }`}
          >
            {isIncome ? '+' : '-'}
            {formatRupiah(row.original.amount)}
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Aksi</span>,
      cell: ({ row }) => {
        const item = row.original;
        const normalizedUrl = item.attachmentUrl
          ? normalizeStorageUrl(item.attachmentUrl)
          : null;

        return (
          <div className="flex items-center justify-end gap-1">
            {normalizedUrl && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Lihat bukti/nota"
                className="text-muted-foreground hover:text-foreground"
                onClick={() =>
                  setPreview({
                    url: normalizedUrl,
                    title: item.description,
                    date: item.date,
                  })
                }
              >
                <FileImage className="size-4" />
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Aksi untuk ${item.description}`}
                  className="text-muted-foreground"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {normalizedUrl && (
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() =>
                      setPreview({
                        url: normalizedUrl,
                        title: item.description,
                        date: item.date,
                      })
                    }
                  >
                    <FileImage className="size-4" />
                    Lihat Bukti
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() =>
                    setEditing({
                      id: item.id,
                      type: item.type,
                      amount: item.amount,
                      description: item.description,
                      date: item.date,
                      notes: item.notes,
                      attachmentUrl: item.attachmentUrl,
                    })
                  }
                >
                  <Pencil className="size-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  className="cursor-pointer"
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 className="size-4" />
                  Hapus
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        searchPlaceholder="Cari keterangan, catatan, atau pencatat..."
        filterColumn="type"
        filterLabel="Semua Jenis"
        filterOptions={[
          { label: 'Pemasukan', value: 'INCOME' },
          { label: 'Pengeluaran', value: 'EXPENSE' },
        ]}
        emptyTitle="Belum ada transaksi kas"
        emptyDescription="Catat pemasukan atau pengeluaran kas untuk mulai melacak saldo kas."
      />

      {/* Edit Dialog */}
      <KasFormDialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        transaction={editing}
      />

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Transaksi Kas?</AlertDialogTitle>
            <AlertDialogDescription>
              Transaksi{' '}
              <span className="font-medium text-foreground">
                {deleting?.description}
              </span>{' '}
              senilai{' '}
              <span className="font-medium tabular-nums text-foreground">
                {deleting ? formatRupiah(deleting.amount) : '-'}
              </span>{' '}
              akan dihapus dari catatan kas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Attachment Preview Dialog */}
      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{preview?.title}</DialogTitle>
            <DialogDescription>
              {preview ? formatDate(preview.date) : ''}
            </DialogDescription>
          </DialogHeader>
          {preview && (
            <div className="overflow-hidden rounded-lg border bg-muted/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.url}
                alt={preview.title}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
