-- CreateIndex
CREATE INDEX "Tax_isPaid_dueDate_idx" ON "Tax"("isPaid", "dueDate");

-- CreateIndex
CREATE INDEX "Transaction_ledger_deletedAt_date_idx" ON "Transaction"("ledger", "deletedAt", "date");

-- CreateIndex
CREATE INDEX "Transaction_ledger_type_deletedAt_date_idx" ON "Transaction"("ledger", "type", "deletedAt", "date");

-- CreateIndex
CREATE INDEX "UsageRecord_userId_endTime_idx" ON "UsageRecord"("userId", "endTime");

-- CreateIndex
CREATE INDEX "UsageRecord_carId_startTime_idx" ON "UsageRecord"("carId", "startTime");
