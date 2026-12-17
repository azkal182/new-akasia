-- CreateEnum
CREATE TYPE "KasTransactionType" AS ENUM ('INCOME', 'EXPENSE');

-- CreateTable
CREATE TABLE "KasTransaction" (
    "id" TEXT NOT NULL,
    "type" "KasTransactionType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "attachmentUrl" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "KasTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KasTransaction_deletedAt_date_idx" ON "KasTransaction"("deletedAt", "date");

-- CreateIndex
CREATE INDEX "KasTransaction_type_deletedAt_date_idx" ON "KasTransaction"("type", "deletedAt", "date");

-- CreateIndex
CREATE INDEX "KasTransaction_userId_idx" ON "KasTransaction"("userId");

-- AddForeignKey
ALTER TABLE "KasTransaction" ADD CONSTRAINT "KasTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
