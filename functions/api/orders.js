import { json, sha256, validateItems, rateLimit, verifyTurnstile, notifyNewRequest, customerReply, READY_REPLY_HEADING } from '../_lib.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function cartLabel(n) { return 'Cart #' + String(n).padStart(4, '0'); }
function confirmation(name, cartNumber) {
  return `Hi ${name}, thanks for sending ${cartNumber}. We received your items. Al will confirm availability, sizes, shipping, import and payment here shortly.`;
}
async function insertOrder(env, values, emailChannel) {
  const withContactApp = `INSERT INTO orders (order_id,cart_session_hash,customer_name,phone,city,channel,notes,items_json,subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,status,created_at,updated_at,contact_app) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'New cart request',?,?,?)`;
  const base = `INSERT INTO orders (order_id,cart_session_hash,customer_name,phone,city,channel,notes,items_json,subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'New cart request',?,?)`;
  const bind = (sql, ch, notes, app) => {
    const params = [values.id, values.hash, values.name, values.contact, values.city, ch, notes, values.items, values.php, values.eur, values.depositDuePhp, values.remainderPhp, values.now, values.now];
    if (app !== undefined) params.push(app);
    return env.DB.prepare(sql).bind(...params).run();
  };
  let notes = (emailChannel ? 'Contact app: Email' : '') + (values.message ? (emailChannel ? ' | ' : '') + 'Message: ' + values.message : '');
  try { await bind(withContactApp, values.channel, notes, values.channel); return; }
  catch (e) {
    // Older production schemas may not yet have contact_app or may reject email in channel CHECK.
    try { await bind(withContactApp, emailChannel ? 'copy' : values.channel, notes, values.channel); return; }
    catch (e2) {
      try { await bind(base, emailChannel ? 'copy' : values.channel, notes); return; }
      catch (e3) {
        if (emailChannel) { await bind(base, 'copy', notes); return; }
        throw e3;
      }
    }
  }
}
async function sendCustomerEmail(env, to, subject, text, cartNumber, name) {
  if (env.RESEND_API_KEY) {
    try {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: env.CART_EMAIL_FROM || 'TA Stilhaus <ta.stilhaus@gmail.com>', to: [to], reply_to: 'ta.stilhaus@gmail.com', subject, text }) });
      if (r.ok) return 'resend';
    } catch (_) {}
  }
  if (env.CUSTOMER_EMAIL_WEBHOOK_URL) {
    try {
      const r = await fetch(env.CUSTOMER_EMAIL_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'customer_confirmation', to, replyTo: 'ta.stilhaus@gmail.com', subject, text, cartNumber, name, secret: env.ORDER_NOTIFY_WEBHOOK_SECRET || '' }) });
      if (r.ok) return 'webhook';
    } catch (_) {}
  }
  return null;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.get('next') !== '1') return json({ error: 'method not allowed' }, 405);
  let next = 1;
  try { const row = await env.DB?.prepare('SELECT next_number FROM cart_number_counter WHERE id=1').first(); if (row) next = Number(row.next_number) || 1; } catch (_) {}
  return new Response(JSON.stringify({ nextCartNumber: cartLabel(next) }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'database not configured' }, 503);
  const body = await request.json().catch(() => null);
  if (!body || !body.sessionId) return json({ error: 'sessionId required' }, 400);
  // Honeypot ignored: browser autofill fills name=website for real customers (Dec 27 2026 bug). Turnstile below is the gate.
  if (!(await rateLimit(env, 'order:' + body.sessionId, 10))) return json({ error: 'rate limited' }, 429);
  const verification = await verifyTurnstile(env, body.turnstileToken, request.headers.get('CF-Connecting-IP'));
  if (!verification.ok) return json({ error: 'verification failed', codes: verification.codes }, 400);
  let v;
  try { v = validateItems(body.items || []); } catch (e) { return json({ error: e.message }, 400); }
  if (!v.items.length) return json({ error: 'cart empty' }, 400);
  const name = String(body.name || '').trim();
  const hash = await sha256(String(body.sessionId));
  const now = new Date().toISOString();

  // Cached storefront builds keep their original city/notes and SH-YYYY-NNN behaviour.
  if (!Object.prototype.hasOwnProperty.call(body, 'contact') && Object.prototype.hasOwnProperty.call(body, 'phone')) {
    const phone = String(body.phone || '').trim(), city = String(body.city || '').trim(), notes = String(body.notes || '').trim();
    if (!name || !phone || !city || !notes) return json({ error: 'name, phone/email, city and message are required' }, 400);
    const channel = ['whatsapp', 'messenger', 'viber', 'instagram', 'copy'].includes(body.channel) ? body.channel : 'copy';
    const year = new Date().getUTCFullYear();
    await env.DB.prepare(`INSERT INTO order_counter (year,next_number) VALUES (?,1) ON CONFLICT(year) DO UPDATE SET next_number=next_number+1`).bind(year).run();
    const row = await env.DB.prepare('SELECT next_number FROM order_counter WHERE year=?').bind(year).first();
    const requestId = 'SH-' + year + '-' + String(row.next_number).padStart(3, '0');
    await env.DB.prepare(`INSERT INTO orders (order_id,cart_session_hash,customer_name,phone,city,channel,notes,items_json,subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'New talk request',?,?)`).bind(requestId, hash, name.slice(0,120), phone.slice(0,120), city.slice(0,120), channel, notes.slice(0,1000), JSON.stringify(v.items), v.subtotalPhp, Math.round(v.subtotalEur*100), v.depositDuePhp, v.remainderPhp, now, now).run();
    await env.DB.prepare("UPDATE carts SET status='converted',converted_order_id=? WHERE session_hash=?").bind(requestId, hash).run();
    await notifyNewRequest(env, { requestId, channel, subtotalPhp: v.subtotalPhp, items: v.items });
    return json({ ok: true, requestId, subtotalPhp: v.subtotalPhp, subtotalEur: v.subtotalEur, depositDuePhp: v.depositDuePhp, depositDueEur: v.depositDueEur, remainderPhp: v.remainderPhp, remainderEur: v.remainderEur, watchDepositPhp: v.watchDepositPhp, watchDepositEur: v.watchDepositEur, fullPaymentPhp: v.fullPaymentPhp, fullPaymentEur: v.fullPaymentEur });
  }

  const channel = String(body.channel || '').trim(), contact = String(body.contact || '').trim();
  if (!name || name.length > 120) return json({ error: 'name is required (maximum 120 characters)' }, 400);
  const city = String(body.city || '').trim(), message = String(body.message || '').trim();
  if (!city || city.length > 120) return json({ error: 'city is required (maximum 120 characters)' }, 400);
  if (message.length > 1000) return json({ error: 'message must be at most 1000 characters' }, 400);
  if (!['whatsapp','messenger','instagram','viber','email'].includes(channel)) return json({ error: 'invalid contact app' }, 400);
  if (!contact || contact.length > 120) return json({ error: 'contact is required (maximum 120 characters)' }, 400);
  if (channel === 'email' && !EMAIL_RE.test(contact)) return json({ error: 'valid email required' }, 400);
  try { await env.DB.prepare('CREATE TABLE IF NOT EXISTS cart_number_counter (id INTEGER PRIMARY KEY CHECK (id = 1), next_number INTEGER NOT NULL)').run(); await env.DB.prepare('INSERT OR IGNORE INTO cart_number_counter (id,next_number) VALUES (1,1)').run(); } catch (_) { return json({ error: 'cart numbering unavailable' }, 503); }
  // Additive compatibility for the current Admin schema. Ignore an already-present column.
  try { await env.DB.prepare('ALTER TABLE orders ADD COLUMN contact_app TEXT').run(); } catch (_) {}
  let number;
  try {
    const row = await env.DB.prepare('UPDATE cart_number_counter SET next_number=next_number+1 WHERE id=1 RETURNING next_number-1 AS assigned').first();
    number = Number(row?.assigned);
  } catch (_) { return json({ error: 'cart numbering unavailable' }, 503); }
  const cartNumber = cartLabel(number), autoReply = confirmation(name.slice(0,120), cartNumber);
  const values = { id: cartNumber, hash, name: name.slice(0,120), contact: contact.slice(0,120), channel, city: city.slice(0,120), message: message.slice(0,1000), items: JSON.stringify(v.items), php: v.subtotalPhp, eur: Math.round(v.subtotalEur*100), depositDuePhp: v.depositDuePhp, remainderPhp: v.remainderPhp, now };
  try { await insertOrder(env, values, channel === 'email'); }
  catch (_) { return json({ error: 'cart could not be saved' }, 500); }
  try { await env.DB.prepare("UPDATE carts SET status='converted',converted_order_id=? WHERE session_hash=?").bind(cartNumber, hash).run(); } catch (_) {}
  const subject = cartNumber + ' received';
  const replyText = customerReply({ name: name.slice(0,120), ref: cartNumber, city: city.slice(0,120), items: v.items, subtotalPhp: v.subtotalPhp, depositDuePhp: v.depositDuePhp, remainderPhp: v.remainderPhp });
  await notifyNewRequest(env, { requestId: cartNumber, cartNumber, channel, contactApp: channel, contact, city: city.slice(0,120), message: message.slice(0,1000), customerName: name.slice(0,120), ...(channel === 'email' ? { customerEmail: contact } : {}), customerConfirmationSubject: subject, customerConfirmationBody: autoReply, sendCustomerConfirmation: channel === 'email', customerReplyText: replyText, readyToSendReplyBlock: READY_REPLY_HEADING + '\n' + replyText, subtotalPhp: v.subtotalPhp, items: v.items });
  const provider = channel === 'email' ? await sendCustomerEmail(env, contact, subject, autoReply, cartNumber, name.slice(0,120)) : null;
  return json({ ok: true, cartNumber, requestId: cartNumber, channel, customerEmailSent: !!provider, customerEmailProvider: provider, subtotalPhp: v.subtotalPhp, subtotalEur: v.subtotalEur, depositDuePhp: v.depositDuePhp, depositDueEur: v.depositDueEur, remainderPhp: v.remainderPhp, remainderEur: v.remainderEur, watchDepositPhp: v.watchDepositPhp, watchDepositEur: v.watchDepositEur, fullPaymentPhp: v.fullPaymentPhp, fullPaymentEur: v.fullPaymentEur });
}
