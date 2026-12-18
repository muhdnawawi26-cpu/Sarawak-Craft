# Trace sheet: Nessa (database)

**Main feature:** an admin changes a product's price; the change is saved with an audit row and appears on the Audit Log page.

## The schema in one minute (`migrations/0001_schema.sql`, 12 tables)

`users`, `sessions`, `categories`, `artisans`, `products`, `tags`, `product_tags`, `orders`, `order_items`, `order_status_history`, `audit_log`, `email_log`.

* **One-to-many:** categories → products, artisans → products, users → orders, orders → order_items (also orders → order_status_history).
* **Many-to-many:** products ↔ tags through `product_tags` (composite primary key `(product_id, tag_id)`).
* **Safety nets in the database:** `CHECK (price > 0 AND price <= 99999.99)`, `CHECK (stock >= 0 AND stock <= 9999)`, order status `CHECK (...)`, `UNIQUE (category_id, name)`, `UNIQUE (order_id, product_id)`, `users.email UNIQUE`, foreign keys.
* `order_items` copies `product_name` and `unit_price`, so later price changes do not rewrite old orders.

## Trace

| # | Where | What happens |
|---|---|---|
| 1 | Browser, `web/src/pages/admin/Products.jsx` | Admin edits the price in the product dialog and saves. `checkProduct(form)` runs first (shared rules). |
| 2 | **Request** | `PUT /api/admin/products/<id>` with JSON `{ name, description, price, stock, categoryId, image, available, tags, … }` and header `X-CSRF-Token`. |
| 3 | `src/index.js` | Route access `'admin'` → `requireAdmin(session)` before any handler runs. |
| 4 | `src/routes/admin.js` → `updateProduct()` | Reads the row **before** the change: `SELECT * FROM products WHERE id = ?`. Re-validates with `checkProduct`; `checkProductRefs` confirms the category exists and the name is unique in it. |
| 5 | SQL, **one `env.DB.batch([...])`** | `UPDATE products SET category_id=?, …, price=?, stock=?, … WHERE id=?`; tag statements (`DELETE FROM product_tags …`, `INSERT OR IGNORE INTO tags …`, `INSERT OR IGNORE INTO product_tags …`); then, only if changed, `INSERT INTO audit_log (admin_id, action, entity, entity_id, old_value, new_value) VALUES (?, 'product.price', 'product', ?, <old>, <new>)`. Same for `product.stock` and `product.availability`; always a `product.update` row. |
| 6 | **Response** | `200 { ok: true }`; dialog closes and the list reloads (`reload()` from `useApiList`). |
| 7 | Audit page, `web/src/pages/admin/Audit.jsx` | `useApiList('/admin/audit', { page })` → `GET /api/admin/audit?page=1`. |
| 8 | `admin.listAudit()` | `SELECT COUNT(*) FROM audit_log`, then `SELECT a.*, u.full_name AS admin_name FROM audit_log a JOIN users u ON u.id = a.admin_id ORDER BY a.id DESC LIMIT ? OFFSET ?`. Pages = `ceil(total / pageSize)`. |
| 9 | Browser | Rows render in a table with `Pager`. The member sees the new price straight from `GET /api/products` because both read the same `products` row. |

## Query map (point at these in the viva)

* **JOIN + COUNT + GROUP BY:** `catalog.listCategories` (`categories LEFT JOIN products … GROUP BY c.id`) and `admin.listMembers` (users LEFT JOIN orders, `COUNT`, `SUM`).
* **Pagination:** `LIMIT ? OFFSET ?` in `catalog.listProducts`, `listAdminOrders`, `listAudit`.
* **Many-to-many read:** `products.loadTags` joins `product_tags` and `tags`.
* **Indexes:** `idx_products_category`, `idx_orders_user`, `idx_orders_status_date`, `idx_order_items_product`, `idx_audit_created`.

## Likely questions

* *Why a batch?* D1 runs a batch as one transaction: the product update and its audit rows succeed or fail together.
* *Why store the old and new value?* The audit log must show what changed, not only that something did.
* *Why is `stock` guarded by `CHECK` as well as server code?* Second line of defence against overselling.
* *Change drill:* "Log category renames with the old name" → in `saveCategory` read the old row first and pass it as `oldValue` to `auditStatement`. "Add a `suspended_reason` column" → new migration file, update `setMemberStatus`, `docs/ERD.md`, regenerate `docs/database-export.sql` with `npm run export-db`.
