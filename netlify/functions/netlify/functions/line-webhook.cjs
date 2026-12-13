// LINE Webhook受信：送信者のuserIdをログに出す（管理者ID取得用）
exports.handler = async (event) => {
  try {
    const payload = JSON.parse(event.body || '{}');
    for (const ev of payload.events || []) {
      console.log('LINE event userId:', ev.source?.userId, 'type:', ev.type);
    }
  } catch (e) {
    console.log('parse error', String(e));
  }
  return { statusCode: 200, body: 'ok' };
};
