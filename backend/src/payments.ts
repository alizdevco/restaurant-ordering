import { HttpException, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { Database } from "./database";
import { Prisma, Purchase } from "./generated/prisma/client";
import type { Review } from "./cart";

type Tx = Prisma.TransactionClient;
export type Receipt = {
  details: Review["details"];
  phone: string;
  neighborhoodName: string | null;
  items: Review["cart"]["items"];
  subtotalToman: number;
  feeToman: number;
  totalToman: number;
};

export function snapshot(purchase: Purchase) {
  return purchase.snapshot as unknown as Receipt;
}

export async function checkPaymentLock(tx: Tx, cartId: string) {
  const purchase = await tx.purchase.findUnique({ where: { lockedCartId: cartId } });
  if (!purchase) return;
  if (purchase.status === "awaitingPayment" && purchase.expiresAt!.getTime() <= Date.now()) {
    await endPayment(tx, purchase.id, "expired");
    return;
  }
  throw new HttpException({ code: "PAYMENT_IN_PROGRESS", reviewId: purchase.id }, 409);
}

export async function endPayment(tx: Tx, id: string, status: "expired" | "failed" | "abandoned") {
  await tx.purchase.update({ where: { id }, data: { status, lockedCartId: null } });
}

// Called only in the transaction that creates the receipt purchase or settles a pending payment.
export async function completeOrder(tx: Tx, purchase: Purchase) {
  const receipt = snapshot(purchase);
  await tx.purchase.update({
    where: { id: purchase.id }, data: { status: "completed", lockedCartId: null },
  });
  await tx.order.create({ data: { purchaseId: purchase.id } });
  const profile = { ...receipt.details };
  if (profile.deliveryMethod === "pickup") {
    const saved = await tx.purchaseProfile.findUnique({ where: { userId: purchase.userId } });
    const details = saved?.details as Partial<Receipt["details"]> | null;
    profile.address = details?.address ?? null;
    profile.neighborhoodId = details?.neighborhoodId ?? null;
  }
  await tx.purchaseProfile.upsert({
    where: { userId: purchase.userId },
    create: { userId: purchase.userId, details: profile }, update: { details: profile },
  });
  // Writes to this cart have been excluded since the snapshot. Logout may already have removed it.
  await tx.cartLot.deleteMany({ where: { cartId: purchase.cartId } });
  await tx.cart.updateMany({
    where: { id: purchase.cartId },
    data: { version: { increment: 1 }, review: Prisma.DbNull },
  });
}

export async function settleIfDue(tx: Tx, purchase: Purchase) {
  const now = Date.now();
  if (purchase.status === "awaitingPayment" && purchase.expiresAt!.getTime() <= now)
    await endPayment(tx, purchase.id, "expired");
  if (purchase.status === "processing" && purchase.resultAt!.getTime() <= now) {
    if (purchase.mockSuccess === true) await completeOrder(tx, purchase);
    else await endPayment(tx, purchase.id, "failed");
  }
}

@Injectable()
export class MockSettlement implements OnApplicationBootstrap, OnApplicationShutdown {
  constructor(private db: Database) {}
  private timer?: NodeJS.Timeout;
  private running = false;

  onApplicationBootstrap() {
    this.timer = setInterval(() => void this.tick(), 500);
  }
  onApplicationShutdown() {
    clearInterval(this.timer);
  }
  private async tick() {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      await this.db.order.updateMany({
        where: { refundStatus: "pending", refundDueAt: { lte: now } },
        data: { refundStatus: "refunded", refundDueAt: null },
      });
      const due = await this.db.purchase.findMany({
        where: { OR: [
          { status: "awaitingPayment", expiresAt: { lte: now } },
          { status: "processing", resultAt: { lte: now } },
        ] }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 100,
      });
      for (const { id } of due) {
        await this.db.serial(async tx => {
          const purchase = await tx.purchase.findUniqueOrThrow({ where: { id } });
          await settleIfDue(tx, purchase);
        });
      }
    } catch (error) {
      Logger.error(error instanceof Error ? error.message : "Settlement failed", "MockSettlement");
    } finally {
      this.running = false;
    }
  }
}
