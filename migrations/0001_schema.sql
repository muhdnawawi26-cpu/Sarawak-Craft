-- Sarawak Craft database schema (Cloudflare D1 / SQLite).
--
-- Relationships
--   one-to-many : categories -> products, artisans -> products, users -> orders, orders -> order_items
--   many-to-many: products <-> tags (through product_tags)
-- The CHECK constraints are a second line of defence: even if server code has a bug,
-- the database refuses a negative stock level or a wrong order status.

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT NOT NULL,
  address       TEXT NOT NULL,
  city          TEXT NOT NULL,
  postcode      TEXT NOT NULL,
  state         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image       TEXT NOT NULL DEFAULT ''
);

CREATE TABLE artisans (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  craft    TEXT NOT NULL,
  location TEXT NOT NULL
);

CREATE TABLE products (
  id            TEXT PRIMARY KEY,
  category_id   INTEGER NOT NULL REFERENCES categories (id),
  artisan_id    TEXT REFERENCES artisans (id),
  name          TEXT NOT NULL,
  description   TEXT NOT NULL,
  price         REAL NOT NULL CHECK (price > 0 AND price <= 99999.99),
  stock         INTEGER NOT NULL CHECK (stock >= 0 AND stock <= 9999),
  image         TEXT NOT NULL,
  available     INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  materials     TEXT NOT NULL DEFAULT '',
  size          TEXT NOT NULL DEFAULT '',
  featured      INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  rating        REAL NOT NULL DEFAULT 0,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (category_id, name)
);

CREATE TABLE tags (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE product_tags (
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  tag_id     INTEGER NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, tag_id)
);

CREATE TABLE orders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  number         TEXT NOT NULL UNIQUE,
  user_id        INTEGER NOT NULL REFERENCES users (id),
  status         TEXT NOT NULL CHECK (status IN
                   ('pending_payment', 'confirmed', 'processing', 'completed', 'cancelled', 'failed')),
  subtotal       REAL NOT NULL,
  shipping_fee   REAL NOT NULL,
  total          REAL NOT NULL,
  delivery       TEXT NOT NULL CHECK (delivery IN ('standard', 'express')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('fpx', 'card', 'cod')),
  bank           TEXT NOT NULL DEFAULT '',
  ship_name      TEXT NOT NULL,
  ship_phone     TEXT NOT NULL,
  ship_address   TEXT NOT NULL,
  ship_city      TEXT NOT NULL,
  ship_postcode  TEXT NOT NULL,
  ship_state     TEXT NOT NULL,
  notes          TEXT NOT NULL DEFAULT '',
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The name and price are copied at purchase time, so later price changes never rewrite old orders.
CREATE TABLE order_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id     INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id   TEXT NOT NULL REFERENCES products (id),
  product_name TEXT NOT NULL,
  unit_price   REAL NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity >= 1),
  UNIQUE (order_id, product_id)
);

CREATE TABLE order_status_history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id    INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  from_status TEXT,
  to_status   TEXT NOT NULL,
  changed_by  INTEGER REFERENCES users (id),
  changed_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id   INTEGER NOT NULL REFERENCES users (id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  old_value  TEXT,
  new_value  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Every email the shop sends is recorded here, whether or not a mail service is connected.
CREATE TABLE email_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users (id),
  to_email   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('sent', 'logged', 'failed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status_date ON orders (status, created_at);
CREATE INDEX idx_order_items_product ON order_items (product_id);
CREATE INDEX idx_audit_created ON audit_log (created_at);
