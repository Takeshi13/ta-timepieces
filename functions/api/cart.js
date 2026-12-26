import { json, sha256, validateItems, rateLimit, CONFIG } from '../_lib.js';

// POST /api/cart  anonymous cart sync, no name/phone, retention 14 days
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'database not configured' }, 503);
  const body = await request.json().catch(() => null);
  if (!body || !body.sessionId) return json({ error: 'sessionId required' }, 400);
  if (!(await rateLimit(env, 'cart:' + body.sessionId))) return json({ error: 'rate limited' }, 429);
  let v;
  try { v = validateItems(body.items || []); } catch (e) { return json({ error: e.message }, 400); }
  const hash = await sha256(String(body.sessionId));
  const now = new Date().toISOString();
  const status = v.items.length ? 'active' : 'cleared';
  await env.DB.prepare(
    `INSERT INTO carts (session_hash,status,items_json,item_count,subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,first_seen_at,last_seen_at,referrer_path)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(session_hash) DO UPDATE SET status=excluded.status,items_json=excluded.items_json,
       item_count=excluded.item_count,subtotal_php=excluded.subtotal_php,
       subtotal_eur_cents=excluded.subtotal_eur_cents,deposit_due_php=excluded.deposit_due_php,remainder_php=excluded.remainder_php,last_seen_at=excluded.last_seen_at,
       referrer_path=excluded.referrer_path`
  ).bind(hash, status, JSON.stringify(v.items), v.count, v.subtotalPhp,
         Math.round(v.subtotalEur * 100), v.depositDuePhp, v.remainderPhp, now, now, String(body.referrerPath || '').slice(0, 200)).run();
  // Retention cleanup, anonymous carts older than 14 days
  await env.DB.prepare(`DELETE FROM carts WHERE status!='converted' AND last_seen_at < datetime('now', ?)`)
    .bind('-' + CONFIG.cartRetentionDays + ' days').run();
  return json({ ok: true, subtotalPhp: v.subtotalPhp, subtotalEur: v.subtotalEur, depositDuePhp: v.depositDuePhp, depositDueEur: v.depositDueEur, remainderPhp: v.remainderPhp, remainderEur: v.remainderEur, watchDepositPhp: v.watchDepositPhp, watchDepositEur: v.watchDepositEur, fullPaymentPhp: v.fullPaymentPhp, fullPaymentEur: v.fullPaymentEur });
}
