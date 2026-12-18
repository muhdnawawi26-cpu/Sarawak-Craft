# Trace sheet: Izzati (accounts and validation)

**Main feature:** a visitor registers an account.

| # | Where | What happens |
|---|---|---|
| 1 | Browser, `web/src/pages/Auth.jsx` (register form) | Visitor fills the form and clicks the button. `handleSubmit` runs `checkRegistration(form)` from `shared/validation.js` (the same file the server uses). Errors are shown beside each field; nothing is sent if any exist. |
| 2 | `web/src/context/AuthContext.jsx` → `register(fields)` | Calls `api('/register', { method: 'POST', body: fields })` in `web/src/api.js`, which uses `fetch`. |
| 3 | **Request** | `POST /api/register`, JSON body `{ fullName, email, phone, address, city, postcode, state, password, confirmPassword }`. |
| 4 | `src/index.js` → `handle()` | `matchRoute` finds `['POST', '/api/register', 'guest', …]`. `findSession` finds no cookie. `checkCsrf(request, null)` only checks the `Origin` header (a guest has no token yet). |
| 5 | `src/routes/auth.js` → `register()` | `readJson` parses the body; `checkRegistration(body)` repeats **all** field rules on the server (browser checks can be bypassed). Any error → `HttpError(400, …, fields)`. |
| 6 | SQL (duplicate check) | `SELECT id FROM users WHERE email = ?` with the email trimmed and **lower-cased**. Found → 409 "already registered". |
| 7 | `src/lib/auth.js` → `hashPassword()` | PBKDF2-SHA-256, 100,000 rounds, random 16-byte salt, stored as `pbkdf2$100000$<salt>$<hash>`. The plain password is never stored. |
| 8 | SQL (insert) | `INSERT INTO users (full_name, email, phone, address, city, postcode, state, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`. Phone is stored as `0…` by `normalizePhone` (`+60 12-…` → `012…`). Then `SELECT * FROM users WHERE id = ?`. |
| 9 | `createSession()` | Random 32-byte session token + separate CSRF token. `INSERT INTO sessions (token_hash, user_id, csrf_token, expires_at)`: only the **SHA-256 of the token** is stored. |
| 10 | **Response** | `200 { user, csrfToken }` with `Set-Cookie: sc_session=…; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=7 days`. `publicUser()` leaves out the hash. |
| 11 | Browser | `AuthContext.startSession` calls `setCsrfToken`, stores `user`; `Auth.jsx` calls `navigate(next \|\| '/account')`, so the header and account page now show the logged-in member. A 400/409 instead fills `error.fields` into the form. |

## Login (short version)

`POST /api/login` → `auth.login`: `SELECT * FROM users WHERE email = ?` → unknown email or wrong password give the **same** 401 message → `verifyPassword` (recomputes PBKDF2, `safeEqual` compares in constant time) → 5 failures set `locked_until` (rule R6, 15 min, HTTP 429) → suspended account → 403 → success resets `failed_logins` and creates a session.

## Field rules (shared/validation.js)

Name 3–100 letters and ` '.@/-`; email format, stored lowercase and unique; phone Malaysian mobile; postcode 5 digits; password 10–64 with upper, lower, number, special, and confirmation must match; free-text fields refuse `<` and `>`.

## Likely questions

* *Why validate twice?* Browser = fast feedback; server = the only check an attacker cannot skip.
* *Why store the token hash in `sessions`?* A leaked database cannot be used to log in.
* *Same password, two users: same hash?* No, the random salt makes them differ.
* *Change drill:* "Add a rule: password must not contain the email" → edit `checkPassword`/`checkRegistration` in `shared/validation.js` (both sides change at once), add a case to test B1.
