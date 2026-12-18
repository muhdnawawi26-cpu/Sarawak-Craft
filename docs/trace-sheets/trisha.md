# Trace sheet: Trisha (security)

**Main feature:** a logged-in *member* calls an admin endpoint directly (for example with `curl`): `PATCH /api/admin/orders/5/status` with `{"status":"completed"}`. Test S3.

| # | Where | What happens |
|---|---|---|
| 1 | Browser / curl | Request carries the cookie `sc_session=<64 hex chars>` and (if sent) `X-CSRF-Token`. Hiding the admin menu in `AdminLayout.jsx` is only for convenience; it is not the protection. |
| 2 | `src/index.js` → `handle()` | `matchRoute('PATCH', '/api/admin/orders/5/status')` returns access `'admin'`. Unknown path → 404, known path with a wrong method → 405. |
| 3 | `src/lib/auth.js` → `findSession()` | `readToken` accepts only 64 hex characters from the cookie. `sha256(token)` → `SELECT … FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`. Expired or suspended → no session. |
| 4 | `checkCsrf()` | Because the method is not GET/HEAD: if `Origin` is present its host must equal the site's host (else 403 "Cross-site request blocked"); and `X-CSRF-Token` must equal the token stored for the session (else 403). A forged page on another site has neither the cookie-bound token nor a matching Origin. |
| 5 | `requireAdmin(session)` | No session → **401**. Session whose `role !== 'admin'` → **403** "Administrator access only." The handler `admin.changeOrderStatus` **never runs**. |
| 6 | **Response** | `403 { "error": "Administrator access only." }`, nothing changes in the database. Visitor with no cookie gets 401. |

Why the check lives in the router: every route has an access level in one table (`routes` in `src/index.js`), so a new admin route cannot forget the role check.

## SQL injection (S1)

Search `/api/products?q=' OR 1=1 --` → `catalog.listProducts` → `likePattern(keyword)` (escapes `! % _`) → SQL is `… p.name LIKE ? ESCAPE '!' …` with the text passed through `.bind(...)`. It is **data, never SQL**, so it returns 0 items. Login does `SELECT * FROM users WHERE email = ?` the same way (401). `ORDER BY` comes from a fixed `SORTS` map, never from the URL; `IN` lists use `placeholders()`.

## XSS (S2)

1. **Input:** `hasMarkup` in `shared/validation.js` refuses `<` and `>` in product name, description, address and city; name rules allow only letters and ` '.@/-` (server and browser). This was added after test S2 failed.
2. **Output:** React escapes text by default and the code never uses `dangerouslySetInnerHTML`.
3. **Browser policy:** `web/public/_headers` sets `Content-Security-Policy: script-src 'self'`, so injected inline scripts do not run.
4. **Cookie:** `HttpOnly` so scripts cannot read the session.

## Other items you own (B2 and sessions)

* **Passwords:** PBKDF2 100,000 rounds + random salt; login lock after 5 failures (R6); same message for unknown email and wrong password.
* **Sessions:** 7 days; only the token hash is stored; `Secure; SameSite=Lax`; logout deletes the row; changing the password deletes the member's other sessions; suspending a member deletes all theirs.
* **Upload (B2):** `admin.uploadImage` rejects > 2 MB, detects type from the file's first bytes (JPG/PNG/WebP), ignores the user's file name and stores `<uuid>.<ext>`; `serveUpload` accepts only that exact pattern. **Cart quantity:** `readItems` rejects 0, negatives and fractions (400); stock check gives 409.
* **Errors:** `HttpError` messages are safe; anything else logs on the server and returns a generic 500.

## Likely questions

* *Why 404 instead of 403 for another member's order?* So order ids cannot be probed (`loadOwnOrder`).
* *Is CSRF needed if SameSite=Lax is set?* It is a second layer (older browsers, subdomains); we use both the Origin check and the token.
* *Change drill:* "Add a manager role who can view but not edit" → new `role` value (migration CHECK), a new `requireManager` in `auth.js`, route access level in `index.js`. "Lock for 30 min" → `RULES.lockMinutes`.
