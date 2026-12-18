# Entity Relationship Diagram

The schema is in [`migrations/0001_schema.sql`](../migrations/0001_schema.sql). There are 12 tables.

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "has"
  USERS ||--o{ ORDERS : "places"
  USERS ||--o{ AUDIT_LOG : "admin performs"
  USERS ||--o{ EMAIL_LOG : "receives"
  CATEGORIES ||--o{ PRODUCTS : "contains"
  ARTISANS ||--o{ PRODUCTS : "makes"
  PRODUCTS ||--o{ PRODUCT_TAGS : "has"
  TAGS ||--o{ PRODUCT_TAGS : "labels"
  ORDERS ||--|{ ORDER_ITEMS : "contains"
  PRODUCTS ||--o{ ORDER_ITEMS : "is bought in"
  ORDERS ||--o{ ORDER_STATUS_HISTORY : "changes"
  USERS ||--o{ ORDER_STATUS_HISTORY : "changed by"

  USERS {
    INTEGER id PK "autoincrement"
    TEXT full_name
    TEXT email UK "stored lowercase"
    TEXT phone
    TEXT address
    TEXT city
    TEXT postcode
    TEXT state
    TEXT password_hash "pbkdf2 hash, never the password"
    TEXT role "CHECK member or admin, default member"
    TEXT status "CHECK active or suspended, default active"
    INTEGER failed_logins "default 0"
    TEXT locked_until "nullable"
    TEXT created_at "default now"
  }
  SESSIONS {
    TEXT token_hash PK "SHA-256 of the cookie token"
    INTEGER user_id FK "ON DELETE CASCADE"
    TEXT csrf_token
    TEXT expires_at
    TEXT created_at "default now"
  }
  CATEGORIES {
    INTEGER id PK "autoincrement"
    TEXT slug UK
    TEXT name UK
    TEXT description "default empty"
    TEXT image "default empty"
  }
  ARTISANS {
    TEXT id PK "text slug"
    TEXT name
    TEXT craft
    TEXT location
  }
  PRODUCTS {
    TEXT id PK "text slug used in URLs"
    INTEGER category_id FK "UNIQUE together with name"
    TEXT artisan_id FK "nullable"
    TEXT name "UNIQUE together with category_id"
    TEXT description
    REAL price "CHECK above 0 and at most 99999.99"
    INTEGER stock "CHECK 0 to 9999, stops overselling"
    TEXT image
    INTEGER available "CHECK 0 or 1, default 1"
    TEXT materials "default empty"
    TEXT size "default empty"
    INTEGER featured "CHECK 0 or 1, default 0"
    REAL rating "default 0"
    INTEGER reviews_count "default 0"
    TEXT created_at "default now"
  }
  TAGS {
    INTEGER id PK "autoincrement"
    TEXT name UK
  }
  PRODUCT_TAGS {
    TEXT product_id PK, FK "ON DELETE CASCADE"
    INTEGER tag_id PK, FK "ON DELETE CASCADE"
  }
  ORDERS {
    INTEGER id PK "autoincrement"
    TEXT number UK "e.g. SC-XXXXXX"
    INTEGER user_id FK "NOT NULL"
    TEXT status "CHECK pending_payment, confirmed, processing, completed, cancelled, failed"
    REAL subtotal
    REAL shipping_fee
    REAL total "snapshot of subtotal plus shipping_fee"
    TEXT delivery "CHECK standard or express"
    TEXT payment_method "CHECK fpx, card or cod"
    TEXT bank "default empty, used for fpx"
    TEXT ship_name "delivery details copied at checkout"
    TEXT ship_phone
    TEXT ship_address
    TEXT ship_city
    TEXT ship_postcode
    TEXT ship_state
    TEXT notes "default empty"
    TEXT created_at "default now"
    TEXT updated_at "default now"
  }
  ORDER_ITEMS {
    INTEGER id PK "autoincrement"
    INTEGER order_id FK "ON DELETE CASCADE, UNIQUE together with product_id"
    TEXT product_id FK "NOT NULL, UNIQUE together with order_id, no ON DELETE CASCADE"
    TEXT product_name "copied at purchase"
    REAL unit_price "copied at purchase"
    INTEGER quantity "CHECK 1 or more"
  }
  ORDER_STATUS_HISTORY {
    INTEGER id PK "autoincrement"
    INTEGER order_id FK "ON DELETE CASCADE"
    TEXT from_status "nullable, NULL for the first entry"
    TEXT to_status
    INTEGER changed_by FK "nullable, NULL for system changes"
    TEXT changed_at "default now"
  }
  AUDIT_LOG {
    INTEGER id PK "autoincrement"
    INTEGER admin_id FK "NOT NULL"
    TEXT action "e.g. product.price, order.status"
    TEXT entity
    TEXT entity_id
    TEXT old_value "nullable"
    TEXT new_value "nullable"
    TEXT created_at "default now"
  }
  EMAIL_LOG {
    INTEGER id PK "autoincrement"
    INTEGER user_id FK "nullable"
    TEXT to_email
    TEXT subject
    TEXT body
    TEXT status "CHECK sent, logged or failed"
    TEXT created_at "default now"
  }
```

## Relationships required by the brief

| Type | Where |
|---|---|
| One-to-many | `categories` → `products`, `artisans` → `products`, `users` → `orders`, `orders` → `order_items` |
| Many-to-many | `products` ↔ `tags` through the join table `product_tags` |
| Audit log | `audit_log` records price, stock, availability, and order-status changes (plus admin member-status, category CRUD, and product create/update actions) with old/new values where applicable |

## Why some columns look the way they do

* `order_items.product_name` and `unit_price` are copied when the order is placed, so a later price change never rewrites an old receipt.
* `products.stock` has `CHECK (stock >= 0 AND stock <= 9999)`. The database itself refuses a negative stock, which is what stops overselling (see [ARCHITECTURE.md](ARCHITECTURE.md)).
* `sessions` stores only a SHA-256 hash of the session token, so a leaked database cannot be used to log in.

## Design decisions and known limitations

* **Delivery address on the order.** `orders.ship_name`, `ship_phone`, `ship_address`, `ship_city`, `ship_postcode` and `ship_state` are copied from the checkout form, so a member changing their profile later never changes where an old order was sent.
* **Timestamps.** Every table that records an event has one: `created_at` (users, sessions, products, orders, audit_log, email_log), `updated_at` (orders) and `changed_at` (order_status_history).
* **Constraints in the database.** `UNIQUE (category_id, name)` on products, `UNIQUE (order_id, product_id)` on order items, `CHECK` lists for `users.role`, `users.status`, `orders.status`, `orders.delivery`, `orders.payment_method` and `email_log.status`, `CHECK (quantity >= 1)` on order items.
* **Money is stored as `REAL` (RM with 2 decimals).** Amounts are rounded with `money()` (`src/lib/http.js`) after each calculation, and the validators allow at most 2 decimals. Integer cents would be more robust against floating-point error; we did not change the schema this late because every query, test and the seed data use RM values. Listed as future work in the report.
* **`orders.total`** is a stored snapshot of `subtotal + shipping_fee`, so the receipt never changes even if delivery rules change later. The server always computes it in one place (`checkout()`).
* **Mixed id types.** Users, orders and categories use integer ids; products and artisans use readable text ids (slugs such as `pua-kumbu-scarf`) because they appear in page URLs. This is intentional.
* **Deleting.** Products are hidden with `available = 0` rather than deleted, because `order_items.product_id` references them (no `ON DELETE CASCADE` on that key). A category that still has products cannot be deleted (server rule, HTTP 409).
* **Nullable columns on purpose.** `products.artisan_id` (a product need not have an artisan), `order_status_history.changed_by` (NULL for system changes such as the 30-minute expiry), `email_log.user_id`.
* **`products.rating` and `reviews_count`** are editorial values loaded with the seed data. There is no customer reviews feature and no `reviews` table, so nothing recalculates them. If reviews were added, these would become cached values computed from a new `reviews` table.
* **`email_log.body`** stores the text of order receipts and status notices (order number, items, totals). The shop sends no password-reset or verification links, so no live token is stored. If such emails were added, the body would have to be redacted or left out.
* **`updated_at`** exists only on `orders`. Product and profile edits are recorded by the audit log (admin edits) and are not timestamped on the row itself; adding `updated_at` to `products` and `users` is future work.
