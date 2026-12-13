// netlify/functions/verify-admin-passcode.js
import crypto from "crypto";

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const expectedCode = process.env.ADMIN_PASSCODE;
  const signingSecret = process.env.ADMIN_TOKEN_SECRET;
  if (!expectedCode || !signingSecret) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server auth is not configured" }) };
  }

  let submitted = "";
  try {
    const body = JSON.parse(event.body || "{}");
    submitted = typeof body.passcode === "string" ? body.passcode : "";
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid JSON" }) };
  }

  const a = Buffer.from(submitted, "utf8");
  const b = Buffer.from(expectedCode, "utf8");
  const isMatch = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!isMatch) {
    return { statusCode: 401, body: JSON.stringify({ ok: false, error: "Invalid passcode" }) };
  }

  const exp = Date.now() + 1000 * 60 * 60 * 4; // 4時間有効
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", signingSecret).update(payload).digest("base64url");

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ok: true, token: `${payload}.${sig}`, exp }),
  };
}
