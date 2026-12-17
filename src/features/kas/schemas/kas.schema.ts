import { z } from 'zod';

export const kasTransactionTypeSchema = z.enum(['INCOME', 'EXPENSE']);

export const createKasTransactionSchema = z.object({
  type: kasTransactionTypeSchema,
  amount: z.coerce
    .number()
    .int('Nominal harus berupa bilangan bulat')
    .positive('Nominal harus lebih dari 0'),
  description: z
    .string()
    .trim()
    .min(1, 'Keterangan wajib diisi')
    .max(255, 'Keterangan maksimal 255 karakter'),
  date: z.coerce.date(),
  notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter').optional(),
});

export const updateKasTransactionSchema = createKasTransactionSchema.extend({
  removeAttachment: z.boolean().optional(),
});

export type KasTransactionTypeInput = z.infer<typeof kasTransactionTypeSchema>;
export type CreateKasTransactionInput = z.infer<typeof createKasTransactionSchema>;
export type UpdateKasTransactionInput = z.infer<typeof updateKasTransactionSchema>;
