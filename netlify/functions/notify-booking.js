export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
  try {
    const payload = JSON.parse(event.body || '{}');
    const rec = payload.record || payload;
    const old = payload.old_record || {};
    const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const adminId = process.env.LINE_ADMIN_USER_ID;
    if (!token || !adminId) return { statusCode: 500, body: JSON.stringify({ok:false}) };
    let text = '';
    if (payload.type === 'INSERT') {
      text = `【カフェスタ】新しい予約リクエスト\n日時：${rec.booking_date || rec.lesson_date || ''} ${rec.time_slot || rec.time_label || ''}\n科目：${rec.subject || ''}\n講師承認待ちです。講師へ確認をお願いします。`;
    } else if (rec.status === 'confirmed' && old.status !== 'confirmed') {
      text = `【カフェスタ】予約が確定しました\n日時：${rec.booking_date || rec.lesson_date || ''} ${rec.time_slot || rec.time_label || ''}\n科目：${rec.subject || ''}\n受講生へ確定連絡をお願いします。`;
    } else if (rec.status === 'completed' && old.status !== 'completed') {
      text = `【カフェスタ】指導完了・指導記録\n日時：${rec.booking_date || rec.lesson_date || ''} ${rec.time_slot || rec.time_label || ''}\n科目：${rec.subject || ''}\n記録：${rec.lesson_report || ''}\n保護者へ連絡をお願いします。`;
    } else {
      return { statusCode: 200, body: JSON.stringify({ok:true, skipped:true}) };
    }
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to: adminId, messages: [{ type: 'text', text }] }),
    });
    return { statusCode: res.ok ? 200 : 500, body: JSON.stringify({ok: res.ok}) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ok:false}) };
  }
};
