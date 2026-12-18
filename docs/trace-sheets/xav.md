# Trace sheet: Xav (testing, error handling, AI report)

**Main feature:** what the user sees when things go wrong (tests E1, E2), and how the tests prove it.

## A. `fetch()` cannot reach the server (E2)

| # | Where | What happens |
|---|---|---|
| 1 | Browser | User action, e.g. Shop page loading products while offline / server stopped. |
| 2 | `web/src/api.js` → `send()` | `fetch('/api/…')` rejects. The `catch` throws `ApiError('Cannot reach the server. Please check your connection.', 0)`. |
| 3 | Caller | Shop: `.catch` → `setStatus('error')` → card "We could not load the products". Checkout: `catch (error)` → `showToast(error.message)`. Admin lists: `useApiList` `.catch` → red message. Nothing technical is shown. |

## B. The server answers with an error

| Case | Server code | Response | What the page shows |
|---|---|---|---|
| Expected problem (bad input, no stock, not allowed) | `throw new HttpError(status, message, fields)` anywhere | `{ error, fields }` with 400/401/403/404/405/409/429 | `ApiError.message` in a toast; `error.fields` beside the form inputs |
| Broken JSON body | `readJson()` | 400 `{ error: 'The request body must be valid JSON.' }` | message |
| Unknown route / wrong method | `matchRoute` | 404 "Not found." / 405 "Method not allowed." | message |
| Unexpected bug | `src/index.js` `catch`: `console.error(error)` (logs for us) | **500** `{ error: 'Something went wrong on our side. Please try again.' }` | that sentence only; no stack trace, SQL or file path |
| Non-OK answer without JSON | `send()` | `data.error` missing | "Something went wrong. Please try again." |

## C. Checkout fails midway (E1)

`POST /api/checkout` with 3 items where the last is short → `routes/orders.js` `checkout()`: the pre-check throws `HttpError(409, "Sorry, … only 1 left.")` before any write; if two buyers race, the `D1 batch` hits `CHECK (stock >= 0)`, is rolled back as a whole, and the `catch` returns 409 "someone else just bought the last units". Result: no `orders` row, every `products.stock` unchanged, message shown as a toast, catalogue reloaded (`loadCatalog()`). Tests: `E1-brief`, `T1`, `T2`.

## D. How the tests drive the API (`test/api.test.mjs`)

* `npm run db:reset` → `npm run api` (Worker on :8787) → `npm test` runs `node --test`.
* `Client` class = a tiny browser: keeps the `sc_session` cookie and the CSRF token, sends `Origin`, returns `{ status, data }`.
* Helpers create their own members and products (`newMember`, `createProduct`), so tests do not depend on each other.
* Result files: `docs/test-results.txt` (raw output), `docs/TESTING.md` (rows), screenshots in `docs/evidence/`.
* A failing test is evidence, not a problem: S2-brief failed first (product name accepted `<script>`), was fixed in `shared/validation.js`, re-run and passed.

## E. Reports you own

Test report (15 brief IDs, crosswalk in `docs/TASK_DIVISION.md`) · Contribution statement (must match `git log --author`) · AI and Third-Party Usage Report (signed statement, log entries from everyone, verification, third-party list with versions and licences).

## Likely questions

* *How do you know checkout rolled back?* The test reads stock before and after and lists the member's orders (0).
* *Why return the same 500 message for every bug?* Details help attackers; we log them server-side instead.
* *Change drill:* "Show a clearer message for 429" → in `send()` map status 429 to a custom text, then add a case to E2.
