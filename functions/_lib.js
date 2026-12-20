// Shared validation. Talk-first: product subtotal only, no deposit due,
// no shipping/import payable. Clothing deposit: none, confirmed Dec 20 2026.
import catalogue from './_catalogue.json';

export const CONFIG = {
  // Deposit copy in cart: OFF for all types until Takeshi approves mixed-cart
  // wording. Product pages keep existing watch/accessory deposit lines.
  showDepositInCart: false,
  clothingDeposit: false,
  cartRetentionDays: 14,
  abandonedAfterHours: 24,
  gcashNumber: '+63 952 411 1556', // StilHaus number for now, may change to Al
  gcashName: null, // never invent; say account name shown in GCash app
  adminEmail: 'ta.stilhaus@gmail.com',
  notifyEmail: 'ta.stilhaus@gmail.com',
};

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function validateItems(raw) {
  if (!Array.isArray(raw) || raw.length > 30) throw new Error('invalid items');
  const items = [];
  let subtotalPhp = 0, subtotalEur = 0, count = 0;
  for (const r of raw) {
    const product = catalogue.items[String(r.slug || '')];
    if (!product) throw new Error('unknown product: ' + r.slug);
    const colour = String(r.colour || '');
    const variant = product.variants.find(v => v.name === colour) || (colour === '' ? product.variants[0] : null);
    if (!variant) throw new Error('unknown colour for ' + r.slug);
    const size = String(r.size || '');
    if (variant.sizes.length) {
      if (!variant.sizes.includes(size)) throw new Error('size required/invalid for ' + r.slug);
      if (variant.soldout.includes(size)) throw new Error('size sold out for ' + r.slug);
    }
    const qty = Math.max(1, Math.min(10, parseInt(r.qty, 10) || 1));
    const pricePhp = variant.pricePhp ?? product.pricePhp;
    const priceEur = variant.priceEur ?? product.priceEur;
    items.push({ slug: product.slug, type: product.type, name: product.name, colour, size, qty, pricePhp, priceEur });
    subtotalPhp += pricePhp * qty; subtotalEur += priceEur * qty; count += qty;
  }
  return { items, subtotalPhp, subtotalEur: Math.round(subtotalEur * 100) / 100, count };
}

export async function rateLimit(env, key, limit = 60, windowSec = 3600) {
  // Hook: use Cloudflare rate limiting binding / KV in production.
  // Staging: no-op when binding absent.
  if (!env.RATE_LIMITER) return true;
  const { success } = await env.RATE_LIMITER.limit({ key });
  return success;
}

export async function verifyTurnstile(env, token, ip) {
  // Secret set in Pages env as TURNSTILE_SECRET_KEY (legacy name also accepted).
  // Fail closed: no secret or no token means no order request is saved.
  const secret = env.TURNSTILE_SECRET_KEY || env.TURNSTILE_SECRET;
  if (!secret || !token) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret, response: token, remoteip: ip }),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.success) return false;
  // Widget domains: tastilhaus.pages.dev (covers preview *.tastilhaus.pages.dev).
  const host = String(data.hostname || '');
  return host === 'tastilhaus.pages.dev' || host.endsWith('.tastilhaus.pages.dev');
}


export async function notifyNewRequest(env, req) {
  // Email ta.stilhaus@gmail.com for Gmail app notification. No Telegram.
  // Hook: NOTIFY_WEBHOOK_URL = Apps Script web app URL (see notification/).
  // ORDER_NOTIFY_WEBHOOK_SECRET, if set, is sent in the JSON body (Apps
  // Script doPost cannot read custom headers) and as a header for other
  // receivers. Secret lives only in Pages secret + Script Properties.
  // Notification failure must never fail the saved order request.
  if (!env.NOTIFY_WEBHOOK_URL) return;
  try {
    const secret = env.ORDER_NOTIFY_WEBHOOK_SECRET || '';
    const headers = { 'content-type': 'application/json' };
    if (secret) headers['x-stilhaus-webhook-secret'] = secret;
    await fetch(env.NOTIFY_WEBHOOK_URL, {
      method: 'POST', headers,
      body: JSON.stringify({
        to: CONFIG.notifyEmail,
        subject: 'StilHaus cart request ' + req.requestId,
        secret,
        request: req,
      }),
    });
  } catch (_) { /* order already saved, notification is best-effort */ }
}
