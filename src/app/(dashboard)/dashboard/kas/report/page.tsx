'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  FileImage,
  FileText,
  Filter,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { formatDateOnly, formatRupiah } from '@/lib/utils';
import { normalizeStorageUrl } from '@/lib/normalize-storage-url';
import { getKasReportByMonth } from '@/features/kas/actions';
import {
  getCurrentNationalYearMonth,
  getNationalMonthLabel,
  NATIONAL_MONTHS,
} from '@/features/kas/utils';

type KasReportTransaction = Awaited<
  ReturnType<typeof getKasReportByMonth>
>['transactions'][number];

export default function KasReportPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const current = getCurrentNationalYearMonth();

  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.replace('/dashboard/kas');
    }
  }, [session, status, router]);

  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(current.month);
  const [transactions, setTransactions] = useState<KasReportTransaction[]>([]);
  const [stats, setStats] = useState({
    openingBalance: 0,
    previousMonthBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    net: 0,
    closingBalance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [preview, setPreview] = useState<{
    url: string;
    label: string;
  } | null>(null);

  const years = Array.from({ length: 7 }, (_, i) => current.year - 4 + i);
  const canLoadData =
    status === 'authenticated' && session?.user?.role === 'ADMIN';

  const loadData = useCallback(async () => {
    if (!canLoadData) return;
    setLoading(true);
    try {
      const result = await getKasReportByMonth(year, month);
      setTransactions(result.transactions);
      setStats(result.stats);
    } finally {
      setLoading(false);
    }
  }, [canLoadData, year, month]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleDownloadPdf() {
    setGenerating(true);
    try {
      const params = new URLSearchParams({
        year: String(year),
        month: String(month),
      });
      const response = await fetch(`/api/reports/kas?${params.toString()}`);
      if (!response.ok) {
        toast.error('Gagal membuat laporan PDF kas');
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Laporan-Kas-${getNationalMonthLabel(month)}-${year}.pdf`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
    } catch {
      toast.error('Terjadi kesalahan saat mengunduh PDF');
    } finally {
      setGenerating(false);
    }
  }

  if (
    status === 'loading' ||
    (status === 'authenticated' && session?.user?.role !== 'ADMIN')
  ) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  const periodLabel = `${getNationalMonthLabel(month)} ${year}`;

  let runningBalance = stats.openingBalance;
  const rowsWithBalance = transactions.map((trx) => {
    runningBalance += trx.type === 'INCOME' ? trx.amount : -trx.amount;
    return {
      ...trx,
      runningBalance,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/kas" aria-label="Kembali ke Kas">
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Laporan Kas
            </h1>
            <p className="text-sm text-muted-foreground">{periodLabel}</p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={handleDownloadPdf}
          disabled={generating}
        >
          {generating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Menyiapkan PDF...
            </>
          ) : (
            <>
              <Download className="size-4" />
              Download PDF
            </>
          )}
        </Button>
      </div>

      {/* Filter Bulan & Tahun Nasional */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="size-4 text-primary" />
            Periode Laporan (Kalender Nasional)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 md:max-w-md">
            <div className="space-y-2">
              <Label htmlFor="kas-report-month">Bulan</Label>
              <Select
                value={String(month)}
                onValueChange={(value) => setMonth(Number(value))}
              >
                <SelectTrigger id="kas-report-month" className="w-full">
                  <SelectValue placeholder="Pilih bulan" />
                </SelectTrigger>
                <SelectContent>
                  {NATIONAL_MONTHS.map((m) => (
                    <SelectItem key={m.value} value={String(m.value)}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="kas-report-year">Tahun</Label>
              <Select
                value={String(year)}
                onValueChange={(value) => setYear(Number(value))}
              >
                <SelectTrigger id="kas-report-year" className="w-full">
                  <SelectValue placeholder="Pilih tahun" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-primary">
              Saldo Akhir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`truncate text-2xl font-bold tabular-nums ${
                stats.closingBalance >= 0
                  ? 'text-foreground'
                  : 'text-destructive'
              }`}
            >
              {formatRupiah(stats.closingBalance)}
            </div>
            <p className="mt-1 text-xs tabular-nums text-muted-foreground">
              Saldo awal: {formatRupiah(stats.openingBalance)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pemasukan Kas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="truncate text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatRupiah(stats.totalIncome)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{periodLabel}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pengeluaran Kas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="truncate text-2xl font-bold tabular-nums text-destructive">
              {formatRupiah(stats.totalExpense)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{periodLabel}</p>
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
                stats.net >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-destructive'
              }`}
            >
              {stats.net >= 0 ? '+' : ''}
              {formatRupiah(stats.net)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {transactions.length} transaksi tercatat
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            Rincian Transaksi Kas — {periodLabel}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : rowsWithBalance.length === 0 ? (
            <Empty className="border-0 py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileText />
                </EmptyMedia>
                <EmptyTitle className="text-base">
                  Belum ada transaksi kas di {periodLabel}
                </EmptyTitle>
                <EmptyDescription>
                  Pilih bulan lain atau tambahkan transaksi kas baru.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead className="text-right">Masuk</TableHead>
                    <TableHead className="text-right">Keluar</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                    <TableHead className="text-right">Bukti</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="bg-muted/40">
                    <TableCell className="tabular-nums text-muted-foreground">
                      01-{String(month).padStart(2, '0')}-{year}
                    </TableCell>
                    <TableCell className="font-medium">Saldo Awal</TableCell>
                    <TableCell>-</TableCell>
                    <TableCell className="text-right tabular-nums">-</TableCell>
                    <TableCell className="text-right tabular-nums">-</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatRupiah(stats.openingBalance)}
                    </TableCell>
                    <TableCell className="text-right">-</TableCell>
                  </TableRow>

                  {rowsWithBalance.map((trx) => {
                    const isIncome = trx.type === 'INCOME';
                    const normalizedUrl = trx.attachmentUrl
                      ? normalizeStorageUrl(trx.attachmentUrl)
                      : null;

                    return (
                      <TableRow key={trx.id}>
                        <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                          {formatDateOnly(trx.date)}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">
                            {trx.description}
                          </p>
                          {trx.notes && (
                            <p className="text-xs text-muted-foreground">
                              {trx.notes}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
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
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                          {isIncome ? formatRupiah(trx.amount) : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-destructive">
                          {!isIncome ? formatRupiah(trx.amount) : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                          {formatRupiah(trx.runningBalance)}
                        </TableCell>
                        <TableCell className="text-right">
                          {normalizedUrl ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Lihat bukti"
                              onClick={() =>
                                setPreview({
                                  url: normalizedUrl,
                                  label: trx.description,
                                })
                              }
                            >
                              <FileImage className="size-4" />
                            </Button>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  <TableRow className="bg-muted/60 font-semibold">
                    <TableCell colSpan={3}>Total {periodLabel}</TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(stats.totalIncome)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums text-destructive">
                      {formatRupiah(stats.totalExpense)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatRupiah(stats.closingBalance)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attachment preview */}
      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{preview?.label}</DialogTitle>
            <DialogDescription>Lampiran bukti transaksi kas</DialogDescription>
          </DialogHeader>
          {preview && (
            <div className="overflow-hidden rounded-lg border bg-muted/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.url}
                alt={preview.label}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
