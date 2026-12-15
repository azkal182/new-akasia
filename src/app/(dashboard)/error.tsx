'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 py-16">
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertTitle>Terjadi Kesalahan</AlertTitle>
        <AlertDescription>
          Halaman gagal dimuat. Silakan coba muat ulang atau kembali ke
          Dashboard.
        </AlertDescription>
      </Alert>
      <div className="flex items-center gap-2">
        <Button onClick={reset}>
          <RotateCcw className="size-4" />
          Coba Lagi
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">Kembali ke Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
