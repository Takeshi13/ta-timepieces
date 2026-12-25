CREATE TABLE IF NOT EXISTS cart_number_counter (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  next_number INTEGER NOT NULL
);
INSERT OR IGNORE INTO cart_number_counter (id, next_number) VALUES (1, 1);
