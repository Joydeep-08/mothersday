export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const { name, from, finalMsg, messages, photos, paymentId, orderId, signature } = body;

    if (!name) {
      return Response.json({ error: 'name required' }, { status: 400 });
    }

    // ── Verify Razorpay signature ──────────────────────────────────────────
    // signature = HMAC-SHA256(order_id + "|" + payment_id, secret)
    if (!paymentId || !orderId || !signature) {
      return Response.json({ error: 'payment proof missing' }, { status: 402 });
    }

    const expectedSig = await hmacSha256(
      env.RAZORPAY_SECRET,         // set this in Pages → Settings → Environment Variables
      `${orderId}|${paymentId}`
    );

    if (expectedSig !== signature) {
      return Response.json({ error: 'payment verification failed' }, { status: 402 });
    }
    // ── Payment verified ───────────────────────────────────────────────────

    // Prevent reuse — check if this payment was already used
    const used = await env.SURPRISES.get(`used_${paymentId}`);
    if (used) {
      return Response.json({ error: 'payment already used' }, { status: 402 });
    }

    // Mark payment as used (store for 30 days)
    await env.SURPRISES.put(`used_${paymentId}`, '1', {
      expirationTtl: 60 * 60 * 24 * 30,
    });

    // Save surprise data with 7-day TTL
    const id = Math.random().toString(36).slice(2, 6) + Math.random().toString(36).slice(2, 6);
    await env.SURPRISES.put(id, JSON.stringify({ name, from, finalMsg, messages, photos }), {
      expirationTtl: 60 * 60 * 24 * 7,
    });

    return Response.json({ id });

  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// ── HMAC-SHA256 using Web Crypto (available in Workers/Pages) ──────────────
async function hmacSha256(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}