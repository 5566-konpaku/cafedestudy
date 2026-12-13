// netlify/functions/notify-cafe.js
// Supabase Database Webhook (public.cafes INSERT) -> LINE push to admin.
// Reuses the same env vars as notify-tutor.js:
//   LINE_CHANNEL_ACCESS_TOKEN, LINE_ADMIN_USER_ID
export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: 'Bad Request' };
  }

  const record = payload.record || payload.new || payload || {};
  const lines = [
    '新規の提携カフェ登録がありました',
    record.store_name ? `店舗名：${record.store_name}` : null,
    record.category ? `業態：${record.category}` : null,
    record.area ? `エリア：${record.area}` : null,
    record.owner_name ? `担当者：${record.owner_name}` : null,
    record.phone ? `電話：${record.phone}` : null,
    record.email ? `メール：${record.email}` : null,
    'Supabaseのcafesテーブルで内容を確認してください。',
  ].filter(Boolean);

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      to: process.env.LINE_ADMIN_USER_ID,
      messages: [{ type: 'text', text: lines.join('\n') }],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error('LINE push failed', res.status, detail);
    return { statusCode: 502, body: 'LINE push failed' };
  }

  return { statusCode: 200, body: JSON.stringify({ ok: true }) };
};
