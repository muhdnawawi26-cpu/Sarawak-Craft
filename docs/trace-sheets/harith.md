# Trace sheet: Harith (front end and AJAX)

**Main feature:** the shopper picks a price range on the Shop page; the product grid updates through `fetch()` with no page reload. Test F1.

| # | Where | What happens |
|---|---|---|
| 1 | Browser, `web/src/pages/Shop.jsx` | User clicks "RM 50 to RM 100" (`FilterButton`). `updateParam('price', '50-100', 'all')` copies the URL search params, sets `price=50-100`, **deletes `page`** (filters go back to page 1) and calls `setSearchParams`. |
| 2 | React | The URL becomes `/shop?price=50-100`; `priceRange` is looked up in `PRICE_RANGES` (`minPrice: 50, maxPrice: 100`). Changed values re-run the `useEffect`. |
| 3 | `useEffect` | `setStatus('loading')` (grid dims, text says "Loading…"). Builds `/products` + `queryString({ q, category, sort, page, pageSize: 8, minPrice, maxPrice })`; empty values are left out. |
| 4 | `web/src/api.js` → `api()` → `send()` | `fetch('/api/products?sort=popular&page=1&pageSize=8&minPrice=50&maxPrice=100')`. |
| 5 | **Request** | `GET /api/products?sort=popular&page=1&pageSize=8&minPrice=50&maxPrice=100`. No body; no login needed. |
| 6 | `src/routes/catalog.js` → `listProducts()` | Builds `WHERE p.available = 1 AND p.price >= ? AND p.price <= ?` (plus `q`, `category` when present); the sort comes from the fixed `SORTS` map. |
| 7 | SQL | `SELECT COUNT(*) AS total FROM products p JOIN categories c … WHERE …`, then `SELECT p.*, c.name…, a.name… FROM products p JOIN categories c … LEFT JOIN artisans a … WHERE … ORDER BY … LIMIT 8 OFFSET 0`, then tags via `loadTags`. |
| 8 | **Response** | `200 { "items": [ {id, name, price, stock, image, category, tags, …} ], "total": 9, "page": 1, "pages": 2, "pageSize": 8 }` (example numbers; the real totals come from the seed data). |
| 9 | Browser | `.then`: `setResult(data)`, `setStatus('ready')` → the grid of `ProductCard`s redraws; the count text and `Pager` update. `cancelled` flag ignores an older answer that arrives late. |
| 10 | Errors (AJAX handling) | Network failure: `send()` throws `ApiError('Cannot reach the server…', 0)`; non-OK answer throws `ApiError(data.error)`. `.catch` sets `status = 'error'` → card "We could not load the products". Empty result → "No crafts match your filters" + Clear Filters. |

## Cart (F3), second path

* `ProductCard` → `addToCart(id)` in `web/src/context/ShopContext.jsx`: refuses sold-out items (toast), caps quantity at `min(stock, 10)` (`limitFor`), saves to `localStorage` key `sc_cart` through the `useEffect` → `saveValue`.
* `cartItems` is derived from `cart` + the live product list (price comes from the API data, hidden/sold-out items are dropped); `cartCount` and `cartTotal` are summed from it. `CartDrawer` calls `updateQuantity` (below 1 removes the item) and `removeFromCart`.
* **Checkout button:** `goTo('/checkout')`; `Checkout.jsx` returns `<Navigate to="/login?next=/checkout">` for a guest. The browser sends only `{id, quantity}`; the server recalculates totals.

## Responsive layout

Tailwind breakpoints: product grid `grid-cols-2` → `md:grid-cols-3` → `xl:grid-cols-4`; filters hidden on small screens behind a "Filters" button (`filtersOpen`, `lg:block`). Check at 1280, 768 and 390 px for the screenshots.

## Likely questions

* *Why `cancelled` in the effect cleanup?* A slow old request must not overwrite a newer result.
* *Is the cart in the database?* No: browser `localStorage`; only checkout sends it.
* *Where does the JSON come from?* `listProducts` → `mapProduct` in `src/lib/products.js`.
* *Change drill:* "Add a 'Over RM 200' range" → add an entry to `PRICE_RANGES`. "Sort by name" → add to `SORT_OPTIONS` (the server already has `name` in `SORTS`).
