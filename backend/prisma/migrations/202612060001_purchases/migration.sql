-- CreateEnum
CREATE TYPE "PurchaseStatus" AS ENUM ('awaitingPayment', 'processing', 'completed', 'expired', 'failed', 'abandoned');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'preparing', 'cancelled', 'rejected');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('none', 'pending', 'refunded');

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "lockedCartId" TEXT,
    "status" "PurchaseStatus" NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "mockSuccess" BOOLEAN,
    "resultAt" TIMESTAMP(3),

    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "purchaseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "OrderStatus" NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "refundStatus" "RefundStatus" NOT NULL DEFAULT 'none',
    "refundDueAt" TIMESTAMP(3),

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_lockedCartId_key" ON "Purchase"("lockedCartId");

-- CreateIndex
CREATE INDEX "Purchase_userId_createdAt_idx" ON "Purchase"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Purchase_status_expiresAt_idx" ON "Purchase"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "Purchase_status_resultAt_idx" ON "Purchase"("status", "resultAt");

-- CreateIndex
CREATE UNIQUE INDEX "Order_purchaseId_key" ON "Order"("purchaseId");

-- CreateIndex
CREATE INDEX "Order_refundStatus_refundDueAt_idx" ON "Order"("refundStatus", "refundDueAt");

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
