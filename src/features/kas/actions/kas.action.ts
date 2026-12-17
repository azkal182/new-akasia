'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { can, type UserRole } from '@/lib/permissions';
import { KasTransactionType } from '@/generated/prisma/enums';
import { uploadCompressedReceipt } from '@/lib/receipt';
import { deleteObject } from '@/lib/storage';
import { getNationalMonthRange } from '../utils';
import {
  createKasTransactionSchema,
  updateKasTransactionSchema,
  type CreateKasTransactionInput,
  type UpdateKasTransactionInput,
} from '../schemas/kas.schema';

async function requireKasAccess() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Unauthorized' as const, session: null };
  }

  const role = (session.user.role as UserRole) ?? 'USER';
  if (!can.inputKas(role)) {
    return { error: 'Anda tidak memiliki akses ke fitur Kas' as const, session: null };
  }

  return { error: null, session };
}

export async function getKasTransactions(options?: {
  type?: KasTransactionType;
  limit?: number;
}) {
  const { type, limit } = options ?? {};

  return prisma.kasTransaction.findMany({
    where: {
      deletedAt: null,
      ...(type ? { type } : {}),
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          username: true,
        },
      },
    },
  });
}

export async function getKasSummary(year: number, month: number) {
  const { startDate, endDate } = getNationalMonthRange(year, month);

  const [
    totalIncomeAll,
    totalExpenseAll,
    incomeBefore,
    expenseBefore,
    incomeMonth,
    expenseMonth,
  ] = await Promise.all([
    prisma.kasTransaction.aggregate({
      where: { deletedAt: null, type: KasTransactionType.INCOME },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.aggregate({
      where: { deletedAt: null, type: KasTransactionType.EXPENSE },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.aggregate({
      where: {
        deletedAt: null,
        type: KasTransactionType.INCOME,
        date: { lt: startDate },
      },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.aggregate({
      where: {
        deletedAt: null,
        type: KasTransactionType.EXPENSE,
        date: { lt: startDate },
      },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.aggregate({
      where: {
        deletedAt: null,
        type: KasTransactionType.INCOME,
        date: { gte: startDate, lte: endDate },
      },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.aggregate({
      where: {
        deletedAt: null,
        type: KasTransactionType.EXPENSE,
        date: { gte: startDate, lte: endDate },
      },
      _sum: { amount: true },
    }),
  ]);

  const currentBalance =
    (totalIncomeAll._sum.amount ?? 0) - (totalExpenseAll._sum.amount ?? 0);
  const previousMonthBalance =
    (incomeBefore._sum.amount ?? 0) - (expenseBefore._sum.amount ?? 0);
  const monthlyIncome = incomeMonth._sum.amount ?? 0;
  const monthlyExpense = expenseMonth._sum.amount ?? 0;

  return {
    currentBalance,
    previousMonthBalance,
    monthlyIncome,
    monthlyExpense,
    monthlyNet: monthlyIncome - monthlyExpense,
  };
}

export async function getKasReportByMonth(year: number, month: number) {
  const session = await auth();
  const role = (session?.user?.role as UserRole) ?? 'USER';
  if (!session?.user?.id || !can.viewReports(role)) {
    return {
      transactions: [],
      stats: {
        openingBalance: 0,
        previousMonthBalance: 0,
        totalIncome: 0,
        totalExpense: 0,
        net: 0,
        closingBalance: 0,
      },
    };
  }

  const { startDate, endDate } = getNationalMonthRange(year, month);

  const [incomeBefore, expenseBefore, transactions] = await Promise.all([
    prisma.kasTransaction.aggregate({
      where: {
        deletedAt: null,
        type: KasTransactionType.INCOME,
        date: { lt: startDate },
      },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.aggregate({
      where: {
        deletedAt: null,
        type: KasTransactionType.EXPENSE,
        date: { lt: startDate },
      },
      _sum: { amount: true },
    }),
    prisma.kasTransaction.findMany({
      where: {
        deletedAt: null,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
          },
        },
      },
    }),
  ]);

  const openingBalance =
    (incomeBefore._sum.amount ?? 0) - (expenseBefore._sum.amount ?? 0);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const trx of transactions) {
    if (trx.type === KasTransactionType.INCOME) {
      totalIncome += trx.amount;
    } else {
      totalExpense += trx.amount;
    }
  }

  const net = totalIncome - totalExpense;
  const closingBalance = openingBalance + net;

  return {
    transactions,
    stats: {
      openingBalance,
      previousMonthBalance: openingBalance,
      totalIncome,
      totalExpense,
      net,
      closingBalance,
    },
  };
}

export async function createKasTransaction(
  data: CreateKasTransactionInput,
  attachmentFile?: File | null,
) {
  const { error, session } = await requireKasAccess();
  if (error || !session?.user?.id) {
    return { error: error ?? 'Unauthorized' };
  }

  const validated = createKasTransactionSchema.safeParse(data);
  if (!validated.success) {
    return { error: validated.error.errors[0].message };
  }

  const { type, amount, description, date, notes } = validated.data;

  let attachmentUrl: string | null = null;
  if (attachmentFile && attachmentFile.size > 0) {
    try {
      attachmentUrl = await uploadCompressedReceipt(attachmentFile, 'receipts/kas');
    } catch (uploadError: unknown) {
      const message =
        uploadError instanceof Error ? uploadError.message : 'Kesalahan tidak diketahui';
      console.error('Failed to upload kas attachment:', uploadError);
      return { error: `Gagal mengunggah bukti/nota: ${message}` };
    }
  }

  try {
    const transaction = await prisma.kasTransaction.create({
      data: {
        type: type as KasTransactionType,
        amount,
        description,
        date: new Date(date),
        notes: notes || null,
        attachmentUrl,
        userId: session.user.id,
      },
    });

    revalidatePath('/dashboard/kas');
    revalidatePath('/dashboard/kas/report');

    return { success: true, transaction };
  } catch (err) {
    console.error('Failed to create kas transaction:', err);
    if (attachmentUrl) {
      await deleteObject(attachmentUrl).catch((cleanupErr) =>
        console.error('Failed to cleanup kas attachment:', cleanupErr),
      );
    }
    return { error: 'Gagal menyimpan transaksi kas' };
  }
}

export async function updateKasTransaction(
  id: string,
  data: UpdateKasTransactionInput,
  attachmentFile?: File | null,
) {
  const { error } = await requireKasAccess();
  if (error) {
    return { error };
  }

  const validated = updateKasTransactionSchema.safeParse(data);
  if (!validated.success) {
    return { error: validated.error.errors[0].message };
  }

  const existing = await prisma.kasTransaction.findFirst({
    where: { id, deletedAt: null },
  });

  if (!existing) {
    return { error: 'Transaksi kas tidak ditemukan' };
  }

  const { type, amount, description, date, notes, removeAttachment } = validated.data;

  let nextAttachmentUrl = existing.attachmentUrl;
  let uploadedUrl: string | null = null;
  let shouldDeleteOldAttachment = false;

  if (attachmentFile && attachmentFile.size > 0) {
    try {
      uploadedUrl = await uploadCompressedReceipt(attachmentFile, 'receipts/kas');
      nextAttachmentUrl = uploadedUrl;
      if (existing.attachmentUrl) {
        shouldDeleteOldAttachment = true;
      }
    } catch (uploadError: unknown) {
      const message =
        uploadError instanceof Error ? uploadError.message : 'Kesalahan tidak diketahui';
      console.error('Failed to upload kas attachment:', uploadError);
      return { error: `Gagal mengunggah bukti/nota: ${message}` };
    }
  } else if (removeAttachment && existing.attachmentUrl) {
    nextAttachmentUrl = null;
    shouldDeleteOldAttachment = true;
  }

  try {
    const transaction = await prisma.kasTransaction.update({
      where: { id },
      data: {
        type: type as KasTransactionType,
        amount,
        description,
        date: new Date(date),
        notes: notes || null,
        attachmentUrl: nextAttachmentUrl,
      },
    });

    if (shouldDeleteOldAttachment && existing.attachmentUrl) {
      await deleteObject(existing.attachmentUrl).catch((cleanupErr) =>
        console.error('Failed to delete old kas attachment:', cleanupErr),
      );
    }

    revalidatePath('/dashboard/kas');
    revalidatePath('/dashboard/kas/report');

    return { success: true, transaction };
  } catch (err) {
    console.error('Failed to update kas transaction:', err);
    if (uploadedUrl) {
      await deleteObject(uploadedUrl).catch((cleanupErr) =>
        console.error('Failed to cleanup uploaded kas attachment:', cleanupErr),
      );
    }
    return { error: 'Gagal memperbarui transaksi kas' };
  }
}

export async function deleteKasTransaction(id: string) {
  const { error } = await requireKasAccess();
  if (error) {
    return { error };
  }

  const existing = await prisma.kasTransaction.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, attachmentUrl: true },
  });

  if (!existing) {
    return { error: 'Transaksi kas tidak ditemukan' };
  }

  try {
    await prisma.kasTransaction.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    revalidatePath('/dashboard/kas');
    revalidatePath('/dashboard/kas/report');

    return { success: true };
  } catch (err) {
    console.error('Failed to delete kas transaction:', err);
    return { error: 'Gagal menghapus transaksi kas' };
  }
}
