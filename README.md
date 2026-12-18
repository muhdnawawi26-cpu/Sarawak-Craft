# Sarawak Craft

A mock online store for handmade Sarawak crafts (pua kumbu, beadwork, woven products, wood carvings, pottery, souvenirs).
Built for the TMT3693 / TMN3223 Web Application Development final assessment.

* **Live site:** https://sarawakcraft.nwwi.workers.dev
* **Source:** React + Vite + Tailwind (front end), a Cloudflare Worker (server), Cloudflare D1 (SQLite database)

## Test accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@sarawakcraft.example` | `Admin@Craft2026!` |
| Member | `member@sarawakcraft.example` | `Member@Craft2026!` |

Demo card for checkout: `4242 4242 4242 4242`, any future expiry (e.g. `12/34`), CVV `123`. FPX shows a simulated bank page. No real money moves.

## What it does

* **Public visitor** – browse, search, filter by category and price, sort and page through 22 products; view details; manage a cart; is sent to login/registration at checkout.
* **Member** – register (validated on the browser and again on the server), log in/out, edit profile, change password, check out with FPX / card / cash on delivery, see a receipt, order history and status, cancel an order, receive an email notification.
* **Administrator** – dashboard with live totals, 3 charts (sales over time, sales by category, orders by status) and 4 filters; manage orders (valid status moves only), products (price, stock, image upload, availability), categories and members; audit log and email log.

## Team and roles

| Member | Role | Owns |
|---|---|---|
| Awi | Tech lead and deployment | Hosting, HTTPS, Git setup, packaging, walkthroughs |
| Izzati | Report editor, accounts and validation | Register, login, profile, field rules, password hashing |
| Nessa | Database | ERD, tables, keys, audit log, queries |
| Azi | Checkout and business rules | Order states, atomic checkout, rollback, overselling |
| Trisha | Security | SQL injection, XSS, CSRF, sessions, server role checks |
| Harith | Front end and AJAX | Responsive layout, search and filters, cart, `fetch()` |
| Cass | Admin and analytics | Product, stock and order admin, dashboard charts |
| Xav | Testing lead and AI report | Test report, error handling, AI and Third-Party Usage Report |

Full division of work, report outline, test owners, submission checklist and timeline: [docs/TASK_DIVISION.md](docs/TASK_DIVISION.md).

Commit rule: small commits in your own area with clear messages (e.g. "Add server check that cart qty does not exceed stock", not "update"), spread over several days. Never backdate or fake commits.

## Run it on your computer

Needs Node.js 20 or newer.

```
npm install
npm run db:reset     # builds the local database from migrations/ (schema + seed data)
npm run build        # builds the React app into dist/
npm run api          # starts the Worker + database + site on http://localhost:8787
```

For front-end work with hot reload, keep `npm run api` running and, in a second terminal, run `npm run dev` (http://localhost:5173; `/api` calls are proxied to the Worker).

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server for the React app |
| `npm run build` | Production build into `dist/` |
| `npm run api` | Worker + local D1 + built site on port 8787 |
| `npm run db:reset` | Recreate the local database (stop `npm run api` first) |
| `npm run seed` | Regenerate `migrations/0002_seed.sql` from `scripts/make-seed.mjs` |
| `npm test` | 24 API tests (needs `npm run api` running) |
| `npm run export-db` | Write `docs/database-export.sql` |

## Deploy

```
npx wrangler d1 create sarawakcraft-db             # copy the database_id into wrangler.jsonc
npx wrangler kv namespace create UPLOADS           # copy the id into wrangler.jsonc
npx wrangler d1 migrations apply sarawakcraft-db --remote
npm run build
npx wrangler deploy
```

Optional: `npx wrangler secret put RESEND_API_KEY` delivers emails for real through Resend. Without it, every email is saved in the `email_log` table (shown in Admin → Audit Log).

## Project documents

| File | Content |
|---|---|
| [docs/TASK_DIVISION.md](docs/TASK_DIVISION.md) | Roles, report outline, test owners, submission checklist, oral-exam prep, timeline |
| [docs/trace-sheets/](docs/trace-sheets/README.md) | One-page viva trace sheet per member (browser → request → server → SQL → response) |
| [docs/ERD.md](docs/ERD.md) | Entity relationship diagram (12 tables) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture diagram, request trace, order flow, business rules, security measures |
| [docs/TESTING.md](docs/TESTING.md) | 24 documented tests and results |
| [docs/AI_USAGE.md](docs/AI_USAGE.md) | AI and Third-Party Usage Report |
| [docs/CONTRIBUTION.md](docs/CONTRIBUTION.md) | Contribution statement |
| [docs/database-export.sql](docs/database-export.sql) | Database export (schema + starting data) |

## Folder map

```
web/src/      React storefront and admin screens
shared/       validation rules + order-status flow used by both browser and Worker
src/          Worker: router (index.js), routes/, lib/
migrations/   schema and seed data
test/         API tests
scripts/      seed generator, database reset and export
docs/         report documents
```

## Notes

* Product photos are real photographs with credits on the Photo Credits page (`/credits`). Some small products share a photo with their larger sibling.
* Artisan names and stories are fictional sample content.
* The contact details in the footer are placeholders.
