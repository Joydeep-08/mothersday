export async function onRequestPost({ env }) {
  try {
    // Create a Razorpay order server-side
    // This keeps your Key ID + Secret on the server only
    const credentials = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_SECRET}`);

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: 4900,       // paise = ₹49
        currency: 'INR',
        receipt: 'surprise_' + Date.now(),
      }),
    });

    const order = await res.json();

    if (!order.id) {
      return Response.json({ error: 'order creation failed', detail: order }, { status: 500 });
    }

    // Only expose the order_id and amount to frontend — never the secret
    return Response.json({ orderId: order.id, amount: order.amount, currency: order.currency });

  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}