# Trace sheet: Awi (hosting, HTTPS, deployment)

**Main feature:** what happens when someone opens the live site and uses it, and how a release gets there.

## A. A visitor opens `https://sarawakcraft.nwwi.workers.dev/shop`

| # | Where | What happens |
|---|---|---|
| 1 | Browser | GET `/shop` over **HTTPS**. The certificate is Cloudflare's, nothing to install. |
| 2 | `wrangler.jsonc` → `run_worker_first: true` | Every request runs the Worker first, `src/index.js` → `fetch()`. If the visitor typed `http://`, the Worker answers **308** with `Location: https://…` (same path and query; 308 keeps a POST a POST). `localhost` is skipped so local development still works. |
| 3 | `src/index.js` → `env.ASSETS.fetch()` | `/shop` does not start with `/api/`, so the Worker hands it to the static files in `dist/` (binding `ASSETS`). `not_found_handling: single-page-application` returns `index.html` for any unknown path, and React Router draws the page. |
| 4 | `web/public/_headers` | Response gets `Strict-Transport-Security` (the browser uses HTTPS on its own for a year after the first visit), `X-Frame-Options: DENY`, `nosniff`, and a Content-Security-Policy (`script-src 'self'`, `connect-src 'self'`). |
| 5 | Browser | Page loads; React calls `fetch('/api/products?...')` (same origin), which goes through the Worker to `handle()`. |
| 6 | `src/index.js` | `matchRoute` finds the route, the handler queries D1 (binding `DB`) and returns JSON. Image uploads live in KV (binding `UPLOADS`). |
| 7 | Errors | `fetch()` wraps everything in `try/catch`: expected problems are `HttpError` (safe message); anything else is `console.error`-ed for us and the visitor sees "Something went wrong on our side" with status 500, no stack trace. |

## B. Deploying a release (from the README)

1. `npx wrangler d1 create sarawakcraft-db`, then `npx wrangler kv namespace create UPLOADS`; copy both ids into `wrangler.jsonc` (once).
2. `npx wrangler d1 migrations apply sarawakcraft-db --remote` applies `migrations/0001_schema.sql` and `0002_seed.sql` to the live database.
3. `npm run build` → Vite writes the React app to `dist/`.
4. `npx wrangler deploy` uploads `dist/` and the Worker. Secrets (`RESEND_API_KEY`, optional) are set with `wrangler secret put`, never committed.

## C. Git and submission (your areas)

* Repository link, collaborator access for all 8 members, `.gitignore` (keeps `.dev.vars`, `node_modules/`, `.wrangler/` out of Git; **no hosting or GitHub passwords in the zip**).
* Site must stay online until **31 Jan 2027**; test accounts are in the README.

## Likely questions

* *Why does `/shop` work on refresh if there is no server file called shop?* The SPA fallback in `assets.not_found_handling`.
* *Where does HTTPS come from?* Cloudflare terminates TLS on `workers.dev`. Plain HTTP is not refused by Cloudflare on `workers.dev`, so the Worker redirects it (308) and `_headers` sends HSTS. Cookies are `Secure`, so they only travel over HTTPS (`src/lib/auth.js`, `sessionCookie`).
* *Prove it:* `curl -I http://sarawakcraft.nwwi.workers.dev/` shows `308` and `Location: https://…`.
* *What differs between local and live?* Local uses `wrangler dev` with a local D1 file in `.wrangler/`; live uses the remote D1 and KV ids in `wrangler.jsonc`.
* *Change drill:* add a response header → edit `web/public/_headers`, rebuild, redeploy, check with browser DevTools → Network.
