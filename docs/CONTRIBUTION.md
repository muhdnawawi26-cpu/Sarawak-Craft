# Contribution Statement

Roles follow [TASK_DIVISION.md](TASK_DIVISION.md). The Git history (`git log --author`) is the evidence the lecturer will inspect, so every member must make real commits in their own area. Fill in the Student ID and Commits columns from the real history; do not estimate them.

| Member | Student ID | Role | Main parts | Example files | Tests | Report section | Commits |
|---|---|---|---|---|---|---|---|
| Awi | *(id)* | Tech lead and deployment | Hosting, HTTPS, Git setup, packaging, walkthroughs | `wrangler.jsonc`, `web/public/_headers`, `README.md` | none | 9 | |
| Izzati | *(id)* | Report editor, accounts and validation | Register, login, profile, field rules, password hashing, report editing | `src/routes/auth.js`, `src/lib/auth.js`, `shared/validation.js`, `web/src/pages/Auth.jsx` | F2, B1 | 1, 2, 10 | `fe863d7` (test evidence) |
| Nessa | *(id)* | Database | ERD, schema, keys, audit log, queries | `migrations/`, `docs/ERD.md`, `docs/database-export.sql` | B3 | 3 | |
| Azi | *(id)* | Checkout and business rules | Order states, atomic checkout, rollback, overselling, business rules | `src/routes/orders.js`, `src/lib/orders.js`, `src/lib/rules.js`, `shared/orderStatus.js` | F4, T1, T2 | 4 | |
| Trisha | *(id)* | Security | SQL injection, XSS, CSRF, sessions, server role checks | `src/lib/http.js`, `src/lib/auth.js`, `src/index.js` | S1, S2, S3, B2 | 7 | |
| Harith | *(id)* | Front end and AJAX | Responsive layout, search and filters, cart, `fetch()` feature | `web/src/pages/Shop.jsx`, `web/src/components/CartDrawer.jsx`, `web/src/api.js` | F1, F3 | 5 | |
| Cass | *(id)* | Admin and analytics | Product, stock and order admin, dashboard charts and filters | `src/routes/admin.js`, `web/src/pages/admin/`, `web/src/components/Chart.jsx` | F5 | 6 | |
| Xav | *(id)* | Testing lead and AI report | Test report, error handling, AI and Third-Party Usage Report, this statement | `test/api.test.mjs`, `docs/TESTING.md`, `docs/AI_USAGE.md` | E1, E2 | 8 | |

Group name: *(group name)*  ·  Git link: *(repository URL)*  ·  Deployed URL: https://sarawakcraft.nwwi.workers.dev

Signed off by all members:

| Member | Signature | Date |
|---|---|---|
| Awi | | |
| Izzati | | |
| Nessa | | |
| Azi | | |
| Trisha | | |
| Harith | | |
| Cass | | |
| Xav | | |
