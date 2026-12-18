# Trace sheet: Cass (admin and analytics)

**Main feature:** the admin changes a dashboard filter and the totals and charts redraw. Test F5 / dashboard.

| # | Where | What happens |
|---|---|---|
| 1 | Browser, `web/src/pages/admin/Dashboard.jsx` | Admin picks category "Wood Carvings". `change(event)` runs `setFilters({ ...filters, category: 'wood-carvings' })`. Filters: **From, To, Category, Order status** (default: last 90 days, status `sales`). |
| 2 | `useApiList('/admin/dashboard', filters)` | `url = path + queryString(filters)`; `useCallback([url])` means a changed filter re-runs the load. |
| 3 | **Request** | `GET /api/admin/dashboard?from=2026-09-19&to=2026-12-18&category=wood-carvings&status=sales`. |
| 4 | `src/index.js` | Access `'admin'`; a member gets 403 and a visitor 401 before the handler runs. |
| 5 | `src/routes/admin.js` → `dashboard()` | `expireStaleOrders` first (so numbers are current). `dashboardFilters(params, withStatus)` builds the `WHERE` from the URL: valid dates only (`isDate`), category slug, status (`sales` = `confirmed, processing, completed`) - all as `?` parameters. |
| 6 | SQL (7 queries, `Promise.all`) | Shared `FROM orders o JOIN order_items oi … JOIN products p … JOIN categories c …`. **Totals:** `SUM(oi.unit_price * oi.quantity)`, `COUNT(DISTINCT o.id)`, `SUM(oi.quantity)`. **By category:** `… GROUP BY c.id ORDER BY sales DESC`. **Over time:** `date(o.created_at) AS day … GROUP BY day`. **By status:** same joins without the status filter, `GROUP BY o.status`. **Top 5 products:** `GROUP BY p.id … LIMIT 5`. **Counts** of members and products. **Low stock:** `WHERE available = 1 AND stock <= 5 ORDER BY stock, name LIMIT 20`. |
| 7 | **Response** | `200 { totals, salesByCategory, salesOverTime, ordersByStatus, topProducts, lowStock }`. |
| 8 | Browser | `setData(result)`. `useMemo` turns it into label/data arrays (only when `data` changes). `StatCard`s update; three `ChartCanvas` (`web/src/components/Chart.jsx`, Chart.js): **line** sales over time, **bar** sales by category, **doughnut** orders by status; plus **Top products** and **Low-stock** tables. No data → "No sales match these filters." Failure → red `role="alert"` message. |

## Other admin screens you own

* **Products** (`Products.jsx`): list with search/category/low-stock filter (`GET /api/admin/products`), create/edit dialog (`POST`/`PUT /api/admin/products`), image upload (`POST /api/admin/upload`, 2 MB, JPG/PNG/WebP). Price, stock and availability changes write `audit_log` rows.
* **Orders** (`Orders.jsx`): `GET /api/admin/orders?status&q&from&to&page`; the status buttons come from `TRANSITIONS[order.status]`; `PATCH /api/admin/orders/:id/status` → `setOrderStatus` (invalid move = 409) → audit row `order.status` → email to the member.
* **Members** (`Members.jsx`): search, status filter, order count and total spent (LEFT JOIN + GROUP BY); suspend/activate (a suspended member's sessions are deleted).
* **Categories**: unique names; a category with products cannot be deleted (409).

## Likely questions

* *Why do the headline sales equal the sum of the category chart?* Both use the same `filter.sql` (test D1 checks this).
* *Why is "Orders by status" built without the status filter?* Otherwise the chart would only ever show the one selected status.
* *Why define `LINE_OPTIONS` outside the component?* A new object each render makes Chart.js rebuild the chart.
* *Change drill:* "Add a payment-method filter" → add `payment_method` to `dashboardFilters` (new `?` param), add a `<select>` and a `filters` key in `Dashboard.jsx`. "Add average order value" → add `SUM(...) / COUNT(DISTINCT o.id)` to the totals query and a `StatCard`.
