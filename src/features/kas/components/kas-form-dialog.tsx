'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import imageCompression from 'browser-image-compression';
import { Camera, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { NominalInput } from '@/components/inputs/nominal-input';
import {
  createKasTransaction,
  updateKasTransaction,
} from '@/features/kas/actions';
import { type KasTransactionTypeInput } from '@/features/kas/schemas/kas.schema';
import { normalizeStorageUrl } from '@/lib/normalize-storage-url';

export interface EditableKasTransaction {
  id: string;
  type: KasTransactionTypeInput;
  amount: number;
  description: string;
  date: Date | string;
  notes: string | null;
  attachmentUrl: string | null;
}

interface KasFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: KasTransactionTypeInput;
  transaction?: EditableKasTransaction | null;
}

function toDateInputValue(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().split('T')[0];
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function KasFormDialog({
  open,
  onOpenChange,
  defaultType = 'INCOME',
  transaction,
}: KasFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(transaction);
  const type: KasTransactionTypeInput = transaction?.type ?? defaultType;

  const [date, setDate] = useState<string>(() =>
    toDateInputValue(transaction?.date ?? new Date()),
  );
  const [description, setDescription] = useState<string>(
    transaction?.description ?? '',
  );
  const [amount, setAmount] = useState<number>(transaction?.amount ?? 0);
  const [notes, setNotes] = useState<string>(transaction?.notes ?? '');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(
    transaction?.attachmentUrl
      ? normalizeStorageUrl(transaction.attachmentUrl)
      : null,
  );
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setDate(toDateInputValue(transaction?.date ?? new Date()));
    setDescription(transaction?.description ?? '');
    setAmount(transaction?.amount ?? 0);
    setNotes(transaction?.notes ?? '');
    setAttachmentFile(null);
    setAttachmentPreview(
      transaction?.attachmentUrl
        ? normalizeStorageUrl(transaction.attachmentUrl)
        : null,
    );
    setRemoveAttachment(false);
  }, [open, transaction]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Hanya file gambar yang diperbolehkan');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading('Memproses gambar...');
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1280,
        useWebWorker: true,
      });
      setAttachmentFile(compressed);
      setRemoveAttachment(false);

      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachmentPreview(reader.result as string);
      };
      reader.readAsDataURL(compressed);
      toast.success('Gambar siap diunggah', { id: toastId });
    } catch (err) {
      console.error('Image compression failed:', err);
      toast.error('Gagal memproses gambar', { id: toastId });
    } finally {
      setIsCompressing(false);
    }
  }

  function handleRemoveAttachment() {
    setAttachmentFile(null);
    setAttachmentPreview(null);
    setRemoveAttachment(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!description.trim()) {
      toast.error('Keterangan wajib diisi');
      return;
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      toast.error('Nominal harus lebih dari 0');
      return;
    }

    if (!date) {
      toast.error('Tanggal wajib diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedDate = new Date(`${date}T12:00:00+07:00`);
      const payload = {
        type,
        amount,
        description: description.trim(),
        date: parsedDate,
        notes: notes.trim() || undefined,
      };

      const result =
        isEdit && transaction
          ? await updateKasTransaction(
              transaction.id,
              { ...payload, removeAttachment },
              attachmentFile,
            )
          : await createKasTransaction(payload, attachmentFile);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(
        isEdit
          ? type === 'INCOME'
            ? 'Pemasukan kas berhasil diperbarui'
            : 'Pengeluaran kas berhasil diperbarui'
          : type === 'INCOME'
            ? 'Pemasukan kas berhasil disimpan'
            : 'Pengeluaran kas berhasil disimpan',
      );
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan saat menyimpan transaksi kas');
    } finally {
      setIsSubmitting(false);
    }
  }

  const busy = isSubmitting || isCompressing;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? type === 'INCOME'
                ? 'Edit Pemasukan Kas'
                : 'Edit Pengeluaran Kas'
              : type === 'INCOME'
                ? 'Input Pemasukan Kas'
                : 'Input Pengeluaran Kas'}
          </DialogTitle>
          <DialogDescription>
            Pencatatan kas ini terpisah dari transaksi Keuangan, BBM, dan
            Belanja.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="kas-date">Tanggal *</Label>
              <Input
                id="kas-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={busy}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kas-amount">Nominal (Rp) *</Label>
              <NominalInput
                id="kas-amount"
                value={amount || undefined}
                onValueChange={(values) => setAmount(values.floatValue ?? 0)}
                placeholder="Contoh: 150.000"
                disabled={busy}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="kas-description">Keterangan *</Label>
            <Input
              id="kas-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'INCOME'
                  ? 'Contoh: Setoran kas bulanan, iuran, dll'
                  : 'Contoh: Beli konsumsi rapat, ATK, dll'
              }
              disabled={busy}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="kas-notes">Catatan (Opsional)</Label>
            <Textarea
              id="kas-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan jika diperlukan"
              rows={2}
              disabled={busy}
            />
          </div>

          <div className="space-y-2">
            <Label>Bukti / Nota (Opsional)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {attachmentPreview ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={attachmentPreview}
                  alt="Preview bukti kas"
                  className="max-h-40 w-full rounded-lg border bg-muted/30 object-contain"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="size-3.5" />
                    Ganti File
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={handleRemoveAttachment}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus Bukti
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => cameraInputRef.current?.click()}
                  className="border-dashed"
                >
                  <Camera className="size-4" />
                  Foto Nota
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-dashed text-muted-foreground"
                >
                  <Upload className="size-4" />
                  Pilih Galeri
                </Button>
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant={type === 'EXPENSE' ? 'destructive' : 'default'}
              disabled={busy}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menyimpan...
                </>
              ) : isEdit ? (
                'Simpan Perubahan'
              ) : type === 'INCOME' ? (
                'Simpan Pemasukan'
              ) : (
                'Simpan Pengeluaran'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
