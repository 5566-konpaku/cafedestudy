// netlify/functions/capture-payment.js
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
          paymentStatus: 'captured',
        }),
      };
    }

    if (paymentMethodType === 'card') {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (intent.status === 'requires_capture') {
        await stripe.paymentIntents.capture(paymentIntentId);
      }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        ok: true,
        paymentStatus: 'captured',
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || '売上確定に失敗しました。' }),
    };
  }
};
