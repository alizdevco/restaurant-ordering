const assert = require("node:assert/strict");

module.exports = function clients(base, logs) {
  function browser() {
    const cookies = new Map();
    const cartCookieHeaders = [];
    return {
      cookies,
      cartCookieHeaders,
      async send(method, path, body, status = 200) {
        const response = await fetch(new URL(path, base), {
          method,
          headers: {
            "Content-Type": "application/json",
            Cookie: [...cookies].map(([k, v]) => k + "=" + v).join("; "),
          },
          body: body && JSON.stringify(body),
        });
        for (const row of response.headers.getSetCookie()) {
          const [key, value] = row.split(";")[0].split("=");
          if (key === "cart") cartCookieHeaders.push(row);
          if (value) cookies.set(key, value);
          else cookies.delete(key);
        }
        const text = await response.text();
        assert.equal(response.status, status, method + " " + path + " " + text);
        return text && JSON.parse(text);
      },
    };
  }
  async function login(b, phone) {
    await b.send("POST", "/auth/code/request", { phone });
    await new Promise((resolve) => setTimeout(resolve, 30));
    const code = logs()
      .split("[mock-sms] " + phone + " ")
      .at(-1)
      .slice(0, 6);
    return (await b.send("POST", "/auth/code/verify", { phone, code })).user;
  }
  return { browser, login };
};
