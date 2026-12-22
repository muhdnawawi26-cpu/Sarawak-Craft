# Testing Report

25 automated API tests in [`test/api.test.mjs`](../test/api.test.mjs) plus a browser run of the full shopping and admin flow.

```
npm run db:reset      # fresh local database (stop `npm run api` first)
npm run api           # start the Worker on http://localhost:8787
npm test              # run the 25 tests
```

**Result of the last run: 25 passed, 0 failed** – the raw output is in [`test-results.txt`](test-results.txt).
The browser walkthrough (home, search, pagination, register, checkout, receipt, account, admin dashboard, product form, mobile width) also passed with no console errors; screenshots are in [`evidence/`](evidence/).

The brief requires 15 tests (F1–F5, B1–B3, S1–S3, T1–T2, E1–E2), each with an owner. Owners and a crosswalk from the IDs below to the brief's IDs are in [TASK_DIVISION.md](TASK_DIVISION.md#test-split-15-tests). Screenshots are in `evidence/tests/`.

Every test starts from its own new accounts and products, so tests can run in any order and be repeated.

Test accounts (also in the README): admin `admin@sarawakcraft.example` / `Admin@Craft2026!`, member `member@sarawakcraft.example` / `Member@Craft2026!`.

## Required functional tests

| ID | Category | Requirement | Preconditions | Steps | Test data | Expected result | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| F1 | Functional | Browse and search: keyword and category/price filters show only matching, available products, sorted and paginated | Seed data loaded | 1. Search `beaded` sorted by price. 2. Filter category + price range. 3. Request page 1 and 2 of 8 | `q=beaded`; `wood-carvings`, RM 50–100; `pageSize=8` | Every result contains the keyword and is available; prices ascending; filter limits respected; pages differ and `pages = ceil(total/8)` | As expected | Pass | `test-results.txt` F1; browser run (prices 42, 48, 65, 88, 95, 150); `evidence/tests/F1-*.png` |
| F2 | Functional | Registration and login: register, log in, edit profile, log out; password stored hashed | None | 1. Register. 2. Edit profile. 3. Log out; `GET /api/me` is empty. 4. Log in again. 5. Read the password column in the database | New unique email, valid details | Account created, profile changed, session ends on logout, stored value starts `pbkdf2$100000$` and does not contain the password | As expected | Pass | `test-results.txt` F2; `evidence/tests/F2-B1-test-summary.png` |
| F3 | Functional | Cart: totals are correct; a public user is sent to login at checkout | Two products with known prices | 1. Visitor posts a checkout → 401 (the page redirects to `/login?next=/checkout`). 2. Member checks out 2 × RM 65 + 1 × RM 38 | Cart ids and quantities only | Server-computed subtotal 168, free delivery, total 168. Browser run: guest redirected to login | As expected | Pass | F3; browser run "guest is redirected to login at checkout"; `evidence/tests/F3-*.png` |
| F4 | Functional | Checkout and receipt: order with right status, stock reduced, receipt shown, email sent | Product with stock 10 | 1. Pay by demo card for 3 units. 2. Read the receipt. 3. Admin reads the email log. 4. FPX order then bank approval | Card 4242 4242 4242 4242 | Status `confirmed`, stock 7, receipt lists 3 units with history, email logged with the order number; FPX is `pending_payment` then `confirmed` | As expected | Pass | F4; `evidence/ui-receipt.png`; `evidence/tests/F4-*.png` |
| F5 | Functional | Admin management: price/stock change and valid status change reach the member and the audit log | Admin login, a member order | 1. Admin changes price and stock. 2. Anyone reads the product. 3. Admin moves the order to processing. 4. Member reads the order. 5. Admin reads the audit log | Price 64.50, stock 25 | New price and stock visible to the public; member sees `processing`; audit log has `product.price`, `product.stock`, `order.status` | As expected | Pass | F5; `evidence/ui-admin.png`; `evidence/tests/F5-*.png` |

## Boundary / invalid input

| ID | Category | Requirement | Preconditions | Steps | Test data | Expected result | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| B1 | Boundary | Password rules 10–64 characters with upper, lower, number, special; confirmation must match | None | Register with bad then good passwords | 9 characters; no uppercase; no lowercase; no number; no special; 10-character valid; mismatched confirmation | Each bad one gets HTTP 400 with a `password` message; the 10-character one is accepted; mismatch is refused | As expected | Pass | B1 |
| B2 | Boundary | Contact fields: phone, postcode, name, address, email; email unique and lowercase | None | Register with one wrong field at a time | `0212345678`, `012345`, postcode `9430`, name `Al` and `Bob123`, state `Atlantis`, address `Short`, email `not-an-email`; `+60 12-876 5432`; same email in capitals twice | Each wrong field is refused with its own message; `+60…` accepted and stored as `0128765432`; the second registration is 409 | As expected | Pass | B2 |
| B3 | Boundary | Product rules: price, stock, name, description, unique name per category | Admin login | Create products with limit values | price 0, 100000, 12.345, -5; stock 10000, -1, 1.5; name `Ab`; short description; price 99999.99 and stock 9999; same name twice | Invalid values 400 with a field message; the largest allowed values accepted; duplicate name 409 | As expected | Pass | B3; `evidence/tests/B3-*.png` |

## Security / authorization

| ID | Category | Requirement | Preconditions | Steps | Test data | Expected result | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| S1 | Security | Every protected operation checks the role on the server | A visitor and a member | Call admin endpoints without login and as a member; member reads/cancels another member's order | `/api/admin/dashboard`, `/members`, `/products`, `/audit` | Visitor 401; member 403; another member's order 404 | As expected | Pass | S1; `evidence/tests/S3-brief-member-blocked-403.png`; `evidence/tests/S1-*.png` |
| S2 | Security | CSRF protection | Logged-in member | Send a profile update without the token, with a wrong token, and from another Origin | `X-CSRF-Token` missing / `wrong`; `Origin: https://evil.example` | All three 403; the normal request 200 | As expected | Pass | S2; `evidence/tests/S2-csrf.png` |
| S3 | Security | SQL injection and XSS | None | Search, log in and register with attack text | `' OR 1=1 --` as search; `admin…' OR '1'='1` as email; `<script>alert(1)</script>` as name | Search returns 0 items (treated as text); login 401; the name is rejected with 400 | As expected | Pass | S3; `evidence/tests/S3-sql-search.png` |
| S4 | Security | Sessions and passwords: brute-force lock, no secret in responses | A registered member | 5 wrong passwords, then the right one; admin lists members | `Wrong@Password1` ×5 | 5 × 401, then 429 even with the right password; member list contains no hash | As expected | Pass | S4 |

## Transaction / business rules

| ID | Category | Requirement | Preconditions | Steps | Test data | Expected result | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| T1 | Transaction | Prevent overselling when two users buy the last unit | Product with stock 1; two members | Both check out the same moment (`Promise.all`) | quantity 1 each | One 201 and one 409; stock is 0, never negative | As expected | Pass | T1 |
| T2 | Transaction / rules | Checkout is one transaction; rules R1, R2, R4 | Products with stock 20 and 1 | 1. Order 2 of the plentiful product and 5 of the scarce one. 2. Quantity 11. 3. Cash on delivery above RM 500. 4. Three FPX orders in a row | See test | First is 409 and **no order exists and neither stock changed**; quantity 11 → 409; COD → 409; the third unpaid order → 409 | As expected | Pass | T2 |
| T3 | Business rule | Order flow: reject invalid transitions; cancelling returns stock once | Confirmed order of 4 units | Confirmed → Completed; → Processing → Completed → Processing; member cancels another order twice | stock 10 | Skipping is 409; Completed is final (409); cancelling gives back the units exactly once | As expected | Pass | T3; `evidence/tests/T3-*.png` |
| T4 | Business rules R11, R12 | Minimum order RM 40 before delivery; at most 2 units of a product with 5 or fewer left | Product at RM 39.90 (stock 20); product with stock 5 | 1. Buy 1 × RM 39.90. 2. Buy 2. 3. Buy 3 of the low-stock product. 4. Buy 2 | RM 39.90; stock 5 | 1 → 409 "minimum order", stock unchanged; 2 → 201; 3 → 409 "at most 2", stock unchanged; 4 → 201, stock 3 | As expected | Pass | T4; `evidence/tests/T4-*.png` |

## Failure / error handling

| ID | Category | Requirement | Preconditions | Steps | Test data | Expected result | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| E1 | Failure | Bad requests get clear errors without technical details | Logged-in member | Send broken JSON, empty cart, unknown product, fractional quantity | `{not json`; `[]`; `no-such-product`; `1.5` | 400 / 400 / 409 / 400; the broken-JSON body contains only an `error` message | As expected | Pass | E1 |
| E2 | Failure | Not found and wrong method; no stack trace or SQL leaks | None | `GET` an unknown product and route; `DELETE /api/products` | – | 404, 404, 405; no `SQLITE`, file path or stack text | As expected | Pass | E2 |
| E3 | Failure / security | Image upload: JPG/PNG/WebP, max 2 MB, renamed by the server | Admin login | Upload a real PNG named `../../evil.php.png`; a text file named `shell.png`; a 2 MB + 1 byte file | – | First stored as `/api/uploads/<uuid>.png`; fake file and oversize file 400 | As expected | Pass | E3; `evidence/tests/E3-*.png` |

## Rows added to match the brief's 15 test IDs

These fill the gaps listed in the crosswalk in [TASK_DIVISION.md](TASK_DIVISION.md). Each is an automated test in `test/api.test.mjs` ending in `-brief`; the last run passed (see `test-results.txt`). Screenshots from the live site are in `evidence/tests/`. T1 and T2 are shown by the automated test output.

| ID | Category | Requirement | Preconditions | Steps | Test data | Expected result | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| B1 (brief) | Boundary | Registration: bad email, bad phone, 9-character password, mismatched confirmation | None | Register with one bad field at a time | `not-an-email`, `a@b`; `12345`, `abcdefghij`; `Aa1!aaaaa`; confirm `Different@Pass1` | Each gets HTTP 400 with a message on that field | As expected | Pass | `test-results.txt` B1-brief; `evidence/tests/F2-B1-test-summary.png` |
| B2 (brief) | Boundary | Cart quantity 0 or above stock is refused on the server | Product with stock 3 | Check out quantity 0, -1, then 4 | quantity `0`, `-1`, `4` | 0 and -1 → 400; 4 → 409; stock stays 3; no order created | As expected | Pass (quantity part; image 2 MB / type part is E3) | B2-brief, E3; `evidence/tests/B2-cart-quantity.png` |
| S2 (brief) | Security | Stored XSS: script text in a product or profile field | Admin and member login | Create a product with `<script>` in the name and in the description; save a profile address with `<script>` | `<script>alert(1)</script>` | All refused with 400 and a field message, so nothing is stored | **First run failed**: the product name was accepted (201). Fixed by `hasMarkup` in `shared/validation.js` (address, city, product name, description); re-run passes | Pass after fix | S2-brief; `evidence/tests/S2-brief-xss.png` |
| E1 (brief) | Failure | Checkout fails midway: full rollback | Three products, the last with stock 1 | Check out 2 + 3 + 2 units (last one short) | stock 10, 10, 1 | 409 with a plain message; no order; all three stocks unchanged | As expected | Pass | `test-results.txt` E1-brief; `evidence/tests/E1-rollback-test.png` |
| E2 (brief) | Failure | A `fetch()` error shows a clear message in the page | Live site open in the browser | 1. Open Shop. 2. Set DevTools → Network to Offline. 3. Load the Wood Carvings category. 4. Set Network back to No throttling and reload the page | Network: Offline | Clear message; no stack trace or config in the page | "We could not load the products. Please check your connection and try again." shown with a Try Again button; the 3 wood carvings loaded again once online | Pass | `evidence/tests/E2-offline.png`, `evidence/tests/E2-recovered.png` |

## Extra tests (dashboard and admin lists)

| ID | Category | Requirement | Steps | Expected result | Result | Evidence |
|---|---|---|---|---|---|---|
| D1 | Functional | Dashboard shows live totals, chart data and working filters | Read totals; filter by category, by a future date, by status | Chart totals add up to the headline sales; each filter narrows the data | Pass | `evidence/tests/D1-*.png` |
| D2 | Functional | Admin member/order filters, category rules, suspended member | Search members, filter orders, create/delete categories, suspend a member | Filters match; duplicate category 409; category with products cannot be deleted; suspended member is logged out | Pass | `evidence/tests/D2-*.png` |

## Browser walkthrough (manual script, Chrome headless)

| Step | Result |
|---|---|
| Home page shows 4 featured products loaded from the API | Pass |
| `/shop?q=beaded&sort=price_asc` lists prices in ascending order | Pass |
| Shop has 8 products per page and page 2 loads without a reload | Pass |
| Guest opens `/checkout` and lands on `/login?next=/checkout` | Pass |
| Registration shows client-side errors, rejects a weak password, then creates the account and returns to checkout | Pass |
| Card form shows its errors, then the demo card places the order and the receipt shows *Confirmed* and the email notice | Pass |
| Account page lists the order; admin login shows the dashboard with 3 charts; the category filter redraws them | Pass |
| Admin product form opens as a dialog; admin order table lists orders | Pass |
| Shop has no horizontal scroll at 390 px wide | Pass |
