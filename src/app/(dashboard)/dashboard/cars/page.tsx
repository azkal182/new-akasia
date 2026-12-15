import Link from 'next/link';
import { Plus, Car, Fuel, FileText, MoreHorizontal, ClipboardList } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { getCars } from '@/features/cars/actions';
import { UsageCountdown } from '@/components/usage-countdown';

export default async function CarsPage() {
  const cars = await getCars();
  const inUseCount = cars.filter((c) => c.usageRecords[0]?.endTime === null).length;
  const availableCount = cars.length - inUseCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Armada</h1>
          <p className="text-sm text-muted-foreground">Kelola kendaraan operasional</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/cars/report">
              <ClipboardList className="size-4" />
              Laporan
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/cars/usage">
              <Car className="size-4" />
              Penggunaan
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/dashboard/cars/new">
              <Plus className="size-4" />
              Tambah
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Kendaraan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{cars.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sedang Digunakan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {inUseCount}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tersedia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {availableCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Car List */}
      {cars.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Car />
            </EmptyMedia>
            <EmptyTitle>Belum ada kendaraan terdaftar</EmptyTitle>
            <EmptyDescription>
              Tambahkan kendaraan operasional pertama Anda untuk mulai melacak penggunaan, BBM, dan pajak.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/dashboard/cars/new">
                <Plus className="size-4" />
                Tambah Mobil Pertama
              </Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => {
            const isInUse = car.usageRecords[0]?.endTime === null;
            return (
              <Card key={car.id} className="transition-colors hover:border-primary/40">
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <Link
                    href={`/dashboard/cars/${car.id}`}
                    className="flex min-w-0 flex-1 items-start gap-3"
                  >
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                        isInUse ? 'bg-amber-500/10' : 'bg-primary/10'
                      }`}
                    >
                      <Car
                        className={`size-5 ${
                          isInUse ? 'text-amber-600 dark:text-amber-400' : 'text-primary'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base text-foreground hover:underline">
                        {car.name}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">{car.licensePlate ?? '-'}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        Rangka: {car.chassisNumber ?? '-'}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Nama: {car.bpkbOwnerName ?? '-'}
                      </p>
                    </div>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="shrink-0 text-muted-foreground"
                        aria-label={`Aksi untuk ${car.name}`}
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/cars/${car.id}`}>Lihat Detail</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/cars/${car.id}/edit`}>Edit</Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent>
                  <Link href={`/dashboard/cars/${car.id}`} className="block space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <Badge
                          variant="outline"
                          className={
                            isInUse
                              ? 'border-amber-500/40 text-amber-600 dark:text-amber-400'
                              : 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {isInUse ? 'Digunakan' : 'Tersedia'}
                        </Badge>
                        {isInUse && car.usageRecords[0] && (
                          <div className="mt-1">
                            <UsageCountdown usage={car.usageRecords[0]} />
                          </div>
                        )}
                      </div>
                      {isInUse && car.usageRecords[0]?.user && (
                        <span className="truncate text-xs text-muted-foreground">
                          oleh {car.usageRecords[0].user.name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Fuel className="size-4" />
                        <span>{car._count.fuelPurchases} BBM</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <FileText className="size-4" />
                        <span>{car._count.taxes} Pajak</span>
                      </div>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
