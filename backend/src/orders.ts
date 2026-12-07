import { Body, Controller, Get, Headers, HttpCode, HttpException, Param, Post, Put, Res } from "@nestjs/common";
import { accessSession, cookie, hash, Response, touchSession } from "./auth";
import { input, saveReview } from "./cart";
import { Database } from "./database";
import { Order, Prisma, Purchase } from "./generated/prisma/client";
import { checkPaymentLock, completeOrder, endPayment, settleIfDue, snapshot } from "./payments";

type Tx = Prisma.TransactionClient;
const windowMs = 15 * 60_000;
const mockDelayMs = 2000;

function fail(status: number, code: string): never {
  throw new HttpException({ code }, status);
}

async function customer(tx: Tx, header: string) {
  const session = await accessSession(tx, header);
  if (session.user.role !== "customer") fail(403, "ROLE_FORBIDDEN");
  return session;
}

function orderView(order: Order, purchase: Purchase) {
  const receipt = snapshot(purchase);
  return {
    id: order.id, status: order.status, reason: order.reason, createdAt: order.createdAt,
    refundStatus: order.refundStatus,
    refundToman: order.refundStatus === "none" ? 0 : receipt.totalToman,
    receipt,
  };
}

async function result(tx: Tx, id: string) {
  const purchase = await tx.purchase.findUniqueOrThrow({ where: { id }, include: { order: true } });
  return {
    reviewId: id, status: purchase.status, expiresAt: purchase.expiresAt,
    receipt: snapshot(purchase), orderId: purchase.order?.id ?? null,
  };
}

async function owned(tx: Tx, id: string, userId: string) {
  const purchase = await tx.purchase.findFirst({ where: { id, userId } });
  if (!purchase) fail(404, "PURCHASE_NOT_FOUND");
  return purchase;
}

@Controller()
export class OrdersController {
  constructor(private db: Database) {}

  @Put("purchases/:reviewId")
  async start(@Param("reviewId") id: string, @Headers("cookie") h: string,
    @Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    if (body != null) input(body, []);
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) fail(400, "INVALID_REVIEW_ID");
    const outcome = await this.db.serial(async tx => {
      const session = await customer(tx, h);
      const existing = await tx.purchase.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== session.userId) fail(404, "PURCHASE_NOT_FOUND");
        await settleIfDue(tx, existing);
        return { value: await result(tx, id) };
      }
      const cart = await tx.cart.findUnique({ where: { id: hash(cookie(h, "cart")) } });
      if (!cart) throw new HttpException({ code: "CART_EMPTY", cart: { version: 0, items: [], subtotalToman: 0 } }, 409);
      if (cart.ownerId !== session.userId) fail(403, "CART_FORBIDDEN");
      await checkPaymentLock(tx, cart.id);
      const review = await saveReview(tx, cart);
      if (id !== review.reviewId) return { conflict: { code: "REVIEW_CHANGED", review } };
      if (!review.ready) return { conflict: { code: "REVIEW_BLOCKED", review } };
      const online = review.details.paymentMethod === "online";
      // Consume the review before inserting the unique action. A competing transaction retries.
      await tx.cart.update({ where: { id: cart.id }, data: { review: Prisma.DbNull } });
      const purchase = await tx.purchase.create({ data: {
        id, userId: session.userId, cartId: cart.id, lockedCartId: online ? cart.id : null,
        status: online ? "awaitingPayment" : "completed",
        expiresAt: online ? new Date(Date.now() + windowMs) : null,
        snapshot: {
          details: review.details, phone: session.user.phone,
          neighborhoodName: review.neighborhoods.find(n => n.id === review.details.neighborhoodId)?.name ?? null,
          items: review.cart.items, subtotalToman: review.cart.subtotalToman,
          feeToman: review.feeToman, totalToman: review.totalToman,
        },
      } });
      if (!online) await completeOrder(tx, purchase);
      await touchSession(tx, session, h, res);
      return { value: await result(tx, id) };
    });
    if (outcome.conflict) throw new HttpException(outcome.conflict, 409);
    return outcome.value;
  }

  @Get("purchases")
  list(@Headers("cookie") h: string) {
    return this.db.serial(async tx => {
      const session = await customer(tx, h);
      return tx.purchase.findMany({ where: { userId: session.userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, createdAt: true } });
    });
  }

  @Get("purchases/:reviewId")
  getPurchase(@Param("reviewId") id: string, @Headers("cookie") h: string) {
    return this.db.serial(async tx => {
      const session = await customer(tx, h);
      await settleIfDue(tx, await owned(tx, id, session.userId));
      return result(tx, id);
    });
  }

  @Post("purchases/:reviewId/mock-payment")
  @HttpCode(200)
  mock(@Param("reviewId") id: string, @Headers("cookie") h: string, @Body() body: unknown,
    @Res({ passthrough: true }) res: Response) {
    const { scenario } = input(body, ["scenario"]);
    if (scenario !== "success" && scenario !== "failure" && scenario !== "abandon")
      fail(400, "INVALID_SCENARIO");
    return this.db.serial(async tx => {
      const session = await customer(tx, h);
      const purchase = await owned(tx, id, session.userId);
      if (snapshot(purchase).details.paymentMethod !== "online") fail(409, "NOT_ONLINE");
      if (purchase.status === "awaitingPayment" && purchase.expiresAt!.getTime() > Date.now()) {
        if (scenario === "abandon") await endPayment(tx, id, "abandoned");
        else await tx.purchase.update({ where: { id }, data: {
          status: "processing", mockSuccess: scenario === "success", resultAt: new Date(Date.now() + mockDelayMs),
        } });
        await touchSession(tx, session, h, res);
      } else await settleIfDue(tx, purchase);
      return result(tx, id);
    });
  }

  @Get("orders/:id")
  getOrder(@Param("id") id: string, @Headers("cookie") h: string) {
    return this.db.serial(async tx => {
      const session = await customer(tx, h);
      const order = await tx.order.findFirst({
        where: { id, purchase: { userId: session.userId } }, include: { purchase: true },
      });
      if (!order) fail(404, "ORDER_NOT_FOUND");
      return orderView(order, order.purchase);
    });
  }

  @Post("orders/:id/cancel")
  @HttpCode(200)
  cancel(@Param("id") id: string, @Headers("cookie") h: string, @Res({ passthrough: true }) res: Response) {
    return this.transition(id, h, res, "cancelled", null);
  }

  @Post("orders/:id/decision")
  @HttpCode(200)
  decide(@Param("id") id: string, @Headers("cookie") h: string, @Body() body: unknown,
    @Res({ passthrough: true }) res: Response) {
    const { decision, reason } = input(body, ["decision", "reason"]);
    if (decision === "accept" && reason === undefined) return this.transition(id, h, res, "preparing", null);
    if (decision === "reject" && typeof reason === "string" && reason.trim() && reason.length <= 500)
      return this.transition(id, h, res, "rejected", reason.trim());
    fail(400, "INVALID_DECISION");
  }

  private async transition(id: string, h: string, res: Response,
    status: "cancelled" | "preparing" | "rejected", reason: string | null) {
    const outcome = await this.db.serial(async tx => {
      const session = await accessSession(tx, h);
      const isCustomer = session.user.role === "customer";
      if ((status === "cancelled") !== isCustomer) fail(403, "ROLE_FORBIDDEN");
      const order = await tx.order.findFirst({
        where: { id, ...(isCustomer ? { purchase: { userId: session.userId } } : {}) },
        include: { purchase: true },
      });
      if (!order) fail(404, "ORDER_NOT_FOUND");
      if (order.status === status && order.reason === reason) return { order: orderView(order, order.purchase) };
      if (order.status !== "pending") return { code: "ORDER_STATE_CONFLICT", order: orderView(order, order.purchase) };
      const refund = status !== "preparing" && snapshot(order.purchase).details.paymentMethod === "online";
      const changed = await tx.order.update({ where: { id }, data: {
        status, reason, refundStatus: refund ? "pending" : "none",
        refundDueAt: refund ? new Date(Date.now() + mockDelayMs) : null,
      } });
      await touchSession(tx, session, h, res);
      return { order: orderView(changed, order.purchase) };
    });
    if (outcome.code) throw new HttpException(outcome, 409);
    return outcome.order;
  }
}
