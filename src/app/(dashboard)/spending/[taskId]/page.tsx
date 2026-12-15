import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Wallet, CheckCircle2, Receipt, Paperclip } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { formatDate, formatRupiah } from '@/lib/utils';
import { getSpendingTaskById } from '@/features/spending/actions';
import { FundingForm } from '@/features/spending/components/funding-form';
import { ReceiptForm } from '@/features/spending/components/receipt-form';
import { SettlementActions } from '@/features/spending/components/settlement-actions';
import { CashbackForm } from '@/features/spending/components/cashback-form';

interface SpendingTaskDetailPageProps {
  params: Promise<{ taskId: string }>;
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

export default async function SpendingTaskDetailPage({ params }: SpendingTaskDetailPageProps) {
  const { taskId } = await params;
  const data = await getSpendingTaskById(taskId);

  if (!data) {
    notFound();
  }

  const { task, summary } = data;
  const rawPercent =
    summary.budget > 0 ? Math.round((summary.totalReceipts / summary.budget) * 100) : 0;
  const clampedPercent = Math.min(100, Math.max(0, rawPercent));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/spending" aria-label="Kembali ke daftar anggaran">
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {task.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              Dibuat {formatDate(task.createdAt)} • {task.createdBy?.name}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-primary/40 text-primary">
            {getStatusLabel(task.status)}
          </Badge>
          {summary.isLocked && (
            <Badge
              variant="outline"
              className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
            >
              <CheckCircle2 className="mr-1 size-3" />
              Terkunci
            </Badge>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href="/spending/wallet">
              <Wallet className="size-4" />
              Dompet
            </Link>
          </Button>
        </div>
      </div>

      {/* Ringkasan + Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Anggaran</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm text-muted-foreground">Anggaran</p>
              <p className="text-lg font-semibold text-foreground">
                {formatRupiah(summary.budget)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Nota</p>
              <p className="text-lg font-semibold text-foreground">
                {formatRupiah(summary.totalReceipts)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Selisih</p>
              <p
                className={`text-lg font-semibold ${
                  summary.diff >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-destructive'
                }`}
              >
                {formatRupiah(summary.diff)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status Penyelesaian</p>
              <p className="text-lg font-semibold text-foreground">
                {summary.refundDue > 0
                  ? `Pengembalian ${formatRupiah(summary.refundDue)}`
                  : summary.reimburseDue > 0
                    ? `Penggantian ${formatRupiah(summary.reimburseDue)}`
                    : 'Tidak ada'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Serapan Anggaran</span>
              <span
                className={
                  rawPercent > 100
                    ? 'font-medium text-destructive'
                    : 'font-medium text-foreground'
                }
              >
                {rawPercent}%
              </span>
            </div>
            <Progress value={clampedPercent} />
          </div>
        </CardContent>
      </Card>

      {/* Tabs: Nota, Pendanaan, Penyelesaian */}
      <Tabs defaultValue="receipts" className="w-full">
        <TabsList>
          <TabsTrigger value="receipts">
            Nota ({task.receipts.length})
          </TabsTrigger>
          <TabsTrigger value="funding">Pendanaan</TabsTrigger>
          <TabsTrigger value="settlement">Penyelesaian</TabsTrigger>
        </TabsList>

        <TabsContent value="receipts" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Daftar Nota & Pengembalian</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {task.receipts.length === 0 ? (
                <Empty className="border-0 py-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Receipt />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">Belum ada nota</EmptyTitle>
                    <EmptyDescription>
                      Tambahkan nota belanja menggunakan formulir di bawah ini.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="space-y-3">
                  {task.receipts.map((receipt) => (
                    <div
                      key={receipt.id}
                      className="rounded-lg border bg-muted/40 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-foreground">
                            {receipt.vendor || 'Nota'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {receipt.receiptDate
                              ? formatDate(receipt.receiptDate)
                              : 'Tanggal tidak tersedia'}
                          </p>
                        </div>
                        <p className="font-semibold text-foreground">
                          {formatRupiah(receipt.totalAmount)}
                        </p>
                      </div>

                      {receipt.items.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {receipt.items.map((item) => (
                            <li key={item.id}>
                              {item.description} • {item.quantity} x{' '}
                              {formatRupiah(item.unitPrice)}
                            </li>
                          ))}
                        </ul>
                      )}

                      {receipt.attachments.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {receipt.attachments.map((attachment) => (
                            <Button
                              key={attachment.id}
                              variant="link"
                              size="sm"
                              asChild
                              className="h-auto p-0 text-xs"
                            >
                              <Link
                                href={attachment.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Paperclip className="size-3" />
                                Lihat Lampiran
                              </Link>
                            </Button>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 border-t pt-3">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Pengembalian Dana / Cashback
                        </p>
                        {receipt.cashbacks.length === 0 ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Belum ada pengembalian.
                          </p>
                        ) : (
                          <div className="mt-2 space-y-2">
                            {receipt.cashbacks.map((cashback) => (
                              <div
                                key={cashback.id}
                                className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2"
                              >
                                <div>
                                  <p className="text-xs font-medium text-foreground">
                                    {cashback.vendor || 'Pengembalian'}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">
                                    {formatDate(cashback.occurredAt)}
                                  </p>
                                </div>
                                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                  {formatRupiah(cashback.amount)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="mt-3">
                          <CashbackForm
                            receiptId={receipt.id}
                            isLocked={summary.isLocked}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <ReceiptForm taskId={task.id} isLocked={summary.isLocked} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="funding" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Pendanaan</CardTitle>
            </CardHeader>
            <CardContent>
              <FundingForm
                taskId={task.id}
                funding={task.funding}
                isLocked={summary.isLocked}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settlement" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Penyelesaian</CardTitle>
            </CardHeader>
            <CardContent>
              <SettlementActions
                taskId={task.id}
                refundDue={summary.refundDue}
                reimburseDue={summary.reimburseDue}
                isLocked={summary.isLocked}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
