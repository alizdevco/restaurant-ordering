import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpException,
  Injectable,
  Ip,
  Post,
  Res,
} from "@nestjs/common";
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { Database } from "./database";
import { Prisma, Role, Session } from "./generated/prisma/client";

export type Response = {
  cookie(name: string, value: string, options: object): void;
  clearCookie(name: string, options: object): void;
  setHeader(name: string, value: string): void;
};
export const options = {
  httpOnly: true,
  sameSite: "strict",
  path: "/",
  secure: process.env.NODE_ENV === "production",
};
const otpKey = process.env.OTP_SECRET ?? randomBytes(32);
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const mac = (key: string | Buffer, value: string) =>
  createHmac("sha256", key).update(value).digest("hex");
const equal = (a: string, b: string) =>
  a.length === b.length &&
  timingSafeEqual(Buffer.from(a, "ascii"), Buffer.from(b, "ascii"));
function fail(status: number, code: string, field?: string): never {
  throw new HttpException(field ? { code, field } : { code }, status);
}
function input(body: unknown, verify = false) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    fail(400, "INVALID_INPUT", "body");
  const data = body as Record<string, unknown>;
  const extra = Object.keys(data).find(
    (key) => key !== "phone" && !(verify && key === "code"),
  );
  if (extra) fail(400, "INVALID_INPUT", extra);
  function digits(key: string) {
    const value = data[key];
    if (typeof value !== "string") fail(400, "INVALID_INPUT", key);
    return value.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776));
  }
  const phone = digits("phone").replace(/^09/, "+989");
  if (!/^\+989[0-9]{9}$/.test(phone) || phone.length !== 13)
    fail(400, "INVALID_INPUT", "phone");
  const code = verify ? digits("code") : "";
  if (verify && !/^[0-9]{6}$/.test(code)) fail(400, "INVALID_INPUT", "code");
  return { phone, code };
}

export function cookie(header: string | undefined, name: string) {
  return (
    header
      ?.split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1) ?? ""
  );
}
function customerRefreshOptions(lastActivity: Date) {
  return { ...options, expires: new Date(lastActivity.getTime() + 24 * 3600_000) };
}
function setAccess(res: Response, session: Session, role: Role) {
  const minutes = role === "customer" ? 60 : 15;
  const expiry = String(Date.now() + minutes * 60_000);
  res.cookie(
    "access",
    [session.id, expiry, mac(session.accessKey, expiry)].join("."),
    options,
  );
}
async function lockBucket(tx: Prisma.TransactionClient, key: string) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

// Caller holds the bucket lock; successful phone issues share the OTP transaction.
async function reserve(tx: Prisma.TransactionClient, bucket: string, limit: number, seconds: number, res: Response) {
  const now = new Date();
  const events = await tx.authLimitEvent.findMany({
    where: { bucket, expiresAt: { gt: now } },
    orderBy: { expiresAt: "asc" },
    select: { expiresAt: true },
  });
  if (events.length >= limit) {
    res.setHeader("Retry-After", String(Math.ceil((events[0].expiresAt.getTime() - now.getTime()) / 1000)));
    fail(429, "RATE_LIMITED");
  }
  await tx.authLimitEvent.create({ data: { bucket, expiresAt: new Date(now.getTime() + seconds * 1000) } });
}

async function currentSession(
    tx: Prisma.TransactionClient,
    where: { id: string } | { refreshHash: string },
  ) {
    // Lock before checking idle time so concurrent logout and activity are serialized.
    if ("id" in where)
      await tx.$queryRaw`SELECT id FROM "Session" WHERE id = ${where.id} FOR UPDATE`;
    else
      await tx.$queryRaw`SELECT id FROM "Session" WHERE "refreshHash" = ${where.refreshHash} FOR UPDATE`;
    const session = await tx.session.findUnique({
      where,
      include: { user: true },
    });
    if (!session) fail(401, "SESSION_REVOKED");
    const hours = session.user.role === "customer" ? 24 : 16;
    if (Date.now() >= session.lastActivity.getTime() + hours * 3600_000)
      fail(401, "SESSION_EXPIRED");
    return session;
  }

export async function accessSession(tx: Prisma.TransactionClient, header: string) {
    const [id, expiry, signature] = cookie(header, "access").split(".");
    if (!id || !expiry || !signature)
      fail(
        401,
        cookie(header, "refresh") ? "ACCESS_EXPIRED" : "SESSION_REVOKED",
      );

      const session = await currentSession(tx, { id });
      if (
        !/^\d{13}$/.test(expiry) ||
        !/^[a-f0-9]{64}$/.test(signature) ||
        !equal(signature, mac(session.accessKey, expiry))
      )
        fail(401, "SESSION_REVOKED");
      if (Date.now() >= Number(expiry)) fail(401, "ACCESS_EXPIRED");
      return session;
}

export async function touchSession(tx: Prisma.TransactionClient, session: Awaited<ReturnType<typeof accessSession>>, header: string, res: Response) {
  const lastActivity = new Date();
  await tx.session.update({where:{id:session.id},data:{lastActivity}});
  const refresh = cookie(header, "refresh");
  if (session.user.role === "customer" && hash(refresh) === session.refreshHash)
    res.cookie("refresh", refresh, customerRefreshOptions(lastActivity));
}

@Injectable()
export class MockSms {
  send(phone: string, code: string) {
    console.info("[mock-sms]", phone, code);
  }
}

@Controller("auth")
export class AuthController {
  constructor(
    private db: Database,
    private sms: MockSms,
  ) {}

  private async limitOrigin(action: "request" | "verify", ip: string, res: Response) {
    const bucket = action + ":" + hash(ip);
    await this.db.$transaction(async tx => {
      await lockBucket(tx, bucket);
      await tx.authLimitEvent.deleteMany({ where: { expiresAt: { lte: new Date() } } });
      await reserve(tx, bucket, action === "request" ? 10 : 30, 600, res);
    });
  }

  @Post("code/request")
  @HttpCode(200)
  async request(
    @Ip() ip: string,
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.limitOrigin("request", ip, res);
    const { phone } = input(body);
    const code = await this.db.$transaction(async (tx) => {
      await lockBucket(tx, phone);
      const old = await tx.loginCode.findUnique({ where: { phone } });
      const now = new Date();
      if (old) {
        const wait = Math.ceil(
          (old.issuedAt.getTime() + 60_000 - now.getTime()) / 1000,
        );
        if (wait > 0) {
          res.setHeader("Retry-After", String(wait));
          fail(429, "OTP_COOLDOWN");
        }
      }
      await reserve(tx, "phone:" + hash(phone), 5, 3600, res);
      let code: string;
      do {
        code = String(randomInt(1_000_000)).padStart(6, "0");
      } while (old?.digest === mac(otpKey, phone + code));
      const values = {
        digest: mac(otpKey, phone + code),
        issuedAt: now,
        failures: 0,
      };
      await tx.loginCode.upsert({
        where: { phone },
        create: { phone, ...values },
        update: values,
      });
      return code;
    });
    this.sms.send(phone, code);
    return { expiresIn: 180, resendAfter: 60 };
  }

  @Post("code/verify")
  @HttpCode(200)
  async verify(
    @Ip() ip: string,
    @Body() body: unknown,
    @Headers("cookie") header: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.limitOrigin("verify", ip, res);
    const { phone, code } = input(body, true);
    const refresh = randomBytes(32).toString("hex");
    const result = await this.db.$transaction(async (tx) => {
      await lockBucket(tx, phone);
      const row = await tx.loginCode.findUnique({ where: { phone } });
      if (!row?.digest || Date.now() >= row.issuedAt.getTime() + 180_000)
        return "OTP_UNAVAILABLE";
      if (!equal(row.digest, mac(otpKey, phone + code))) {
        const failures = row.failures + 1;
        await tx.loginCode.update({
          where: { phone },
          data: { failures, digest: failures >= 5 ? null : row.digest },
        });
        return failures >= 5 ? "OTP_UNAVAILABLE" : "OTP_INCORRECT";
      }
      await tx.loginCode.update({ where: { phone }, data: { digest: null } });
      const user = await tx.user.upsert({
        where: { phone },
        create: { phone },
        update: {},
      });
      await tx.session.deleteMany({
        where: { refreshHash: hash(cookie(header, "refresh")) },
      });
      const session = await tx.session.create({
        data: {
          userId: user.id,
          accessKey: randomBytes(32).toString("hex"),
          refreshHash: hash(refresh),
          lastActivity: new Date(),
        },
      });
      const token = cookie(header, "cart");
      if (token && user.role === "customer") {
        await tx.cart.updateMany({where:{id:hash(token),ownerId:null}, data:{ownerId:user.id}});
      }
      const browserCart = token && await tx.cart.findUnique({where:{id:hash(token)}});
      return { user, session, clearCart: browserCart && browserCart.ownerId !== user.id };
    });
    if (typeof result === "string") fail(401, result);
    res.cookie("refresh", refresh, result.user.role === "customer"
      ? customerRefreshOptions(result.session.lastActivity) : options);
    if (result.clearCart) res.clearCookie("cart", options);
    setAccess(res, result.session, result.user.role);
    return { user: result.user };
  }

  @Get("me")
  async me(
    @Headers("cookie") header: string,
    @Res({ passthrough: true }) res: Response,
    @Headers("x-user-activity") activity?: string,
  ) {
    if (activity !== undefined && activity !== "1")
      fail(400, "INVALID_INPUT", "X-User-Activity");
    return this.db.$transaction(async (tx) => {
      const session = await accessSession(tx, header);
      if (activity) await touchSession(tx,session,header,res);
      return { user: session.user };
    });
  }

  @Post("refresh")
  @HttpCode(204)
  async refresh(
    @Headers("cookie") header: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.db.$transaction((tx) =>
      currentSession(tx, { refreshHash: hash(cookie(header, "refresh")) }),
    );
    if (session.user.role === "customer")
      res.cookie("refresh", cookie(header, "refresh"), customerRefreshOptions(session.lastActivity));
    setAccess(res, session, session.user.role);
  }

  @Post("logout")
  @HttpCode(204)
  async logout(
    @Headers("cookie") header: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = cookie(header, "cart");
    await this.db.$transaction(async tx => {
      const refreshHash = hash(cookie(header, "refresh"));
      const session = await tx.session.findUnique({where:{refreshHash}});
      await tx.session.deleteMany({where:{refreshHash}});
      if (token) {
        // Logout also ends this browser cart when its session cookie has expired.
        await tx.cart.deleteMany({where:{id:hash(token), ...(session ? {ownerId:session.userId} : {})}});
      }
    });
    if (token) res.clearCookie("cart", options);
    res.clearCookie("access", options);
    res.clearCookie("refresh", options);
  }
}
