// netlify/functions/create-payment.js
const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const {
      amount,
      paymentMethodType = 'card',
      paymentMethodId = null,
      returnUrl = '',
      metadata = {},
    } = JSON.parse(event.body || '{}');

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount < 50) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: '決済金額が不正です。' }),
      };
    }

    // クレジットカード：仮決済（manual capture）で与信枠を確保
    if (paymentMethodType === 'card') {
      const intentParams = {
        amount: Math.round(numericAmount),
        currency: 'jpy',
        payment_method_types: ['card'],
        capture_method: 'manual',
        metadata: {
          ...metadata,
          payment_method: 'card',
        },
      };

      if (paymentMethodId) {
        intentParams.payment_method = paymentMethodId;
        intentParams.confirm = true;
        if (returnUrl) {
          intentParams.return_url = returnUrl;
        }
      }

      const paymentIntent = await stripe.paymentIntents.create(intentParams);

      return {
        statusCode: 200,
        body: JSON.stringify({
          paymentIntentId: paymentIntent.id,
          clientSecret: paymentIntent.client_secret,
          paymentStatus: 'authorized',
        }),
      };
    }

    // PayPay：即時決済（自動キャプチャー）で決済Intentを作成
    if (paymentMethodType === 'paypay') {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(numericAmount),
        currency: 'jpy',
        payment_method_types: ['paypay'],
        metadata: {
          ...metadata,
          payment_method: 'paypay',
        },
      });

      return {
        statusCode: 200,
        body: JSON.stringify({
          paymentIntentId: paymentIntent.id,
          clientSecret: paymentIntent.client_secret,
          paymentStatus: 'paypay_pending_confirm',
        }),
      };
    }

    return {
      statusCode: 400,
      body: JSON.stringify({ error: '未対応の決済方法です。' }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || '決済作成に失敗しました。' }),
    };
  }
};
