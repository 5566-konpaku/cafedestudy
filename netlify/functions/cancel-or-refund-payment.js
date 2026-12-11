// netlify/functions/cancel-or-refund-payment.js
const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { paymentIntentId, paymentMethodType = 'card' } = JSON.parse(event.body || '{}');

    if (!paymentIntentId || String(paymentIntentId).startsWith('pi_demo_')) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          ok: true,
          demo: true,
          paymentStatus: paymentMethodType === 'paypay' ? 'refunded' : 'cancelled',
        }),
      };
    }

    if (paymentMethodType === 'card') {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (intent.status === 'requires_capture' || intent.status === 'requires_payment_method' || intent.status === 'requires_confirmation') {
        await stripe.paymentIntents.cancel(paymentIntentId);
      }
      return {
        statusCode: 200,
        body: JSON.stringify({ ok: true, paymentStatus: 'cancelled' }),
      };
    }

    // PayPay の場合は返金処理（Refund）を実行
    await stripe.refunds.create({
      payment_intent: paymentIntentId,
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, paymentStatus: 'refunded' }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'キャンセル・返金処理に失敗しました。' }),
    };
  }
};
