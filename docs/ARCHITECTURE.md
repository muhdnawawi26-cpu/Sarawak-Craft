# Architecture

```mermaid
flowchart LR
  B["Browser<br/>React storefront + admin<br/>(HTML, CSS, JavaScript)"]
  A["Cloudflare static assets<br/>dist/ (built React app)<br/>security headers from _headers"]
  W["Cloudflare Worker<br/>src/index.js (router)<br/>routes/ + lib/"]
  D[("D1 database<br/>12 tables")]
  K[("KV namespace<br/>uploaded product images")]
  M["Resend (optional)<br/>real email delivery"]

  B -- "pages, JS, photos" --> A
  B -- "fetch /api/*  (JSON)" --> W
  W -- "SQL (prepared statements)" --> D
  W -- "put / get image" --> K
  W -. "if RESEND_API_KEY is set" .-> M
```

Every request reaches the Worker first (`run_worker_first: true` in `wrangler.jsonc`). Plain HTTP is redirected to HTTPS with a 308, URLs that start with `/api/` go to the router, and every other URL is handed to the static files or the single-page app through the `ASSETS` binding.

## Folder map

| Folder | What it holds |
|---|---|
| `web/src/` | React storefront and admin screens (`pages/`, `components/`, `context/`) |
| `shared/` | Validation rules and the order-status flow, used by **both** the browser and the Worker |
| `src/` | The Worker: `index.js` router, `routes/` (catalog, auth, orders, admin), `lib/` (auth, rules, email, helpers) |
| `migrations/` | `0001_schema.sql` (tables) and `0002_seed.sql` (categories, 22 products, demo accounts, past orders) |
| `test/` | Automated API tests (`npm test`) |
| `scripts/` | Seed generator, database reset and export |

## One request, traced: placing an order

1. **Browser** – `web/src/pages/Checkout.jsx` checks the form with `shared/validation.js`, then calls `api('/checkout', …)`.
2. **Request** – `POST /api/checkout` with the cart ids and quantities, the address and the payment choice. The `X-CSRF-Token` header and the session cookie are attached by `web/src/api.js` and the browser.
3. **Router** – `src/index.js` finds the route, checks the Origin and CSRF token, and confirms the visitor is a logged-in member.
4. **Server logic** – `src/routes/orders.js#checkout` validates everything again, reads the **real** prices and stock from the database, applies the business rules and totals the order.
5. **SQL** – one `env.DB.batch([...])` (a single transaction): `INSERT INTO orders`, one `INSERT INTO order_items` and one `UPDATE products SET stock = stock - ?` per item, and a status-history row.
6. **Response** – the order as JSON. The browser clears the cart and opens the receipt page, which loads `GET /api/orders/:id`.

## Overselling and transactions

`D1.batch()` runs all its statements as one transaction. `products.stock` has a `CHECK (stock >= 0)` constraint, so if two buyers want the last unit, the second `UPDATE` would make the stock negative, the database raises an error, and **the whole batch is rolled back**: no order row, no order items, no stock change. The Worker turns that error into a friendly "someone just bought the last units" message. Test `T1` runs two checkouts at the same moment, and `T2` proves nothing is saved when the second item of an order is short.

Status changes use the same idea: `setOrderStatus` puts the stock restore and the status history **before** the status `UPDATE`, each guarded by "the order is still in its old status". A double-clicked Cancel therefore returns the stock only once (test `T3`).

## Order flow

```mermaid
stateDiagram-v2
  [*] --> pending_payment: FPX checkout
  [*] --> confirmed: card / cash on delivery checkout
  pending_payment --> confirmed: bank approves
  pending_payment --> cancelled: member cancels
  pending_payment --> failed: 30 minutes pass
  confirmed --> processing: admin
  confirmed --> cancelled: member or admin
  processing --> completed: admin
  processing --> cancelled: admin
  completed --> [*]
  cancelled --> [*]
  failed --> [*]
```

"Cart" is the shopper's basket in the browser (kept in localStorage, priced again by the server). It becomes an order when checkout succeeds. Any move not drawn above is rejected with HTTP 409 (`shared/orderStatus.js`, enforced by `src/lib/orders.js`).

## Business rules (all enforced on the server)

| # | Rule | Where |
|---|---|---|
| R1 | At most 10 units of one product per order | `routes/orders.js` |
| R2 | A member may have at most 2 unpaid (pending payment) orders | `routes/orders.js` |
| R3 | An unpaid order is marked **failed** after 30 minutes and its stock is released | `lib/orders.js#expireStaleOrders` |
| R4 | Cash on delivery is refused for orders above RM 500 | `routes/orders.js` |
| R5 | Free standard delivery from RM 150 (otherwise RM 8; express RM 15); the server calculates it | `lib/rules.js#shippingFee` |
| R6 | Five wrong passwords lock the account for 15 minutes | `routes/auth.js#login` |
| R7 | Administrator accounts cannot place orders | `routes/orders.js` |
| R8 | A category that still has products cannot be deleted | `routes/admin.js#deleteCategory` |
| R9 | A member can cancel only while the order is pending payment or confirmed | `lib/rules.js#MEMBER_CAN_CANCEL` |
| R10 | Product name is unique inside its category | `routes/admin.js#checkProductRefs` |
| R11 | An order must be at least RM 40 before delivery | `routes/orders.js#checkout`, `lib/rules.js` |
| R12 | When a product has 5 or fewer left, one order may take at most 2 of it | `routes/orders.js#checkout`, `lib/rules.js` |

## Security measures

| Threat | Protection |
|---|---|
| SQL injection | Every query uses `?` placeholders. The only text put into SQL is a sort order chosen from a fixed list. Test `S3`. |
| XSS | React escapes all output; names and tags are validated; no `dangerouslySetInnerHTML`; Content-Security-Policy allows scripts only from our own site (`web/public/_headers`). |
| Broken authorization | `requireLogin` / `requireAdmin` run in the router before every protected handler. Members get 404 for other people's orders. Tests `S1`. |
| CSRF | Session cookie is `SameSite=Lax`; every data-changing request must come from our own Origin and carry the per-session `X-CSRF-Token`. Test `S2`. |
| Insecure sessions | Random 256-bit token; only its SHA-256 is stored; cookie is `HttpOnly; Secure; SameSite=Lax`; 7-day expiry; logout and password change delete sessions; suspending a member ends their sessions. |
| Password storage | PBKDF2-SHA256, 100,000 iterations, random 16-byte salt per password (`src/lib/auth.js`); constant-time comparison. Test `F2` reads the stored value. |
| Error / configuration disclosure | Unexpected errors return a fixed message and are only logged on the server (`src/index.js`). No stack traces, no SQL text. Test `E2`. |
| Unsafe upload | The type is decided from the file's first bytes (not its name), max 2 MB, and the server picks the file name. Test `E3`. |
| Brute force | Account lock after 5 failures (R6). |

Note on password hashing: the brief gives bcrypt/Argon2 as examples. Cloudflare Workers has no native bcrypt/Argon2, so PBKDF2 from the built-in Web Crypto API is used. It is a standard, salted, deliberately slow hash.
