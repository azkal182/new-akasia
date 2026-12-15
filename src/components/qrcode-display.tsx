'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Car } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface QRCodeDisplayProps {
  value: string;
  carName: string;
  licensePlate: string | null;
  size?: number;
  className?: string;
}

export function QRCodeDisplay({
  value,
  carName,
  licensePlate,
  size = 120,
  className,
}: QRCodeDisplayProps) {
  return (
    <Dialog>
      <Card
        className={cn(
          'w-full min-w-0 max-w-full overflow-hidden py-0',
          className,
        )}
      >
        <CardContent className="flex min-w-0 items-center gap-4 overflow-hidden p-4">
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label={`Perbesar QR Code ${carName}`}
              className="shrink-0 cursor-pointer rounded-lg border bg-white p-2 transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
            >
              <QRCodeSVG
                value={value}
                size={size}
                level="M"
                includeMargin={false}
              />
            </button>
          </DialogTrigger>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Car className="size-3.5 shrink-0" />
              Kendaraan
            </div>
            <p className="mt-1 truncate text-lg font-semibold text-foreground">
              {carName}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {licensePlate || '-'}
            </p>
            <p className="mt-2 truncate rounded bg-muted/60 px-2 py-1 font-mono text-xs text-muted-foreground">
              {value}
            </p>
            <DialogTrigger asChild>
              <button
                type="button"
                className="mt-1.5 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                Ketuk QR untuk memperbesar
              </button>
            </DialogTrigger>
          </div>
        </CardContent>
      </Card>

      <DialogContent className="sm:max-w-sm">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle>{carName}</DialogTitle>
          <DialogDescription>{licensePlate || '-'}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="w-full max-w-[280px] rounded-xl border bg-white p-5 shadow-xs">
            <QRCodeSVG
              value={value}
              size={240}
              level="M"
              includeMargin={false}
              className="h-auto w-full"
            />
          </div>
          <p className="w-full break-all rounded-md bg-muted px-3 py-2 text-center font-mono text-xs text-muted-foreground">
            {value}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
