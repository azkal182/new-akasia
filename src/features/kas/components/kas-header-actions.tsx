'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KasFormDialog } from './kas-form-dialog';
import { type KasTransactionTypeInput } from '@/features/kas/schemas/kas.schema';

interface KasHeaderActionsProps {
  showReports?: boolean;
}

export function KasHeaderActions({
  showReports = false,
}: KasHeaderActionsProps) {
  const [open, setOpen] = useState(false);
  const [defaultType, setDefaultType] =
    useState<KasTransactionTypeInput>('INCOME');

  function openDialog(type: KasTransactionTypeInput) {
    setDefaultType(type);
    setOpen(true);
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {showReports && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/kas/report">
              <FileText className="size-4" />
              Laporan &amp; PDF
            </Link>
          </Button>
        )}
        <Button size="sm" onClick={() => openDialog('INCOME')}>
          <ArrowDownLeft className="size-4" />
          Pemasukan Kas
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => openDialog('EXPENSE')}
        >
          <ArrowUpRight className="size-4" />
          Pengeluaran Kas
        </Button>
      </div>

      <KasFormDialog
        open={open}
        onOpenChange={setOpen}
        defaultType={defaultType}
      />
    </>
  );
}
