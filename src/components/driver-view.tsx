'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Car, Clock3, Fuel, Play, StopCircle, Navigation, MapPin, Camera, Upload } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { toast } from 'sonner';
import { formatDate, formatRupiah } from '@/lib/utils';
import {
  getCurrentUserDrivingStatus,
  getActiveUsageRecords,
  getCars,
  startCarUsage,
  endCarUsage,
} from '@/features/cars/actions';
import { purchaseFuel } from '@/features/fuel/actions';
import { QRCodeDisplay } from '@/components/qrcode-display';
import { formatUsageEstimate } from '@/features/cars/utils';
import { NominalInput } from '@/components/inputs/nominal-input';

type DrivingStatus = Awaited<ReturnType<typeof getCurrentUserDrivingStatus>>;
type ActiveDrivingStatus = DrivingStatus[number];
type BusyDrivingStatus = Awaited<ReturnType<typeof getActiveUsageRecords>>[number];
type CarItem = { id: string; name: string; licensePlate: string | null; status: string };
type EstimateUnit = 'minutes' | 'hours' | 'days';
type EstimateUnitValue = EstimateUnit | '';
type StartDrivingField = 'car' | 'purpose' | 'destination' | 'estimateValue' | 'estimateUnit';
type StartDrivingErrors = Partial<Record<StartDrivingField, string>>;

function formatRemainingTime(
  record: {
    startTime: Date | string;
    estimatedDurationMinutes?: number | null;
    estimatedDays?: number | null;
  },
  now: number,
) {
  const durationMinutes =
    record.estimatedDurationMinutes ??
    (record.estimatedDays ? record.estimatedDays * 1440 : null);

  if (!durationMinutes) {
    return null;
  }

  const estimatedEndTime = new Date(record.startTime).getTime() + durationMinutes * 60 * 1000;
  const remainingSeconds = Math.max(0, Math.ceil((estimatedEndTime - now) / 1000));
  const days = Math.floor(remainingSeconds / 86400);
  const hours = Math.floor((remainingSeconds % 86400) / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;
  const clock = [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');

  return {
    label:
      remainingSeconds > 0
        ? `Sisa waktu: ${days > 0 ? `${days} hari ` : ''}${clock}`
        : 'Waktu estimasi telah habis',
    expired: remainingSeconds === 0,
  };
}

function CarAutocomplete({
  cars,
  value,
  onChange,
  triggerRef,
  invalid,
}: {
  cars: CarItem[];
  value: string;
  onChange: (value: string) => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selectedCar = cars.find((car) => car.id === value);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredCars = cars.filter((car) =>
    `${car.name} ${car.licensePlate ?? ''}`.toLowerCase().includes(normalizedQuery),
  );

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery('');
      }}
    >
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className="w-full justify-between font-normal"
        >
          {selectedCar
            ? `${selectedCar.name} - ${selectedCar.licensePlate ?? '-'}`
            : 'Ketik atau pilih kendaraan'}
          <span className="ml-2 text-xs text-muted-foreground">⌄</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={4}
        avoidCollisions={false}
        className="w-[--radix-popover-trigger-width] p-0"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Cari nama atau plat nomor..."
            value={query}
            onValueChange={setQuery}
          />
          <CommandList
            className="h-48 max-h-48 min-h-0 overflow-y-scroll overscroll-contain touch-pan-y"
            style={{
              maxHeight: '12rem',
              overflowY: 'scroll',
              overscrollBehaviorY: 'contain',
              touchAction: 'pan-y',
              WebkitOverflowScrolling: 'touch',
            }}
            onWheel={(event) => event.stopPropagation()}
            onTouchMove={(event) => event.stopPropagation()}
          >
            <CommandEmpty>Kendaraan tidak ditemukan.</CommandEmpty>
            {filteredCars.map((car) => (
              <CommandItem
                key={car.id}
                value={`${car.name} ${car.licensePlate ?? ''}`}
                onSelect={() => {
                  onChange(car.id);
                  setOpen(false);
                  setQuery('');
                }}
              >
                <div>
                  <p>{car.name}</p>
                  <p className="text-xs text-muted-foreground">{car.licensePlate ?? '-'}</p>
                </div>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function toEstimatedDurationMinutes(value: string, unit: EstimateUnitValue) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 1) {
    return null;
  }

  if (unit === 'days') return amount * 1440;
  if (unit === 'hours') return amount * 60;
  return amount;
}

export function DriverView() {
  const [drivingStatus, setDrivingStatus] = useState<DrivingStatus>([]);
  const [selectedDrivingStatus, setSelectedDrivingStatus] = useState<ActiveDrivingStatus | null>(null);
  const [cars, setCars] = useState<CarItem[]>([]);
  const [busyCars, setBusyCars] = useState<BusyDrivingStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dialogs
  const [showStartDialog, setShowStartDialog] = useState(false);
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [showRefuelDialog, setShowRefuelDialog] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const [selectedCarId, setSelectedCarId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [destination, setDestination] = useState('');
  const [estimatedDurationValue, setEstimatedDurationValue] = useState('');
  const [estimatedDurationUnit, setEstimatedDurationUnit] = useState<EstimateUnitValue>('');
  const [startDrivingErrors, setStartDrivingErrors] = useState<StartDrivingErrors>({});

  // Refuel form
  const [totalAmount, setTotalAmount] = useState<number | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const carSelectRef = useRef<HTMLButtonElement>(null);
  const purposeInputRef = useRef<HTMLInputElement>(null);
  const destinationInputRef = useRef<HTMLInputElement>(null);
  const estimateValueInputRef = useRef<HTMLInputElement>(null);
  const estimateUnitSelectRef = useRef<HTMLButtonElement>(null);

  function focusStartDrivingField(field: StartDrivingField) {
    const refs: Record<StartDrivingField, React.RefObject<HTMLElement | null>> = {
      car: carSelectRef,
      purpose: purposeInputRef,
      destination: destinationInputRef,
      estimateValue: estimateValueInputRef,
      estimateUnit: estimateUnitSelectRef,
    };

    refs[field].current?.focus();
  }

  function clearStartDrivingError(field: StartDrivingField) {
    setStartDrivingErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function setStartDrivingError(field: StartDrivingField, message: string) {
    setStartDrivingErrors({ [field]: message });
    focusStartDrivingField(field);
    toast.error(message);
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [status, allCars, activeUsages] = await Promise.all([
        getCurrentUserDrivingStatus(),
        getCars(),
        getActiveUsageRecords(),
      ]);
      setDrivingStatus(status);
      setCars(allCars.filter((c) => c.status === 'AVAILABLE'));
      setBusyCars(activeUsages.filter((usage) => !status.some((item) => item.id === usage.id)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (drivingStatus.length === 0) {
      return;
    }

    const timer = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [drivingStatus.length]);

  async function handleStartDriving() {
    if (!selectedCarId) {
      setStartDrivingError('car', 'Pilih kendaraan terlebih dahulu');
      return;
    }

    if (!purpose.trim()) {
      setStartDrivingError('purpose', 'Tujuan penggunaan wajib diisi');
      return;
    }

    if (!destination.trim()) {
      setStartDrivingError('destination', 'Tempat tujuan wajib diisi');
      return;
    }

    if (!estimatedDurationValue) {
      setStartDrivingError('estimateValue', 'Estimasi penggunaan wajib diisi');
      return;
    }

    const estimatedDurationMinutes = toEstimatedDurationMinutes(
      estimatedDurationValue,
      estimatedDurationUnit,
    );

    if (!estimatedDurationMinutes) {
      setStartDrivingError('estimateValue', 'Estimasi penggunaan minimal 1');
      return;
    }

    if (!estimatedDurationUnit) {
      setStartDrivingError('estimateUnit', 'Pilih satuan estimasi penggunaan');
      return;
    }

    setStartDrivingErrors({});
    setIsSubmitting(true);
    const result = await startCarUsage({
      carId: selectedCarId,
      purpose: purpose.trim(),
      destination: destination.trim(),
      estimatedDays: Math.ceil(estimatedDurationMinutes / 1440),
      estimatedDurationMinutes,
      startTime: new Date(),
    });

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Mulai mengendarai');
      setShowStartDialog(false);
      setSelectedCarId('');
      setPurpose('');
      setDestination('');
      setEstimatedDurationValue('');
      setEstimatedDurationUnit('');
      loadData();
    }
    setIsSubmitting(false);
  }

  async function handleEndDriving() {
    if (!selectedDrivingStatus) return;

    setIsSubmitting(true);
    const result = await endCarUsage({
      recordId: selectedDrivingStatus.id,
      endTime: new Date(),
    });

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Selesai mengendarai');
      setShowEndDialog(false);
      loadData();
    }
    setIsSubmitting(false);
  }

  async function handleRefuel() {
    if (!selectedDrivingStatus || !totalAmount) {
      toast.error('Total wajib diisi');
      return;
    }

    if (!receiptFile) {
      toast.error('Nota wajib diupload');
      return;
    }

    setIsSubmitting(true);
    const result = await purchaseFuel(
      {
        carId: selectedDrivingStatus.car.id,
        totalAmount,
        date: new Date(),
      },
      receiptFile,
    );

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Pengisian BBM berhasil dicatat');
      setShowRefuelDialog(false);
      setTotalAmount(null);
      setReceiptFile(null);
      setReceiptPreview(null);
    }
    setIsSubmitting(false);
  }

  function handleReceiptChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setReceiptFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setReceiptPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-7 w-48" />
          </div>
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-center gap-3">
                <Skeleton className="size-14 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-6 w-44" />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      {drivingStatus.length === 0 ? (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Empty className="max-w-sm border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Car />
              </EmptyMedia>
              <EmptyTitle>Mode Driver</EmptyTitle>
              <EmptyDescription>
                Anda belum mengendarai kendaraan. Pilih armada tersedia untuk mulai mencatat perjalanan.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button className="w-full" size="lg" onClick={() => setShowStartDialog(true)}>
                <Play className="size-4" />
                Mulai Mengendarai
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Armada aktif</p>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Sedang Digunakan ({drivingStatus.length})
              </h1>
            </div>
            <Button className="w-full sm:w-auto" variant="outline" onClick={() => setShowStartDialog(true)}>
              <Play className="size-4" />
              Tambah Armada
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {drivingStatus.map((status) => (
              <Card key={status.id} className="min-w-0 overflow-hidden border-primary/30 bg-primary/5">
                <CardContent className="min-w-0 space-y-4 p-4 sm:p-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                          <Car className="size-8 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-muted-foreground">Sedang Mengendarai</p>
                          <h2 className="break-words text-xl font-bold text-foreground sm:text-2xl">
                            {status.car.name}
                          </h2>
                          <p className="break-words text-sm text-muted-foreground">
                            {status.car.licensePlate}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex items-center gap-2 rounded-lg bg-muted/60 p-3">
                        <Navigation className="size-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">Keperluan</p>
                          <p className="break-words text-sm font-medium text-foreground">
                            {status.purpose}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 rounded-lg bg-muted/60 p-3">
                        <MapPin className="size-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">Tujuan</p>
                          <p className="break-words text-sm font-medium text-foreground">
                            {status.destination}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border/50 pt-3 text-xs text-muted-foreground">
                      <p>Mulai: {formatDate(status.startTime)}</p>
                      <div className="flex flex-col items-end gap-1">
                        {formatUsageEstimate(status) && (
                          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-600 dark:text-amber-400">
                            Estimasi: {formatUsageEstimate(status)}
                          </p>
                        )}
                        {(() => {
                          const remainingTime = formatRemainingTime(status, currentTime);
                          return remainingTime ? (
                            <p
                              className={
                                remainingTime.expired
                                  ? 'font-medium text-destructive'
                                  : 'font-medium text-primary'
                              }
                            >
                              <Clock3 className="mr-1 inline size-3" />
                              {remainingTime.label}
                            </p>
                          ) : null;
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    <Button
                      size="lg"
                      className="h-auto flex-col gap-1.5 py-4"
                      onClick={() => {
                        setSelectedDrivingStatus(status);
                        setShowRefuelDialog(true);
                      }}
                    >
                      <Fuel className="size-5" />
                      <span>Isi BBM</span>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-auto flex-col gap-1.5 border-emerald-500/40 py-4 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                      onClick={() => {
                        setSelectedDrivingStatus(status);
                        setShowEndDialog(true);
                      }}
                    >
                      <StopCircle className="size-5" />
                      <span>Selesai Mengendarai</span>
                    </Button>
                  </div>

                  {/* QR Code Display */}
                  {status.car.barcodeString && (
                    <QRCodeDisplay
                      value={status.car.barcodeString}
                      carName={status.car.name}
                      licensePlate={status.car.licensePlate}
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Single Unified Start Driving Dialog */}
      <Dialog open={showStartDialog} onOpenChange={setShowStartDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {drivingStatus.length === 0 ? 'Mulai Mengendarai' : 'Tambah Armada'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Pilih Kendaraan Tersedia</Label>
              <CarAutocomplete
                cars={cars}
                value={selectedCarId}
                onChange={(value) => {
                  setSelectedCarId(value);
                  clearStartDrivingError('car');
                }}
                triggerRef={carSelectRef}
                invalid={Boolean(startDrivingErrors.car)}
              />
              {busyCars.length > 0 && (
                <div className="space-y-1 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2">
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    Sedang digunakan driver lain
                  </p>
                  {busyCars.map((usage) => (
                    <div
                      key={usage.id}
                      className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
                    >
                      <span>
                        {usage.car.name} ({usage.car.licensePlate ?? '-'})
                      </span>
                      <span>{usage.user.name ?? usage.user.username}</span>
                    </div>
                  ))}
                </div>
              )}
              {startDrivingErrors.car ? (
                <p className="text-xs text-destructive">{startDrivingErrors.car}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Tujuan Penggunaan</Label>
              <Input
                ref={purposeInputRef}
                value={purpose}
                onChange={(e) => {
                  setPurpose(e.target.value);
                  clearStartDrivingError('purpose');
                }}
                placeholder="Antar jemput, dinas, dll"
                aria-invalid={Boolean(startDrivingErrors.purpose)}
              />
              {startDrivingErrors.purpose ? (
                <p className="text-xs text-destructive">{startDrivingErrors.purpose}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Tempat Tujuan</Label>
              <Input
                ref={destinationInputRef}
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  clearStartDrivingError('destination');
                }}
                placeholder="Jakarta, Bandung, dll"
                aria-invalid={Boolean(startDrivingErrors.destination)}
              />
              {startDrivingErrors.destination ? (
                <p className="text-xs text-destructive">{startDrivingErrors.destination}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Estimasi Penggunaan</Label>
              <div className="grid grid-cols-[1fr_120px] gap-2">
                <Input
                  ref={estimateValueInputRef}
                  type="number"
                  min="1"
                  required
                  value={estimatedDurationValue}
                  onChange={(e) => {
                    setEstimatedDurationValue(e.target.value);
                    clearStartDrivingError('estimateValue');
                  }}
                  placeholder="Contoh: 30"
                  inputMode="numeric"
                  aria-invalid={Boolean(startDrivingErrors.estimateValue)}
                />
                <Select
                  value={estimatedDurationUnit}
                  onValueChange={(value) => {
                    setEstimatedDurationUnit(value as EstimateUnit);
                    clearStartDrivingError('estimateUnit');
                  }}
                >
                  <SelectTrigger
                    ref={estimateUnitSelectRef}
                    aria-invalid={Boolean(startDrivingErrors.estimateUnit)}
                  >
                    <SelectValue placeholder="Satuan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minutes">Menit</SelectItem>
                    <SelectItem value="hours">Jam</SelectItem>
                    <SelectItem value="days">Hari</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {startDrivingErrors.estimateValue || startDrivingErrors.estimateUnit ? (
                <p className="text-xs text-destructive">
                  {startDrivingErrors.estimateValue ?? startDrivingErrors.estimateUnit}
                </p>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStartDialog(false)}>
              Batal
            </Button>
            <Button onClick={handleStartDriving} disabled={isSubmitting}>
              {isSubmitting ? 'Memulai...' : 'Mulai'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* End Driving AlertDialog */}
      <AlertDialog open={showEndDialog} onOpenChange={setShowEndDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Selesai Mengendarai?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-1 pt-2 text-sm">
                <p>
                  Kendaraan:{' '}
                  <span className="font-medium text-foreground">
                    {selectedDrivingStatus?.car.name}
                  </span>
                </p>
                <p>
                  Tujuan:{' '}
                  <span className="font-medium text-foreground">
                    {selectedDrivingStatus?.purpose}
                  </span>
                </p>
                <p>
                  Mulai:{' '}
                  <span className="font-medium text-foreground">
                    {selectedDrivingStatus ? formatDate(selectedDrivingStatus.startTime) : '-'}
                  </span>
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleEndDriving} disabled={isSubmitting}>
              {isSubmitting ? 'Menyimpan...' : 'Selesai'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Refuel Dialog */}
      <Dialog open={showRefuelDialog} onOpenChange={setShowRefuelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Isi BBM - {selectedDrivingStatus?.car.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Total Biaya</Label>
              <NominalInput
                value={totalAmount ?? undefined}
                onValueChange={(values) => setTotalAmount(values.floatValue ?? null)}
                placeholder="Contoh: 500.000"
              />
            </div>
            <div className="space-y-2">
              <Label>Nota/Struk</Label>
              <input
                ref={receiptInputRef}
                type="file"
                accept="image/*"
                onChange={handleReceiptChange}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleReceiptChange}
                className="hidden"
              />
              {receiptPreview ? (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptPreview}
                    alt="Receipt preview"
                    className="max-h-40 rounded-lg border border-border"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="size-4" />
                      Foto Ulang
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => receiptInputRef.current?.click()}
                    >
                      <Upload className="size-4" />
                      Pilih File
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => cameraInputRef.current?.click()}
                    className="border-dashed"
                  >
                    <Camera className="size-4" />
                    Foto Nota
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => receiptInputRef.current?.click()}
                    className="border-dashed text-muted-foreground"
                  >
                    <Upload className="size-4" />
                    Pilih Galeri
                  </Button>
                </div>
              )}
            </div>
            {totalAmount && totalAmount > 0 && (
              <div className="rounded-lg bg-muted/60 p-3 text-center">
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {formatRupiah(totalAmount)}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRefuelDialog(false)}>
              Batal
            </Button>
            <Button
              onClick={handleRefuel}
              disabled={isSubmitting || !totalAmount || !receiptFile}
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
