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
    int id PK
    text full_name
    text email UK
    text phone
    text address
    text city
    text postcode
    text state
    text password_hash
    text role "CHECK member or admin"
    text status "CHECK active or suspended"
    int failed_logins
    text locked_until
    text created_at
  }
  SESSIONS {
    text token_hash PK
    int user_id FK
    text csrf_token
    text expires_at
    text created_at
  }
  CATEGORIES {
    int id PK
    text slug UK
    text name UK
    text description
    text image
  }
  ARTISANS {
    text id PK
    text name
    text craft
    text location
  }
  PRODUCTS {
    text id PK
    int category_id FK
    text artisan_id FK "nullable"
    text name "UNIQUE with category_id"
    text description
    real price "CHECK 0 to 99999.99"
    int stock "CHECK 0 to 9999, stops overselling"
    text image
    int available "CHECK 0 or 1"
    text materials
    text size
    int featured "CHECK 0 or 1"
    real rating
    int reviews_count
    text created_at
  }
  TAGS {
    int id PK
    text name UK
  }
  PRODUCT_TAGS {
    text product_id PK,FK
    int tag_id PK,FK
  }
  ORDERS {
    int id PK
    text number UK
    int user_id FK
    text status "CHECK 6 allowed values"
    real subtotal
    real shipping_fee
    real total
    text delivery "CHECK standard or express"
    text payment_method "CHECK fpx, card or cod"
    text bank "only used for fpx"
    text ship_name "address copied at checkout"
    text ship_phone
    text ship_address
    text ship_city
    text ship_postcode
    text ship_state
    text notes
    text created_at
    text updated_at
  }
  ORDER_ITEMS {
    int id PK
    int order_id FK "UNIQUE with product_id"
    text product_id FK
    text product_name "copied at purchase"
    real unit_price "copied at purchase"
    int quantity "CHECK 1 or more"
  }
  ORDER_STATUS_HISTORY {
    int id PK
    int order_id FK
    text from_status
    text to_status
    int changed_by FK "nullable, NULL = system"
    text changed_at
  }
  AUDIT_LOG {
    int id PK
    int admin_id FK
    text action
    text entity
    text entity_id
    text old_value
    text new_value
    text created_at
  }
  EMAIL_LOG {
    int id PK
    int user_id FK "nullable"
    text to_email
    text subject
    text body
    text status "CHECK sent, logged or failed"
    text created_at
  }
```

## Relationships required by the brief

| Type | Where |
|---|---|
| One-to-many | `categories` → `products`, `artisans` → `products`, `users` → `orders`, `orders` → `order_items` |
| Many-to-many | `products` ↔ `tags` through the join table `product_tags` |
| Audit log | `audit_log` records every price, stock, availability and order-status change with the old and new value |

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
