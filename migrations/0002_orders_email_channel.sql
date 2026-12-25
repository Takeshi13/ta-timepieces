PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE orders_rebuilt (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT UNIQUE,
  cart_session_hash TEXT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp','messenger','viber','instagram','copy','email')),
  notes TEXT,
  items_json TEXT NOT NULL,
  subtotal_php INTEGER NOT NULL,
  subtotal_eur_cents INTEGER NOT NULL,
  deposit_due_php INTEGER NOT NULL,
  remainder_php INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'New talk request',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deposit_paid_at TEXT,
  shipped_at TEXT,
  delivered_at TEXT,
  contact_app TEXT
);
INSERT INTO orders_rebuilt (id,order_id,cart_session_hash,customer_name,phone,city,channel,notes,items_json,subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,status,created_at,updated_at,deposit_paid_at,shipped_at,delivered_at)
SELECT id,order_id,cart_session_hash,customer_name,phone,city,channel,notes,items_json,subtotal_php,subtotal_eur_cents,deposit_due_php,remainder_php,status,created_at,updated_at,deposit_paid_at,shipped_at,delivered_at FROM orders;
DROP TABLE orders;
ALTER TABLE orders_rebuilt RENAME TO orders;
CREATE INDEX idx_orders_status_created ON orders(status, created_at);
CREATE INDEX idx_orders_phone ON orders(phone);
COMMIT;
PRAGMA foreign_keys=ON;
