// netlify/functions/admin-cafes.js
// 提携カフェ管理API。anonにselect/updateを開けず、
// verify-admin-passcode が発行した署名トークンを検証してから
// service role キーで cafes テーブルを読み書きする。
//
// 必要な環境変数（Netlify）:
//   ADMIN_TOKEN_SECRET        … 既存（verify-admin-passcode と共通）
//   SUPABASE_SERVICE_ROLE_KEY … 新規追加が必要（Supabase の service_role / secret キー）
//   SUPABASE_URL              … 任意。無ければ既存の VITE_SUPABASE_URL を使う
import crypto from "crypto";

const COLUMNS = [
  "id", "created_at", "store_name", "category", "owner_name", "email",
  "phone", "area", "address", "business_hours", "available_days",
  "study_seats", "amenities", "order_rule", "photo_url", "notes", "status",
].join(",");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["pending", "approved", "rejected"]);

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(body),
  };
}

// verify-admin-passcode.js と同じ形式のトークンを検証する
function verifyToken(token, secret) {
  if (typeof token !== "string") return false;
  const [payload, sig, ...rest] = token.split(".");
  if (!payload || !sig || rest.length) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.role === "admin" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

function supabaseHeaders(key) {
  // 新形式の secret キー（sb_secret_...）は apikey ヘッダのみ。
  // 旧形式の service_role JWT は apikey + Authorization の両方。
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
  return headers;
}

export async function handler(event) {
  if (event.httpMethod !== "POST") return json(405, { error: "Method Not Allowed" });

  const signingSecret = process.env.ADMIN_TOKEN_SECRET;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  if (!signingSecret || !serviceKey || !supabaseUrl) {
    return json(500, { error: "Server is not configured" });
  }

  const auth = event.headers.authorization || event.headers.Authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!verifyToken(token, signingSecret)) {
    return json(401, { ok: false, error: "Unauthorized" });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON" });
  }

  const headers = supabaseHeaders(serviceKey);

  try {
    if (body.action === "list") {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/cafes?select=${COLUMNS}&order=created_at.desc`,
        { headers }
      );
      if (!res.ok) return json(502, { error: "Failed to load cafes" });
      const cafes = await res.json();
      return json(200, { ok: true, cafes });
    }

    if (body.action === "update") {
      if (!UUID_RE.test(body.id || "") || !STATUSES.has(body.status)) {
        return json(400, { error: "Invalid id or status" });
      }
      const res = await fetch(
        `${supabaseUrl}/rest/v1/cafes?id=eq.${body.id}&select=${COLUMNS}`,
        {
          method: "PATCH",
          headers: { ...headers, Prefer: "return=representation" },
          body: JSON.stringify({ status: body.status }),
        }
      );
      if (!res.ok) return json(502, { error: "Failed to update cafe" });
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) return json(404, { error: "Cafe not found" });
      return json(200, { ok: true, cafe: rows[0] });
    }

    return json(400, { error: "Unknown action" });
  } catch {
    return json(502, { error: "Upstream error" });
  }
}
