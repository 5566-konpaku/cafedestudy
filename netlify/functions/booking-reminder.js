export const config = { schedule: '0 * * * *' };
export default async () => {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  const admin = process.env.LINE_ADMIN_USER_ID;
  if (!url || !key) return new Response('skip');
  const res = await fetch(`${url}/rest/v1/bookings?status=eq.pending&select=id,created_at,booking_date,time_slot,subject`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  const rows = res.ok ? await res.json() : [];
  const now = Date.now();
  for (const r of rows) {
    const ageH = (now - new Date(r.created_at).getTime()) / 3600000;
    let text = '';
    if (ageH >= 3) {
      await fetch(`${url}/rest/v1/bookings?id=eq.${r.id}`, { method: 'PATCH', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'cancelled' }) });
      text = `【カフェスタ】承認待ち3時間経過のため自動キャンセルしました\n日時：${r.booking_date || ''} ${r.time_slot || ''} 科目：${r.subject || ''}`;
    } else if (ageH >= 1) {
      text = `【カフェスタ】承認待ちリマインド（1時間経過）\n日時：${r.booking_date || ''} ${r.time_slot || ''} 科目：${r.subject || ''}\n講師へ確認をお願いします。`;
    }
    if (text && token && admin) {
      await fetch('https://api.line.me/v2/bot/message/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ to: admin, messages: [{ type: 'text', text }] }) });
    }
  }
  return new Response('ok');
};
