// netlify/functions/admin-tutors.js
// 講師管理API。anonにselect/updateを開けず、
// verify-admin-passcode が発行した署名トークンを検証してから
// service role キーで tutors / lesson_sessions を読み書きする。
// 口座情報（bank_*）と line_user_id は一切返さない。
//
// 必要な環境変数（Netlify、店舗側と共通で設定済み）:
//   ADMIN_TOKEN_SECRET / SUPABASE_SERVICE_ROLE_KEY / (SUPABASE_URL | VITE_SUPABASE_URL)
import crypto from "crypto";

const TUTOR_COLUMNS = [
  "id", "name", "full_name", "email", "gender", "university", "high_school",
  "grades", "subjects", "areas", "avatar_url", "bio", "status", "created_at",
].join(",");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["pending", "approved", "rejected"]);
const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(body),
  };
}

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
  const rest = `${supabaseUrl}/rest/v1`;

  try {
    if (body.action === "list") {
      const res = await fetch(`${rest}/tutors?select=${TUTOR_COLUMNS}&order=created_at.desc`, { headers });
      if (!res.ok) return json(502, { error: "Failed to load tutors" });
      return json(200, { ok: true, tutors: await res.json() });
    }

    if (body.action === "updateStatus") {
      if (!UUID_RE.test(body.id || "") || !STATUSES.has(body.status)) {
        return json(400, { error: "Invalid id or status" });
      }
      const res = await fetch(`${rest}/tutors?id=eq.${body.id}&select=${TUTOR_COLUMNS}`, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({ status: body.status }),
      });
      if (!res.ok) return json(502, { error: "Failed to update tutor" });
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) return json(404, { error: "Tutor not found" });
      return json(200, { ok: true, tutor: rows[0] });
    }

    if (body.action === "uploadAvatar") {
      const ext = IMAGE_TYPES[body.contentType];
      if (!UUID_RE.test(body.id || "") || !ext || typeof body.dataBase64 !== "string") {
        return json(400, { error: "Invalid image" });
      }
      const buf = Buffer.from(body.dataBase64, "base64");
      if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) {
        return json(400, { error: "Image too large (max 3MB)" });
      }
      const path = `${body.id}/${Date.now()}.${ext}`;
      const upHeaders = { apikey: serviceKey, "Content-Type": body.contentType, "x-upsert": "true" };
      if (!serviceKey.startsWith("sb_secret_")) upHeaders.Authorization = `Bearer ${serviceKey}`;
      const up = await fetch(`${supabaseUrl}/storage/v1/object/tutor-avatars/${path}`, {
        method: "POST",
        headers: upHeaders,
        body: buf,
      });
      if (!up.ok) return json(502, { error: "Failed to upload photo" });
      const publicUrl = `${supabaseUrl}/storage/v1/object/public/tutor-avatars/${path}`;
      const res = await fetch(`${rest}/tutors?id=eq.${body.id}&select=${TUTOR_COLUMNS}`, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({ avatar_url: publicUrl }),
      });
      if (!res.ok) return json(502, { error: "Failed to save photo" });
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) return json(404, { error: "Tutor not found" });
      return json(200, { ok: true, tutor: rows[0] });
    }

    if (body.action === "sales") {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(body.month || "")) {
        return json(400, { error: "Invalid month" });
      }
      const [y, m] = body.month.split("-").map(Number);
      const start = `${body.month}-01`;
      const endDate = new Date(Date.UTC(y, m, 1));
      const end = endDate.toISOString().slice(0, 10);
      const q = `select=tutor_id,student_fee,tutor_payout,status,lesson_date&status=eq.completed&lesson_date=gte.${start}&lesson_date=lt.${end}`;
      const res = await fetch(`${rest}/lesson_sessions?${q}`, { headers });
      if (!res.ok) return json(502, { error: "Failed to load sales" });
      return json(200, { ok: true, sessions: await res.json() });
    }

    if (body.action === "addSession") {
      const fee = Number(body.studentFee);
      const payout = Number(body.tutorPayout);
      if (
        !UUID_RE.test(body.tutorId || "") ||
        !/^\d{4}-\d{2}-\d{2}$/.test(body.lessonDate || "") ||
        !Number.isInteger(fee) || fee < 0 || fee > 10000000 ||
        !Number.isInteger(payout) || payout < 0 || payout > 10000000
      ) {
        return json(400, { error: "Invalid session" });
      }
      const res = await fetch(`${rest}/lesson_sessions`, {
        method: "POST",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify([{
          tutor_id: body.tutorId,
          lesson_date: body.lessonDate,
          student_fee: fee,
          tutor_payout: payout,
          status: "completed",
        }]),
      });
      if (!res.ok) return json(502, { error: "Failed to save session" });
      return json(200, { ok: true });
    }

    return json(400, { error: "Unknown action" });
  } catch {
    return json(502, { error: "Upstream error" });
  }
}
