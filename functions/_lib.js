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
  let subtotalPhp = 0, subtotalEur = 0, watchDepositPhp = 0, watchDepositEur = 0, fullPaymentPhp = 0, fullPaymentEur = 0, count = 0;
  for (const r of raw) {
    const product = catalogue.items[String(r.slug || '')];
    if (!product) throw new Error('unknown product: ' + r.slug);
    const colour = String(r.colour || '');
    const cleanColour = colour.trim().toLowerCase();
    const variant = product.variants.find(v => v.name === colour) ||
      product.variants.find(v => String(v.name || '').trim().toLowerCase() === cleanColour) ||
      (colour.trim() === '' ? product.variants[0] : null);
    if (!variant) throw new Error('unknown colour for ' + r.slug);
    let size = String(r.size || '');
    if (variant.sizes.length) {
      if (variant.sizes.length === 1 && !size.trim()) size = variant.sizes[0];
      const cleanSize = size.trim().toLowerCase();
      let canonicalSize = variant.sizes.find(s => String(s).trim().toLowerCase() === cleanSize);
      if (!canonicalSize && variant.sizes.length === 1 && size.trim()) {
        const genericSize = cleanSize.replace(/[\s/-]/g, '');
        if (['onesize', 'one', 'os', 'freesize', 'unisize', 'onesizefitsall'].includes(genericSize)) {
          canonicalSize = variant.sizes[0];
        }
      }
      if (!canonicalSize) throw new Error('size required/invalid for ' + r.slug);
      if (variant.soldout.some(s => String(s).trim().toLowerCase() === String(canonicalSize).trim().toLowerCase())) throw new Error('size sold out for ' + r.slug);
      size = canonicalSize;
    } else if (product.type !== 'watches' && !size.trim()) size = 'One Size';
    const qty = Math.max(1, Math.min(10, parseInt(r.qty, 10) || 1));
    const pricePhp = variant.pricePhp ?? product.pricePhp;
    const priceEur = variant.priceEur ?? product.priceEur;
    const linePhp = pricePhp * qty, lineEur = priceEur * qty;
    const depositRate = product.type === 'watches' ? (pricePhp > 100000 ? 0.5 : 0.3) : 1;
    const depositPhp = product.type === 'watches' ? Math.round(linePhp * depositRate) : linePhp;
    const depositEur = Math.round(lineEur * depositRate * 100) / 100;
    items.push({ slug: product.slug, type: product.type, name: String(product.name || '').replace(/\s*[·|–-]\s*Stilhaus\s*$/i, '').trim(), colour, size, qty, pricePhp, priceEur, depositRate, depositPhp, depositEur });
    subtotalPhp += linePhp; subtotalEur += lineEur; count += qty;
    if (product.type === 'watches') { watchDepositPhp += depositPhp; watchDepositEur += depositEur; }
    else { fullPaymentPhp += linePhp; fullPaymentEur += lineEur; }
  }
  subtotalEur = Math.round(subtotalEur * 100) / 100;
  watchDepositEur = Math.round(watchDepositEur * 100) / 100;
  fullPaymentEur = Math.round(fullPaymentEur * 100) / 100;
  const depositDuePhp = watchDepositPhp + fullPaymentPhp, depositDueEur = Math.round((watchDepositEur + fullPaymentEur) * 100) / 100;
  return { items, subtotalPhp, subtotalEur, count, watchDepositPhp, watchDepositEur, fullPaymentPhp, fullPaymentEur, depositDuePhp, depositDueEur, remainderPhp: subtotalPhp - depositDuePhp, remainderEur: Math.round((subtotalEur - depositDueEur) * 100) / 100 };
}

export async function rateLimit(env, key, limit = 60, windowSec = 3600) {
  // Hook: use Cloudflare rate limiting binding / KV in production.
  // Staging: no-op when binding absent.
  if (!env.RATE_LIMITER) return true;
  const { success } = await env.RATE_LIMITER.limit({ key });
  return success;
}

export async function verifyTurnstile(env, token, ip) {
  const secret = env.TURNSTILE_SECRET_KEY || env.TURNSTILE_SECRET;
  if (!secret || !token) return { ok: false, codes: [!secret ? 'missing-secret' : 'missing-token'] };
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  const host = String(data.hostname || '');
  const hostOk = host === 'tastilhaus.pages.dev' || host.endsWith('.tastilhaus.pages.dev');
  return { ok: !!data.success && hostOk, codes: data['error-codes'] || (hostOk ? [] : ['hostname:' + host]) };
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
        ...(req.cartNumber ? {
          cartNumber: req.cartNumber,
          customerName: req.customerName,
          contactApp: req.contactApp,
          contact: req.contact,
          customerEmail: req.customerEmail,
          customerConfirmationSubject: req.customerConfirmationSubject,
          customerConfirmationBody: req.customerConfirmationBody,
          sendCustomerConfirmation: req.sendCustomerConfirmation === true,
          customerReplyText: req.customerReplyText,
          readyToSendReplyBlock: req.readyToSendReplyBlock,
        } : {}),
      }),
    });
  } catch (_) { /* order already saved, notification is best-effort */ }
}

export function customerReply(o) {
  // Takeshi's approved copy-paste reply (Jan 2 Sync Chat, 17:38 CET). Never sent to customers automatically.
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const items = Array.isArray(o.items) ? o.items : [];
  const hasWatch = items.some(i => i && i.type === 'watches');
  const lines = items.map(i => {
    const qty = Math.max(1, Number(i.qty) || 1);
    const opts = [i.size, i.colour].map(x => String(x || '').trim()).filter(Boolean).join(' / ');
    return '- ' + String(i.name || '') + (opts ? ' - ' + opts : '') + (qty > 1 ? ' x' + qty : '') + ' - PHP ' + fmt(Number(i.pricePhp || 0) * qty);
  });
  const city = String(o.city || '').trim() || 'your city';
  const out = ['Hi ' + String(o.name || '').trim() + ', thanks for reaching out to TA Stilhaus! We received your request (' + o.ref + '):', '', ...lines, 'Items subtotal: PHP ' + fmt(o.subtotalPhp), '', 'How payment works for this order:', '- Amount due to confirm: PHP ' + fmt(o.depositDuePhp)];
  if (hasWatch) out.push('- Remaining watch balance (before shipping from Germany): PHP ' + fmt(o.remainderPhp));
  out.push('- Shipping to ' + city + " and PH import charges are separate - we'll quote and confirm those with you before you pay anything.", '', 'We accept PH bank transfer, SEPA EUR bank transfer, or Wise (quotes stay locked for 24-48 hours once sent).', '', "Checking live European stock for your items now - I'll send the full shipping quote and payment details once confirmed!");
  return out.join('\n');
}
export const READY_REPLY_HEADING = '--- Ready-to-send customer reply ---';
