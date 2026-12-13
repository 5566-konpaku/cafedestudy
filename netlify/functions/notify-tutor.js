// Supabase Database Webhook (tutors INSERT) を受け取り、管理者のLINEへ通知する
export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
  try {
    const payload = JSON.parse(event.body || '{}');
    const record = payload.record || payload;
    const name = record.name || record.full_name || '（氏名未入力）';
    const university = record.university || record.school || '';
    const text = ['【カフェスタ】新規講師登録がありました', `氏名: ${name}`, university ? `大学: ${university}` : null, '管理画面: https://lively-pothos-e61c0a.netlify.app/admin-tutors.html'].filter(Boolean).join('\n');
    const res = await fetch('https://api.line.me/v2/bot/message/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}` }, body: JSON.stringify({ to: process.env.LINE_ADMIN_USER_ID, messages: [{ type: 'text', text }] }) });
    if (!res.ok) return { statusCode: 502, body: JSON.stringify({ ok: false, error: await res.text() }) };
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) { return { statusCode: 500, body: JSON.stringify({ ok: false, error: String(err) }) }; }
};
