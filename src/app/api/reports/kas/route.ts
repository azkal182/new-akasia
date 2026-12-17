import { NextRequest, NextResponse } from 'next/server';
import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { can, type UserRole } from '@/lib/permissions';
import { KasTransactionType } from '@/generated/prisma/enums';
import { normalizeStorageUrl } from '@/lib/normalize-storage-url';
import {
  formatNationalDate,
  getCurrentNationalYearMonth,
  getNationalMonthLabel,
  getNationalMonthRange,
} from '@/features/kas/utils';

function formatNumber(amount: number): string {
  return new Intl.NumberFormat('id-ID').format(amount);
}

export async function generateKasPdf(
  year: number,
  month: number,
): Promise<Buffer> {
  const { startDate, endDate } = getNationalMonthRange(year, month);
  const monthLabel = getNationalMonthLabel(month);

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
          select: { name: true },
        },
      },
    }),
  ]);

  const openingBalance =
    (incomeBefore._sum.amount ?? 0) - (expenseBefore._sum.amount ?? 0);

  const incomeTransactions = transactions.filter(
    (trx) => trx.type === KasTransactionType.INCOME,
  );
  const expenseTransactions = transactions.filter(
    (trx) => trx.type === KasTransactionType.EXPENSE,
  );

  const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expenseTransactions.reduce(
    (sum, t) => sum + t.amount,
    0,
  );
  const netResult = totalIncome - totalExpense;
  const closingBalance = openingBalance + netResult;

  const condition =
    netResult > 0
      ? 'Terdapat sisa kas'
      : netResult < 0
        ? 'Terdapat defisit kas'
        : 'Seimbang';
  const netLabel =
    netResult > 0
      ? 'Sisa kas bulan ini'
      : netResult < 0
        ? 'Defisit kas bulan ini'
        : 'Selisih bersih';

  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));

  // Load watermark
  let watermarkImage: Buffer | null = null;
  try {
    const watermarkPath = path.join(process.cwd(), 'public', 'watermark.png');
    if (fs.existsSync(watermarkPath)) {
      watermarkImage = fs.readFileSync(watermarkPath);
    }
  } catch (err) {
    console.warn('Failed to load watermark:', err);
  }

  function addWatermark() {
    if (!watermarkImage) return;
    const savedY = doc.y;
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const watermarkWidth = 420;

    doc.save();
    doc.opacity(0.1);
    doc.image(
      watermarkImage,
      (pageWidth - watermarkWidth) / 2,
      (pageHeight - watermarkWidth) / 2,
      { width: watermarkWidth },
    );
    doc.restore();
    doc.y = savedY;
  }

  addWatermark();

  // Header image (kop surat)
  try {
    const headerImagePath = path.join(process.cwd(), 'public', 'header.jpg');
    if (fs.existsSync(headerImagePath)) {
      const headerImage = fs.readFileSync(headerImagePath);
      doc.image(headerImage, 40, 40, { width: 515, align: 'center' });
      doc.y = 40 + 90 + 20;
    }
  } catch (err) {
    console.warn('Failed to load header image:', err);
  }

  // Title
  doc
    .fontSize(14)
    .font('Helvetica-Bold')
    .text('Laporan Kas', { align: 'center' });
  doc.moveDown(0.2);
  doc
    .fontSize(11)
    .font('Helvetica')
    .text(`${monthLabel} ${year}`, { align: 'center' });
  doc.moveDown(0.8);

  // Summary grid (2 x 3)
  doc
    .fontSize(10)
    .font('Helvetica-Bold')
    .text('Ringkasan Kondisi Kas', 40);
  doc.moveDown(0.3);

  const summaryTop = doc.y;
  const summaryCellWidth = 171.67;
  const summaryCellHeight = 38;
  const summaryRows: [string, string][][] = [
    [
      ['Saldo bulan lalu', formatNumber(openingBalance)],
      ['Jumlah kas masuk', formatNumber(totalIncome)],
      ['Jumlah kas keluar', formatNumber(totalExpense)],
    ],
    [
      [netLabel, formatNumber(Math.abs(netResult))],
      ['Saldo akhir', formatNumber(closingBalance)],
      ['Kondisi bulan ini', condition],
    ],
  ];

  summaryRows.forEach((row, rowIndex) => {
    row.forEach(([label, value], columnIndex) => {
      const cellX = 40 + columnIndex * summaryCellWidth;
      const cellY = summaryTop + rowIndex * summaryCellHeight;
      const isConditionCell = label === 'Kondisi bulan ini';
      const isNegative =
        label === 'Defisit kas bulan ini' ||
        (isConditionCell && condition === 'Terdapat defisit kas');
      const isPositive =
        label === 'Sisa kas bulan ini' ||
        (isConditionCell && condition === 'Terdapat sisa kas');

      doc
        .lineWidth(0.5)
        .fillColor(isNegative ? '#fef2f2' : isPositive ? '#f0fdf4' : '#f8fafc')
        .strokeColor('#cbd5e1')
        .rect(cellX, cellY, summaryCellWidth, summaryCellHeight)
        .fillAndStroke();

      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#64748b')
        .text(label, cellX + 8, cellY + 7, { width: summaryCellWidth - 16 });

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor(isNegative ? '#b91c1c' : isPositive ? '#15803d' : '#0f172a')
        .text(value, cellX + 8, cellY + 20, {
          width: summaryCellWidth - 16,
          align: 'right',
        });
    });
  });

  doc.y = summaryTop + summaryCellHeight * 2 + 8;
  doc
    .fontSize(8)
    .font('Helvetica')
    .fillColor('#64748b')
    .text(
      `Jumlah transaksi kas masuk: ${incomeTransactions.length} | Jumlah transaksi kas keluar: ${expenseTransactions.length}`,
      40,
    );
  doc.fillColor('#000000').moveDown(0.8);

  // Table setup (total width = 515)
  const colWidths = [68, 147, 90, 68, 68, 74];
  const headers = ['Tanggal', 'Keterangan', 'Catatan', 'Masuk', 'Keluar', 'Saldo'];
  const tableWidth = colWidths.reduce((a, b) => a + b, 0);

  function drawCellBorders(startX: number, startY: number, height: number) {
    let cellX = startX;
    for (const width of colWidths) {
      doc.rect(cellX, startY, width, height).stroke();
      cellX += width;
    }
  }

  function drawTableHeader(topY: number) {
    doc.fontSize(9).font('Helvetica-Bold');
    doc.rect(40, topY, tableWidth, 18).fill('#e0e0e0');
    doc.strokeColor('#000000').lineWidth(0.5);
    drawCellBorders(40, topY, 18);
    doc.fillColor('#000000');
    let cellX = 40;
    headers.forEach((header, idx) => {
      doc.text(header, cellX + 3, topY + 5, {
        width: colWidths[idx] - 6,
        align: idx >= 3 ? 'right' : 'left',
      });
      cellX += colWidths[idx];
    });
    return topY + 18;
  }

  let y = drawTableHeader(doc.y);
  let runningBalance = openingBalance;
  doc.font('Helvetica').fontSize(8);

  // Opening balance row
  const baseRowHeight = 16;
  drawCellBorders(40, y, baseRowHeight);
  doc.text(formatNationalDate(startDate), 43, y + 4, {
    width: colWidths[0] - 6,
  });
  doc.text('Saldo Awal', 43 + colWidths[0], y + 4, {
    width: colWidths[1] - 6,
  });
  doc.text('-', 43 + colWidths[0] + colWidths[1], y + 4, {
    width: colWidths[2] - 6,
  });
  doc.text('-', 43 + colWidths[0] + colWidths[1] + colWidths[2], y + 4, {
    width: colWidths[3] - 6,
    align: 'right',
  });
  doc.text(
    '-',
    43 + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
    y + 4,
    { width: colWidths[4] - 6, align: 'right' },
  );
  doc.text(
    formatNumber(openingBalance),
    43 +
      colWidths[0] +
      colWidths[1] +
      colWidths[2] +
      colWidths[3] +
      colWidths[4],
    y + 4,
    { width: colWidths[5] - 6, align: 'right' },
  );
  y += baseRowHeight;

  const attachments: { date: Date; title: string; amount: number; url: string }[] = [];

  for (const trx of transactions) {
    const isIncome = trx.type === KasTransactionType.INCOME;
    runningBalance += isIncome ? trx.amount : -trx.amount;

    const descText = trx.description || '-';
    const noteText = trx.notes || '-';

    doc.font('Helvetica').fontSize(8);
    const descHeight = doc.heightOfString(descText, {
      width: colWidths[1] - 6,
    });
    const noteHeight = doc.heightOfString(noteText, {
      width: colWidths[2] - 6,
    });
    const rowHeight = Math.max(baseRowHeight, Math.ceil(Math.max(descHeight, noteHeight)) + 8);

    if (y + rowHeight > doc.page.height - 60) {
      doc.addPage();
      addWatermark();
      y = drawTableHeader(40);
      doc.font('Helvetica').fontSize(8);
    }

    doc.strokeColor('#000000').lineWidth(0.5);
    drawCellBorders(40, y, rowHeight);

    doc.fillColor('#000000');
    doc.text(formatNationalDate(trx.date), 43, y + 4, {
      width: colWidths[0] - 6,
    });
    doc.text(descText, 43 + colWidths[0], y + 4, {
      width: colWidths[1] - 6,
    });
    doc.text(noteText, 43 + colWidths[0] + colWidths[1], y + 4, {
      width: colWidths[2] - 6,
    });

    doc.text(
      isIncome ? formatNumber(trx.amount) : '-',
      43 + colWidths[0] + colWidths[1] + colWidths[2],
      y + 4,
      { width: colWidths[3] - 6, align: 'right' },
    );
    doc.text(
      !isIncome ? formatNumber(trx.amount) : '-',
      43 + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
      y + 4,
      { width: colWidths[4] - 6, align: 'right' },
    );
    doc.text(
      formatNumber(runningBalance),
      43 +
        colWidths[0] +
        colWidths[1] +
        colWidths[2] +
        colWidths[3] +
        colWidths[4],
      y + 4,
      { width: colWidths[5] - 6, align: 'right' },
    );

    if (trx.attachmentUrl) {
      const normalizedUrl = normalizeStorageUrl(trx.attachmentUrl);
      if (normalizedUrl) {
        attachments.push({
          date: trx.date,
          title: trx.description,
          amount: trx.amount,
          url: normalizedUrl,
        });
      }
    }

    y += rowHeight;
  }

  // Total row
  if (y + 20 > doc.page.height - 50) {
    doc.addPage();
    addWatermark();
    y = 40;
  }

  doc.rect(40, y, tableWidth, 18).fill('#f1f5f9');
  doc.strokeColor('#000000').lineWidth(0.5);
  drawCellBorders(40, y, 18);
  doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8);

  doc.text('Total', 43 + colWidths[0], y + 5, { width: colWidths[1] - 6 });
  doc.text(
    formatNumber(totalIncome),
    43 + colWidths[0] + colWidths[1] + colWidths[2],
    y + 5,
    { width: colWidths[3] - 6, align: 'right' },
  );
  doc.text(
    formatNumber(totalExpense),
    43 + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
    y + 5,
    { width: colWidths[4] - 6, align: 'right' },
  );
  doc.text(
    formatNumber(closingBalance),
    43 +
      colWidths[0] +
      colWidths[1] +
      colWidths[2] +
      colWidths[3] +
      colWidths[4],
    y + 5,
    { width: colWidths[5] - 6, align: 'right' },
  );

  // Optional attachments appendix
  if (attachments.length > 0) {
    const fetched = await Promise.all(
      attachments.map(async (item) => {
        try {
          const response = await fetch(item.url);
          if (!response.ok) return { item, buffer: null as Buffer | null };
          const arr = await response.arrayBuffer();
          return { item, buffer: Buffer.from(arr) };
        } catch {
          return { item, buffer: null as Buffer | null };
        }
      }),
    );

    const validAttachments = fetched.filter(
      (entry): entry is { item: (typeof attachments)[number]; buffer: Buffer } =>
        Boolean(entry.buffer),
    );

    if (validAttachments.length > 0) {
      doc.addPage();
      addWatermark();
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#000000')
        .text('Lampiran Bukti / Nota Kas', { align: 'center' });
      doc.moveDown(0.8);

      let imgIndex = 0;
      for (const { item, buffer } of validAttachments) {
        if (imgIndex > 0 && imgIndex % 2 === 0) {
          doc.addPage();
          addWatermark();
        }

        doc
          .fontSize(9)
          .font('Helvetica-Bold')
          .fillColor('#0f172a')
          .text(
            `${formatNationalDate(item.date)} - ${item.title} (Rp ${formatNumber(item.amount)})`,
            40,
          );
        doc.moveDown(0.3);

        try {
          doc.image(buffer, { fit: [480, 290], align: 'center' });
        } catch {
          doc
            .fontSize(8)
            .font('Helvetica')
            .fillColor('#64748b')
            .text('(Gambar bukti tidak dapat dirender)');
        }

        doc.moveDown(1);
        imgIndex++;
      }
    }
  }

  doc.end();

  return new Promise<Buffer>((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

export async function GET(request: NextRequest) {
  const session = await auth();
  const role = (session?.user?.role as UserRole) ?? 'USER';
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!can.viewReports(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const current = getCurrentNationalYearMonth();
  const year = parseInt(searchParams.get('year') || String(current.year), 10);
  const month = parseInt(
    searchParams.get('month') || String(current.month),
    10,
  );

  const safeYear =
    Number.isInteger(year) && year >= 2000 && year <= 2100
      ? year
      : current.year;
  const safeMonth =
    Number.isInteger(month) && month >= 1 && month <= 12
      ? month
      : current.month;

  const pdfBuffer = await generateKasPdf(safeYear, safeMonth);
  const monthLabel = getNationalMonthLabel(safeMonth);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Laporan-Kas-${monthLabel}-${safeYear}.pdf"`,
    },
  });
}
