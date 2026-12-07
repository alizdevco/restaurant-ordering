const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("../dist/generated/prisma/client");
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const connect = (url) =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

test("auth contract on isolated PostgreSQL", async (t) => {
  const name = "auth_test_" + randomUUID().replaceAll("-", "");
  const url = new URL(process.env.DATABASE_URL);
  const admin = connect(url.href);
  await admin.$executeRawUnsafe("CREATE DATABASE " + name);
  url.pathname = "/" + name;
  const db = connect(url.href);
  let server;
  t.after(async () => {
    if (server && server.exitCode === null && server.signalCode === null) {
      const stopped = once(server, "exit");
      server.kill();
      await stopped;
    }
    await db.$disconnect();
    await admin.$executeRawUnsafe("DROP DATABASE " + name);
    await admin.$disconnect();
  });
  const env = {
    ...process.env,
    DATABASE_URL: url.href,
    PORT: "31987",
    LISTEN_HOST: "127.0.0.1",
  };
  execFileSync(
    process.execPath,
    [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
    { env },
  );
  server = spawn(process.execPath, ["dist/main.js"], { env });
  let log = "";
  server.stdout.on("data", (chunk) => {
    log += chunk;
  });
  server.stderr.resume();
  const base = "http://127.0.0.1:" + env.PORT + "/auth/";
  for (let i = 0; !log.includes("Nest application successfully started"); i++) {
    if (i > 120 || server.exitCode !== null)
      throw Error("Test API failed to start");
    await delay(100);
  }
  await t.test("public menu contract", () => require("./menu.cjs")(db, new URL("/menu", base)));
  async function api(path, body, cookies = "", extra = {}) {
    return fetch(base + path, {
      method: path === "me" ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookies,
        ...extra,
      },
      body: body && JSON.stringify(body),
    });
  }
  async function error(response, status, code) {
    assert.equal(response.status, status);
    assert.equal((await response.json()).code, code);
  }
  t.beforeEach(async () => {
    await db.authLimitEvent.deleteMany();
  });
  const phone = "+989123456789";
  const where = { phone };
  const issue = () => api("code/request", { phone });
  const verify = (code) => api("code/verify", { phone, code });
  const age = (ms) =>
    db.loginCode.update({
      where,
      data: { issuedAt: new Date(Date.now() - ms) },
    });
  async function latest() {
    await delay(30);
    return [...log.matchAll(/\[mock-sms\] \+989123456789 (\d{6})/g)].at(-1)[1];
  }
  const jar = (res) =>
    res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
  await t.test("validation, origin and anonymous access", async () => {
    for (const body of [
      {},
      { phone: 123 },
      { phone: "0912" },
      { phone, role: "admin" },
    ])
      await error(await api("code/request", body), 400, "INVALID_INPUT");
    await error(
      await api("code/verify", { phone, code: 123456 }),
      400,
      "INVALID_INPUT",
    );
    await error(
      await api("code/request", { phone }, "", {
        Origin: "http://example.invalid",
      }),
      403,
      "ORIGIN_FORBIDDEN",
    );
    await error(await api("me"), 401, "SESSION_REVOKED");
  });
  await t.test("cart and checkout", () => require("./cart.cjs")(db,new URL("/",base),() => log));
  await t.test("purchases, mock settlement and refunds", () => require("./orders.cjs")(db, new URL("/", base), () => log));
  if (process.env.RUN_POSTMAN === "1") await t.test("Postman cart flow", async () => {
    const phone = "+989301234560";
    await api("code/request",{phone});
    await delay(50);
    const code = log.split("[mock-sms] "+phone+" ").at(-1).slice(0,6);
    await require("node:util").promisify(require("node:child_process").execFile)("postman",[
      "collection","run","../postman/restaurant.postman_collection.json","-e","../postman/local.postman_environment.json",
      "-i","Verify","-i","Cart","--env-var","baseUrl="+new URL(base).origin,"--env-var","phone="+phone,"--env-var","code="+code,"--env-var","optionId=tea"
    ]);
    await db.session.deleteMany({where:{user:{phone}}});
  });
  let first, second, user;
  await t.test(
    "normalize, cooldown preserves code, atomic concurrent verification",
    async () => {
      assert.equal(
        (await api("code/request", { phone: "۰۹۱۲۳۴۵۶۷۸۹" })).status,
        200,
      );
      await age(59000);
      const limited = await issue();
      assert.equal(limited.headers.get("retry-after"), "1");
      await error(limited, 429, "OTP_COOLDOWN");
      const code = await latest();
      const results = await Promise.all([verify(code), verify(code)]);
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 401]);
      const success = results.find((r) => r.status === 200);
      first = jar(success);
      const menuUrl = new URL("/menu", base);
      const guestMenu = await (await fetch(menuUrl)).json();
      const signedInMenu = await fetch(menuUrl, { headers: { Cookie: first } });
      assert.equal(signedInMenu.status, 200);
      assert.deepEqual(await signedInMenu.json(), guestMenu);
      user = (await success.json()).user;
      assert.equal(user.role, "customer");
      assert.equal(user.phone, phone);
      await error(
        results.find((r) => r.status === 401),
        401,
        "OTP_UNAVAILABLE",
      );
    },
  );
  await t.test(
    "resend boundary, replacement, expiry and fifth failure",
    async () => {
      await age(60000);
      assert.equal((await issue()).status, 200);
      const old = await latest();
      await age(60000);
      assert.equal((await issue()).status, 200);
      await error(await verify(old), 401, "OTP_INCORRECT");
      const code = await latest();
      const wrong = code === "000000" ? "000001" : "000000";
      for (let i = 2; i <= 5; i++)
        await error(
          await verify(wrong),
          401,
          i === 5 ? "OTP_UNAVAILABLE" : "OTP_INCORRECT",
        );
      await error(await verify(code), 401, "OTP_UNAVAILABLE");
      await age(60000);
      await issue();
      await age(180000);
      await error(await verify(await latest()), 401, "OTP_UNAVAILABLE");
    },
  );
  await t.test(
    "returning account, refresh, immediate logout and independent device",
    async () => {
      await issue();
      const login = await verify(await latest());
      second = jar(login);
      assert.deepEqual((await login.json()).user, user);
      assert.deepEqual(
        (await (await api("me", null, first)).json()).user,
        user,
      );
      const renewed = await api("refresh", null, first);
      assert.equal(renewed.status, 204);
      assert.equal((await api("me", null, jar(renewed))).status, 200);
      assert.equal((await api("logout", null, first)).status, 204);
      for (const cookies of [first, ""]) {
        const retry = await api("logout", null, cookies);
        assert.equal(retry.status, 204);
        assert.equal(retry.headers.getSetCookie().length, 2);
      }
      await error(await api("refresh", null, first), 401, "SESSION_REVOKED");
      await error(await api("me", null, first), 401, "SESSION_REVOKED");
      assert.equal((await api("me", null, second)).status, 200);
    },
  );
  await t.test("expired access can refresh without signing in", async () => {
    const session = await db.session.findFirst();
    const expiry = String(Date.now() - 1000);
    const signature = require("node:crypto")
      .createHmac("sha256", session.accessKey)
      .update(expiry)
      .digest("hex");
    await error(
      await api(
        "me",
        null,
        "access=" + [session.id, expiry, signature].join("."),
      ),
      401,
      "ACCESS_EXPIRED",
    );
    assert.equal((await api("refresh", null, second)).status, 204);
  });
  await t.test(
    "customer returns after two hours with only the persistent cookie",
    async () => {
      const refreshOnly = second
        .split("; ")
        .find((c) => c.startsWith("refresh="));
      const lastActivity = new Date(Date.now() - 2 * 3600_000);
      await db.session.updateMany({ data: { lastActivity } });
      await error(await api("me", null, refreshOnly), 401, "ACCESS_EXPIRED");
      const renewed = await api("refresh", null, refreshOnly);
      assert.equal(renewed.status, 204);
      const refreshCookie = renewed.headers
        .getSetCookie()
        .find((c) => c.startsWith("refresh="));
      const expires = Date.parse(/Expires=([^;]+)/.exec(refreshCookie)[1]);
      assert.ok(
        Math.abs(expires - lastActivity.getTime() - 24 * 3600_000) < 1000,
      );
      assert.equal((await api("me", null, jar(renewed))).status, 200);
    },
  );
  if (process.env.RUN_POSTMAN === "1")
    await t.test("Postman Issue and Session folders", async () => {
      const run = require("node:util").promisify(
        require("node:child_process").execFile,
      );
      await age(60000);
      const args = [
        "collection",
        "run",
        "../postman/auth.postman_collection.json",
        "-e",
        "../postman/local.postman_environment.json",
        "--env-var",
        "baseUrl=" + base.replace("/auth/", ""),
        "-i",
      ];
      await run("postman", [...args, "Issue"]);
      await run("postman", [
        ...args,
        "Session",
        "--env-var",
        "code=" + (await latest()),
      ]);
    });
  await t.test(
    "preassigned staff and admin sign in with their existing role",
    async () => {
      for (const role of ["customer", "staff", "admin"]) {
        const serverStart = Date.parse((await fetch(new URL('/',base))).headers.get('date'));
        const expected = await db.user.update({ where, data: { role } });
        await age(60000);
        assert.equal((await issue()).status, 200);
        const login = await verify(await latest());
        assert.equal(login.status, 200);
        assert.deepEqual((await login.json()).user, expected);
        const refreshCookie = login.headers
          .getSetCookie()
          .find((c) => c.startsWith("refresh="));
        assert.equal(refreshCookie.includes("Expires="), role === "customer");
        const renewed = await api("refresh", null, jar(login));
        assert.equal(renewed.status, 204);
        const lifetime = (role === "customer" ? 60 : 15) * 60_000;
        for (const response of [login, renewed]) {
          const access = response.headers
            .getSetCookie()
            .find((value) => value.startsWith("access="));
          const expiry = Number(access.split(".")[1]);
          // Both bounds come from the API clock. HTTP Date has whole-second precision.
          const issuedAt = expiry - lifetime;
          const responseTime = Date.parse(response.headers.get("date"));
          assert.ok(issuedAt >= serverStart && issuedAt < responseTime + 1000);
        }
        assert.equal((await api("logout", null, jar(login))).status, 204);
      }
    },
  );
  await t.test(
    "independent source windows and successful phone quota",
    async () => {
      await age(60000);
      for (let i = 0; i < 5; i++) {
        assert.equal((await issue()).status, 200);
        await age(60000);
      }
      const limited = await issue();
      assert.ok(Number(limited.headers.get("retry-after")) > 600);
      await error(limited, 429, "RATE_LIMITED");
      for (let i = 0; i < 4; i++)
        assert.equal(
          (await api("code/request", { phone: "+98911111111" + i })).status,
          200,
        );
      await error(
        await api("code/request", { phone }, "", {
          "X-Forwarded-For": "203.0.113.1",
        }),
        429,
        "RATE_LIMITED",
      );
      for (let i = 0; i < 30; i++)
        await error(
          await api("code/verify", { phone: "+989000000001", code: "000000" }),
          401,
          "OTP_UNAVAILABLE",
        );
      const latestCode = await latest();
      await error(await verify(latestCode), 429, "RATE_LIMITED");
      assert.equal((await db.loginCode.findUnique({ where })).failures, 0);
      await db.authLimitEvent.updateMany({
        data: { expiresAt: new Date(Date.now() - 1) },
      });
      const login = await verify(latestCode);
      assert.equal(login.status, 200);
      await api("logout", null, jar(login));
      assert.equal((await issue()).status, 200);
    },
  );
  await t.test(
    "role, background polling, explicit activity and idle limits",
    async () => {
      for (const [role, hours] of [
        ["customer", 24],
        ["staff", 16],
        ["admin", 16],
      ]) {
        await db.user.update({ where, data: { role } });
        const time = new Date(Date.now() - 300000);
        await db.session.updateMany({ data: { lastActivity: time } });
        assert.equal(
          (await (await api("me", null, second)).json()).user.role,
          role,
        );
        assert.equal((await api("refresh", null, second)).status, 204);
        assert.equal(
          (await db.session.findFirst()).lastActivity.getTime(),
          time.getTime(),
        );
        const active = await api("me", null, second, {
          "X-User-Activity": "1",
        });
        assert.equal(active.status, 200);
        assert.equal(
          active.headers.getSetCookie().some((c) => c.includes("Expires=")),
          role === "customer",
        );
        assert.ok((await db.session.findFirst()).lastActivity > time);
        await db.session.updateMany({
          data: { lastActivity: new Date(Date.now() - hours * 3600000) },
        });
        await error(await api("refresh", null, second), 401, "SESSION_EXPIRED");
        const menu = await fetch(new URL("/menu", base), { headers: { Cookie: second } });
        assert.equal(menu.status, 200);
        assert.equal((await menu.json()).categories.length, 2);
      }
      assert.equal((await api("logout", null, second)).status, 204);
    },
  );
});
