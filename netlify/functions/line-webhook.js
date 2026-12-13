export const handler = async (event) => {
  try {
    const payload = JSON.parse(event.body || '{}');
    const url = process.env.VITE_SUPABASE_URL;
    const key = process.env.VITE_SUPABASE_ANON_KEY;
    const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    for (const ev of payload.events || []) {
      const userId = ev.source?.userId;
      const text = (ev.message?.text || '').trim();
      console.log('LINE event userId:', userId, 'type:', ev.type);
      const email = (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0];
      if (!userId || !email || !url || !key) continue;
      let linked = false;
      for (const table of ['tutors', 'cafes']) {
        const res = await fetch(`${url}/rest/v1/${table}?email=eq.${encodeURIComponent(email)}`, {
          method: 'PATCH',
          headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
          body: JSON.stringify({ line_user_id: userId }),
        });
        if (res.ok) {
          const rows = await res.json().catch(() => []);
          if (Array.isArray(rows) && rows.length) linked = true;
        }
      }
      if (token && ev.replyToken) {
        await fetch('https://api.line.me/v2/bot/message/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ replyToken: ev.replyToken, messages: [{ type: 'text', text: linked ? 'LINE連携が完了しました。予約通知をお送りします。' : '登録メールアドレスが見つかりませんでした。登録時のメールアドレスを送ってください。' }] }),
        });
      }
    }
  } catch (e) { console.log('error', String(e)); }
  return { statusCode: 200, body: 'ok' };
};
