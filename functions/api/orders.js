import { json, sha256, validateItems, rateLimit, verifyTurnstile, notifyNewRequest } from '../_lib.js';

// POST /api/orders  talk-first cart request, NOT autonomous checkout/payment.
// Name, phone/email, city and message required. Nothing confirmed until StilHaus talks with
// customer and agrees deposit/payment/shipping/import in chat.
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'database not configured' }, 503);
  const body = await request.json().catch(() => null);
  if (!body || !body.sessionId) return json({ error: 'sessionId required' }, 400);
  if (body.website) return json({ ok: true }); // honeypot
  if (!(await rateLimit(env, 'order:' + body.sessionId, 10))) return json({ error: 'rate limited' }, 429);
  const verification = await verifyTurnstile(env, body.turnstileToken, request.headers.get('CF-Connecting-IP'));
  if (!verification.ok) return json({ error: 'verification failed', codes: verification.codes }, 400);
  let v;
  try { v = validateItems(body.items || []); } catch (e) { return json({ error: e.message }, 400); }
  if (!v.items.length) return json({ error: 'cart empty' }, 400);
  const name = String(body.name || '').trim(), phone = String(body.phone || '').trim(),
        city = String(body.city || '').trim(), notes = String(body.notes || '').trim();
  if (!name || !phone || !city || !notes)
    return json({ error: 'name, phone/email, city and message are required' }, 400);
  const channel = ['whatsapp', 'messenger', 'viber', 'instagram', 'copy'].includes(body.channel) ? body.channel : 'copy';
  const year = new Date().getUTCFullYear();
  const now = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO order_counter (year,next_number) VALUES (?,1)
    ON CONFLICT(year) DO UPDATE SET next_number=next_number+1`).bind(year).run();
  const row = await env.DB.prepare(`SELECT next_number FROM order_counter WHERE year=?`).bind(year).first();
  const requestId = 'SH-' + year + '-' + String(row.next_number).padStart(3, '0');
  const hash = await sha256(String(body.sessionId));
  await env.DB.prepare(
    `INSERT INTO orders (order_id,cart_session_hash,customer_name,phone,city,channel,notes,items_json,
       subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,status,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,0,0,'New talk request',?,?)`
  ).bind(requestId, hash, name.slice(0, 120), phone.slice(0, 120),
         city.slice(0, 120), channel, notes.slice(0, 1000),
         JSON.stringify(v.items), v.subtotalPhp, Math.round(v.subtotalEur * 100), now, now).run();
  await env.DB.prepare(`UPDATE carts SET status='converted',converted_order_id=? WHERE session_hash=?`)
    .bind(requestId, hash).run();
  await notifyNewRequest(env, { requestId, channel, subtotalPhp: v.subtotalPhp, items: v.items });
  return json({ ok: true, requestId, subtotalPhp: v.subtotalPhp, subtotalEur: v.subtotalEur });
}
