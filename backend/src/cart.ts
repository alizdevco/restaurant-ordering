import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpException,
  Param,
  Post,
  Put,
  Res,
} from "@nestjs/common";
import { randomBytes, randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { Database } from "./database";
import { checkPaymentLock, snapshot } from "./payments";
import {
  accessSession,
  touchSession,
  cookie,
  hash,
  options,
  Response,
} from "./auth";
import { Cart, Prisma } from "./generated/prisma/client";

type Tx = Prisma.TransactionClient;
const fields = [
  "firstName",
  "lastName",
  "deliveryMethod",
  "paymentMethod",
  "neighborhoodId",
  "address",
] as const;
type Field = (typeof fields)[number];
type Form = Record<Field, string | null>;
const emptyForm: Form = {
  firstName: null,
  lastName: null,
  deliveryMethod: null,
  paymentMethod: null,
  neighborhoodId: null,
  address: null,
};
type Blocker = { code: string; field?: Field; optionId?: string };
type Batch = {
  quantity: number;
  addedAt: string;
  originalPriceToman: number;
  previousPriceToman: number;
  priceToman: number;
  needsConfirmation: boolean;
};
type Line = {
  optionId: string;
  name: string;
  sizeName: string | null;
  quantity: number;
  isAvailable: boolean;
  batches: Batch[];
  subtotalToman: number;
};
function fail(status: number, code: string, field?: string): never {
  throw new HttpException(field ? { code, field } : { code }, status);
}
export function input(body: unknown, allowed: string[]) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    fail(400, "INVALID_INPUT", "body");
  for (const key of Object.keys(body))
    if (!allowed.includes(key)) fail(400, "INVALID_INPUT", key);
  return body as Record<string, unknown>;
}
function numberField(
  body: Record<string, unknown>,
  key: string,
  max = 2147483647,
) {
  const value = body[key];
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > max
  )
    fail(400, "INVALID_INPUT", key);
  return value;
}
function formPatch(body: Record<string, unknown>) {
  const patch: Partial<Form> = {};
  for (const key of fields) {
    if (!(key in body)) continue;
    const value = body[key];
    if (value === null) {
      patch[key] = null;
      continue;
    }
    if (
      typeof value !== "string" ||
      value.length > (key === "address" ? 500 : 100)
    )
      fail(400, "INVALID_INPUT", key);
    if (key === "deliveryMethod" && !["courier", "pickup"].includes(value))
      fail(400, "INVALID_INPUT", key);
    if (key === "paymentMethod" && !["online", "onReceipt"].includes(value))
      fail(400, "INVALID_INPUT", key);
    patch[key] = value.trim() || null;
  }
  return patch;
}

const emptyCart = { version: 0, items: [], subtotalToman: 0 };

async function cartState(tx: Tx, cart: Cart | null, now = Date.now()) {
  if (!cart) return emptyCart;
  const lots = await tx.cartLot.findMany({
    where: { cartId: cart.id },
    orderBy: { id: "asc" },
    include: { option: { include: { item: true } } },
  });
  const lines = new Map<string, Line>();

  for (const lot of lots) {
    const o = lot.option;
    const protectedPrice = now < lot.addedAt.getTime() + 1800000;
    const price = protectedPrice
      ? Math.min(lot.original, o.priceToman)
      : o.priceToman;
    const line = lines.get(o.id) ?? {
      optionId: o.id,
      name: o.item.name,
      sizeName: o.sizeName,
      quantity: 0,
      isAvailable: o.isAvailable && !o.item.withdrawn,
      batches: [] as Batch[],
      subtotalToman: 0,
    };
    line.quantity += lot.quantity;
    line.subtotalToman += price * lot.quantity;
    line.batches.push({
      quantity: lot.quantity,
      addedAt: lot.addedAt.toISOString(),
      originalPriceToman: lot.original,
      previousPriceToman: lot.accepted,
      priceToman: price,
      needsConfirmation: !protectedPrice && price !== lot.accepted,
    });
    lines.set(o.id, line);
  }
  const items = Array.from(lines.values());
  return {
    version: cart.version,
    items,
    subtotalToman: items.reduce((sum, line) => sum + line.subtotalToman, 0),
  };
}

const tehranClock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Tehran",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
async function reviewData(
  tx: Tx,
  cart: Cart,
  oldFee?: number,
  now = Date.now(),
) {
  const state = await cartState(tx, cart, now);
  const defaults = await tx.purchaseProfile.findUnique({
    where: { userId: cart.ownerId! },
  });
  const details: Form = {
    ...emptyForm,
    ...(defaults?.details as Partial<Form>),
    ...(cart.draft as Partial<Form>),
  };
  const policy = await tx.deliveryPolicy.findUniqueOrThrow({
    where: { id: 1 },
  });
  const clock = Object.fromEntries(
    tehranClock.formatToParts(new Date(now)).map((p) => [p.type, p.value]),
  );
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    clock.weekday,
  );
  const hours = await tx.openingHours.findUnique({ where: { weekday } });
  const minute = Number(clock.hour) * 60 + Number(clock.minute);
  const open =
    policy.manualOpen ??
    (!!hours && minute >= hours.startMinute && minute < hours.endMinute);
  const deliveryMethods = {
    pickup: open && policy.pickup,
    courier: open && policy.courier,
  };
  const neighborhoods = await tx.neighborhood.findMany({
    where: { covered: true },
    orderBy: { id: "asc" },
    select: { id: true, name: true },
  });
  const required: Field[] = [
    "firstName",
    "lastName",
    "deliveryMethod",
    "paymentMethod",
  ];
  const courier = details.deliveryMethod === "courier";
  if (courier) required.push("address", "neighborhoodId");
  else {
    details.address = null;
    details.neighborhoodId = null;
  }
  const missingFields = required.filter((key) => !details[key]);
  const blockers: Blocker[] = state.items
    .filter((i) => !i.isAvailable)
    .map((i) => ({ code: "ITEM_UNAVAILABLE", optionId: i.optionId }));
  if (!state.items.length) blockers.push({ code: "CART_EMPTY" });
  if (
    details.deliveryMethod &&
    !deliveryMethods[details.deliveryMethod as keyof typeof deliveryMethods]
  )
    blockers.push({ code: "METHOD_CLOSED", field: "deliveryMethod" });
  if (
    courier &&
    details.neighborhoodId &&
    !neighborhoods.some((n) => n.id === details.neighborhoodId)
  )
    blockers.push({ code: "OUTSIDE_COVERAGE", field: "neighborhoodId" });
  const feeToman = courier ? policy.fee : 0;
  return {
    cart: state,
    details,
    missingFields,
    blockers,
    deliveryMethods,
    neighborhoods,
    previousFeeToman: oldFee ?? feeToman,
    feeToman,
    totalToman: state.subtotalToman + feeToman,
    ready: !missingFields.length && !blockers.length,
  };
}
export type Review = Awaited<ReturnType<typeof reviewData>> & {
  reviewId: string;
  confirmed: boolean;
};
export async function saveReview(tx: Tx, cart: Cart, now = Date.now()) {
  const old = cart.review as unknown as Review | null;
  const data = await reviewData(tx, cart, old?.previousFeeToman, now);
  if (old) {
    const { reviewId, confirmed, ...previous } = old;
    if (isDeepStrictEqual(previous, data)) return old;
    data.previousFeeToman =
      old.feeToman !== data.feeToman ? old.feeToman : old.previousFeeToman;
  }
  const review = { ...data, reviewId: randomUUID(), confirmed: false };
  await tx.cart.update({ where: { id: cart.id }, data: { review } });
  return review;
}

@Controller("cart")
export class CartController {
  constructor(private db: Database) {}

  private async withCart<T>(
    header: string,
    res: Response,
    customerOnly: boolean,
    activity: boolean,
    work: (tx: Tx, cart: Cart | null, createCart: () => Promise<Cart>) => Promise<T>,
  ) {
    const token = cookie(header, "cart");
    const result = await this.db.serial(
          async (tx) => {
            const authenticated =
              customerOnly ||
              cookie(header, "access") ||
              cookie(header, "refresh");
            const session = authenticated
              ? await accessSession(tx, header)
              : null;
            if (session && session.user.role !== "customer")
              fail(403, "ROLE_FORBIDDEN");
            let cart = token
              ? await tx.cart.findUnique({ where: { id: hash(token) } })
              : null;
            if (cart?.ownerId && cart.ownerId !== session?.userId)
              fail(
                session ? 403 : 401,
                session ? "CART_FORBIDDEN" : "SESSION_REVOKED",
              );
            if (cart && !cart.ownerId && session)
              cart = await tx.cart.update({
                where: { id: cart.id },
                data: { ownerId: session.userId },
              });
            let fresh: string | undefined;
            if (cart && activity) await checkPaymentLock(tx, cart.id);
            const value = await work(tx, cart, () => {
              fresh = randomBytes(32).toString("hex");
              return tx.cart.create({
                data: { id: hash(fresh), ownerId: session?.userId },
              });
            });
            if (session && activity)
              await touchSession(tx, session, header, res);
            return { value, fresh };
          },
        );
        if (result.fresh)
          res.cookie("cart", result.fresh, { ...options, maxAge: 365 * 86400000 });
        return result.value;
  }

  @Get()
  get(@Headers("cookie") h: string, @Res({ passthrough: true }) res: Response) {
    return this.withCart(h, res, false, false, async (tx, cart) => {
      if (cart) {
        const active = await tx.purchase.findUnique({ where: { lockedCartId: cart.id } });
        if (active && (active.status === "processing" || active.expiresAt!.getTime() > Date.now())) {
          const { items, subtotalToman } = snapshot(active);
          return { version: cart.version, items, subtotalToman };
        }
      }
      return cartState(tx, cart);
    });
  }

  @Put("items/:optionId")
  async set(
    @Param("optionId") optionId: string,
    @Body() body: unknown,
    @Headers("cookie") h: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = input(body, ["version", "quantity"]);
    const version = numberField(data, "version"),
      quantity = numberField(data, "quantity", 999);
    if (optionId.length > 100) fail(400, "INVALID_INPUT", "optionId");
    return this.withCart(h, res, false, true, async (tx, cart, createCart) => {
      const conflict = async (code: string) => {
        throw new HttpException({ code, cart: await cartState(tx, cart) }, 409);
      };
      if (version !== (cart?.version ?? 0)) return conflict("VERSION_CONFLICT");
      const option = await tx.menuOption.findUnique({
        where: { id: optionId },
        include: { item: true },
      });
      if (!option) fail(404, "OPTION_NOT_FOUND");
      const lots = cart ? await tx.cartLot.findMany({
        where: { cartId: cart.id, optionId },
        orderBy: { id: "desc" },
      }) : [];
      let delta = quantity - lots.reduce((sum, l) => sum + l.quantity, 0);
      if (!delta) return cartState(tx, cart);
      if (delta > 0 && (!option.isAvailable || option.item.withdrawn))
        return conflict("OPTION_UNAVAILABLE");
      cart ??= await createCart();
      if (delta > 0) {
        await tx.cartLot.create({
          data: {
            cartId: cart.id,
            optionId,
            quantity: delta,
            original: option.priceToman,
            accepted: option.priceToman,
          },
        });
      } else {
        for (const lot of lots) {
          if (!delta) break;
          const amount = Math.min(-delta, lot.quantity);
          if (amount === lot.quantity)
            await tx.cartLot.delete({ where: { id: lot.id } });
          else
            await tx.cartLot.update({
              where: { id: lot.id },
              data: { quantity: { decrement: amount } },
            });
          delta += amount;
        }
      }
      const updated = await tx.cart.update({
        where: { id: cart.id },
        data: { version: { increment: 1 } },
      });
      return cartState(tx, updated);
    });
  }

  @Put("checkout")
  async checkout(
    @Body() body: unknown,
    @Headers("cookie") h: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.withCart(h, res, true, true, async (tx, cart) => {
      const data = input(body, ["version", ...fields]);
      const version = numberField(data, "version"),
        patch = formPatch(data);
      if (version !== (cart?.version ?? 0))
        throw new HttpException(
          { code: "VERSION_CONFLICT", cart: await cartState(tx, cart) },
          409,
        );
      if (!cart) throw new HttpException({ code: "CART_EMPTY", cart: emptyCart }, 409);
      const draft = { ...(cart.draft as Partial<Form>), ...patch };
      if (!isDeepStrictEqual(cart.draft, draft))
        cart = await tx.cart.update({
          where: { id: cart.id },
          data: { draft, version: { increment: 1 } },
        });
      return saveReview(tx, cart);
    });
  }

  @Post("checkout/confirm")
  @HttpCode(200)
  async confirm(
    @Body() body: unknown,
    @Headers("cookie") h: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = input(body, ["reviewId"]);
    if (
      typeof data.reviewId !== "string" ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(data.reviewId)
    )
      fail(400, "INVALID_INPUT", "reviewId");
    const result = await this.withCart(h, res, true, true, async (tx, cart) => {
      if (!cart) throw new HttpException({ code: "CART_EMPTY", cart: emptyCart }, 409);
      const now = Date.now();
      const review = await saveReview(tx, cart, now);
      if (review.reviewId !== data.reviewId)
        return { code: "REVIEW_CHANGED", review };
      if (!review.ready) return { code: "REVIEW_BLOCKED", review };
      if (review.confirmed) return { review };
      for (const line of review.cart.items) {
        const lots = await tx.cartLot.findMany({
          where: { cartId: cart.id, optionId: line.optionId },
          orderBy: { id: "asc" },
        });
        for (const [index, lot] of lots.entries()) {
          const price = line.batches[index].priceToman;
          if (lot.accepted !== price)
            await tx.cartLot.update({
              where: { id: lot.id },
              data: { accepted: price },
            });
        }
      }
      const confirmed = {
        ...review,
        cart: await cartState(tx, cart, now),
        previousFeeToman: review.feeToman,
        confirmed: true,
      };
      await tx.cart.update({
        where: { id: cart.id },
        data: { review: confirmed },
      });
      return { review: confirmed };
    });
    if (result.code) throw new HttpException(result, 409);
    return result.review;
  }
}
