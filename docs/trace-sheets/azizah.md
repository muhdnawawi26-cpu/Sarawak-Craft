# Trace sheet: Azizah (checkout and business rules)

**Main feature:** a member pays by card; the order, stock change and history are saved in one transaction.

| # | Where | What happens |
|---|---|---|
| 1 | Browser, `web/src/pages/Checkout.jsx` → `handleSubmit` | Guests are redirected earlier (`<Navigate to="/login?next=/checkout">`). The form is checked with `checkContact` and `checkCard`. |
| 2 | **Request** | `POST /api/checkout`, body `{ items: [{id, quantity}], shipping: {…}, delivery, payment: {method:'card', card:{…}}, notes }`. **No prices** are sent. |
| 3 | `src/index.js` | Access `'member'`: `requireLogin`; `checkCsrf` (Origin + `X-CSRF-Token`). |
| 4 | `src/routes/orders.js` → `checkout()` | Admin accounts are refused (403). `checkContact`, delivery, `readPayment` (card check again), `readItems` (ids are strings, quantity is a whole number ≥ 1, duplicates are merged). |
| 5 | `expireStaleOrders()` (`src/lib/orders.js`) | **R3:** unpaid orders older than 30 min become `failed` and give stock back. |
| 6 | SQL, rule **R2** | `SELECT COUNT(*) FROM orders WHERE user_id = ? AND status = 'pending_payment'`; 2 or more → 409. |
| 7 | SQL, real prices | `SELECT id, name, price, stock, available FROM products WHERE id IN (?, ?, …)`. Unknown or hidden → 409. Rule **R1**: quantity > 10 → 409. Stock recheck: quantity > stock → 409 ("only N left"). Rule **R12**: stock ≤ 5 and quantity > 2 → 409. |
| 8 | Totals | `subtotal` from **database prices**; rule **R11**: subtotal below RM 40 → 409; `shippingFee()`: free from RM 150 (**R5**), standard RM 8, express RM 15. Rule **R4**: cash on delivery above RM 500 → 409. Card/COD → `confirmed`; FPX → `pending_payment`. |
| 9 | SQL, **`env.DB.batch(statements)` = one transaction** | `INSERT INTO orders (…)`; for each line `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)` and `UPDATE products SET stock = stock - ? WHERE id = ?`; finally `INSERT INTO order_status_history (…, from_status NULL, to_status)`. |
| 10 | Rollback / overselling | `products.stock` has `CHECK (stock >= 0)`. If another buyer took the last unit, the `UPDATE` violates the CHECK, the whole batch is rolled back, and the `catch` returns **409** "someone else just bought the last units". No order row, no stock change. |
| 11 | After success | `loadOrder` reloads the order; for `confirmed` orders `emailReceipt` writes to `email_log` (and sends through Resend if a key is set). **Response `201 { order }`.** |
| 12 | Browser | `finishOrder`: `clearCart()`, `loadCatalog()` (fresh stock), `navigate('/orders/<id>?placed=1')`: the receipt page. A 409 shows a toast and reloads the catalogue. |

## Order states (`shared/orderStatus.js`, enforced in `setOrderStatus`)

`pending_payment → confirmed | cancelled | failed` · `confirmed → processing | cancelled` · `processing → completed | cancelled` · `completed`, `cancelled`, `failed` are final.

`setOrderStatus` rejects invalid jumps with **409** (`canMove`). Cancel/fail adds the quantities back to `products.stock` in the same batch, and every statement carries `WHERE EXISTS (… status = old)` so a double click returns stock **once**. The final `UPDATE orders … AND status = ?` must change exactly 1 row, otherwise 409 "changed by someone else".

## Rules to recite (`src/lib/rules.js`)

R1 max 10 per product · R2 max 2 unpaid orders · R3 unpaid expire after 30 min · R4 no COD above RM 500 · R5 free delivery from RM 150 · R6 5 wrong passwords lock the account 15 min · R11 minimum order RM 40 · R12 at most 2 of a product with 5 or fewer left · plus the order-status flow (R7 to R10 are in `docs/ARCHITECTURE.md`).

## Likely questions

* *Why is the stock check done twice?* A friendly pre-check gives a clear message; the `CHECK` constraint inside the transaction is what stops two simultaneous buyers (test T1).
* *Why never trust the browser's price?* Anyone can edit the JSON.
* *Is D1 `batch` really a transaction?* Yes: all statements run atomically; one failure rolls back all.
* *Why R11 and R12?* The lecturer let us choose our own rules. R11 stops orders too small to be worth delivering; R12 stops one shopper taking the last few pieces of a handmade item. Both are in `checkout()` and tested by T4.
* *Change drill:* "Max 5 per product" → `RULES.maxPerProduct` in `rules.js` plus `MAX_QUANTITY` in `ShopContext.jsx`. "Add status `shipped` between processing and completed" → `TRANSITIONS` in `shared/orderStatus.js`, the `CHECK` list in a **new migration**, `statusLabel` in `StatusBadge.jsx`.
