# Task Division (TMN3223 Final Assessment)

Each member owns one part of the system across four things: its report section, its tests, its Git commits and its oral-exam explanation. Awi built and deployed the site, so he handles deployment, packaging and teaching the others the code.

Submission deadline: **Tuesday 22 December 2026** (check the exact time on eLEAP; aim to submit a day early).

## Roles

| Member | Role | Report section | Brief tests | Owns in the oral exam | Main files |
|---|---|---|---|---|---|
| Awi | Tech lead and deployment | 9 Deployment | none | Hosting, HTTPS, Git setup; teaches each member their area | `wrangler.jsonc`, `web/public/_headers`, `README.md` |
| Izzati | Report editor, accounts and validation | 1 Introduction, 2 Architecture, 10 Conclusion | F2, B1 | Register, login, profile, field rules, password hashing | `src/routes/auth.js`, `src/lib/auth.js`, `shared/validation.js`, `web/src/pages/Auth.jsx`, `web/src/pages/Account.jsx`, `docs/ARCHITECTURE.md` |
| Nessa | Database | 3 Database design | B3 | ERD, 8+ tables, keys, audit log, JOIN / GROUP BY / pagination queries | `migrations/`, `docs/ERD.md`, `docs/database-export.sql`, `src/lib/products.js` |
| Azi | Checkout and business rules | 4 Business logic | F4, T1, T2 | Order states, atomic checkout, rollback, overselling, the business rules (our own choice, `src/lib/rules.js`) | `src/routes/orders.js`, `src/lib/orders.js`, `src/lib/rules.js`, `shared/orderStatus.js`, `web/src/pages/Checkout.jsx` |
| Trisha | Security | 7 Security | S1, S2, S3, B2 | SQL injection, XSS, CSRF, sessions, role checks on the server | `src/lib/http.js`, `src/lib/auth.js`, `src/index.js`, `src/routes/admin.js` (role checks) |
| Harith | Front end and AJAX | 5 Front end and UX | F1, F3 | Responsive layout, product search and filters, cart, the `fetch()` feature | `web/src/pages/Shop.jsx`, `web/src/components/CartDrawer.jsx`, `web/src/context/ShopContext.jsx`, `web/src/api.js` |
| Cass | Admin and analytics | 6 Admin dashboard | F5 | Product, stock and order admin, dashboard charts and filters | `web/src/pages/admin/`, `web/src/components/Chart.jsx`, `src/routes/admin.js` |
| Xav | Testing lead and AI report | 8 Testing | E1, E2 | Test report, error handling, AI and Third-Party Usage Report | `test/api.test.mjs`, `docs/TESTING.md`, `docs/AI_USAGE.md`, `docs/CONTRIBUTION.md` |

Roles are assigned, not chosen. To swap, find someone to swap with and tell the group within 24 hours (by Thu 17 Dec, 1pm); otherwise the assignment stands.

## Marks at stake

* **Report (Rubric A, 15%)** is one mark for the group. A member who scores 0 to 2 on the viva can also lose Rubric A marks.
* **Oral exam (Rubric B, 15%)** is per person: Git contribution (4), viva and data-flow trace (7), live change request (4).
* **Biggest risk is Git (B1).** If one person made almost all the commits, the others score 1 out of 4 at best. Every member makes real, regular commits in their own area: bugs and gaps found while testing, missing server-side checks, test evidence and docs. Do not backdate or fake commits; the lecturer compares Git history with the contribution statement.

## Report outline (exactly 10 pages, single spaced)

Cover page, ERD file, full test report and AI report go in the zip as separate files; the report summarises them. Izzati trims or pads to land on 10 pages.

| # | Section | Pages | Owner | Must cover |
|---|---|---|---|---|
| 1 | Introduction and system overview | 0.5 | Izzati | Purpose, three user roles, live URL |
| 2 | Architecture and technology stack | 1 | Izzati | Architecture diagram, stack, every framework or library declared |
| 3 | Database design | 1.5 | Nessa | ERD, 8+ tables, two 1-to-many and one many-to-many, audit log, sample queries |
| 4 | Business logic and transactions | 1.5 | Azi | Order state flow, invalid transitions rejected, one-transaction checkout, rollback, stock recheck, 5 + 2 rules |
| 5 | Front end, UX and responsive design | 1 | Harith | Desktop / tablet / phone screenshots, the `fetch()` feature and its JSON, AJAX error handling |
| 6 | Admin dashboard and analytics | 1 | Cass | 3+ live charts, 2+ filters, low-stock list, reports |
| 7 | Security | 1.5 | Trisha | Each threat in Section 5 of the brief and how the code stops it; field rules on client and server |
| 8 | Testing summary | 1 | Xav | Table of all 15 tests with Pass / Fail; points to the full test report |
| 9 | Deployment | 0.5 | Awi | Host, HTTPS, no exposed errors, online until 31 Jan 2027, test accounts |
| 10 | Conclusion and limitations | 0.5 | Izzati | What works, known gaps, future work |

The lecturer confirmed we are free to choose our own business rules, so there is no assigned pair to match. Azi documents the rules actually implemented in `src/lib/rules.js` (R1 max 10 units per product, R2 max 2 unpaid orders, R3 unpaid orders expire after 30 minutes, R4 no cash on delivery above RM 500, R5 free delivery from RM 150, R6 login lockout after 5 wrong passwords, plus the order-status flow) and checks each is enforced on the server before writing Section 4. Ask the lecturer to confirm in writing (e.g. a forum or email reply) and keep it, in case it comes up in the viva.

## Test split (15 tests)

Each test records ID, category, requirement, preconditions, steps, test data, expected result, actual result, Pass / Fail and a screenshot. Owners run their tests on the live site and send the filled rows to Xav. A failing test is useful: fix it, commit the fix, re-test.

| ID | Category | What it tests | Owner |
|---|---|---|---|
| F1 | Functional | Keyword search, category and price filters, sorting, pagination | Harith |
| F2 | Functional | Register, login, edit profile, logout; password stored as a hash | Izzati |
| F3 | Functional | Add, update, remove cart items with correct totals; public user sent to login at checkout | Harith |
| F4 | Functional | Dummy payment creates order, reduces stock, shows receipt, sends email | Azi |
| F5 | Functional | Price / stock change and order-status change show to member and in audit log | Cass |
| B1 | Boundary | Registration: bad email, phone, 9-character password, mismatched confirm | Izzati |
| B2 | Boundary | Cart quantity 0 or above stock; image over 2 MB or wrong type | Trisha |
| B3 | Boundary | Admin product form: price 0 or 100,000, 3 decimals, stock 10,000 | Nessa |
| S1 | Security | SQL injection in search and login | Trisha |
| S2 | Security | Stored XSS in a profile or product field | Trisha |
| S3 | Security | Member opens an admin URL or calls an admin endpoint directly | Trisha |
| T1 | Transaction | Two users buy the last unit at once; only one succeeds | Azi |
| T2 | Business rule | Invalid order-status jump (e.g. Pending Payment to Completed) is rejected | Azi |
| E1 | Failure | Checkout fails midway; full rollback, no partial order, stock unchanged | Xav |
| E2 | Failure | Server or `fetch()` error shows a clear message, no stack trace or config leak | Xav |

### Crosswalk to the existing tests

`docs/TESTING.md` and `test/api.test.mjs` were numbered before this split, and some IDs differ from the brief's. Use this table when filling in the 15 rows. Do not renumber the existing tests (the evidence in `test-results.txt` refers to the old IDs).

| Brief ID | Covered by (existing ID) | Gap to close |
|---|---|---|
| F1, F2, F3, F4, F5 | F1, F2, F3, F4, F5 | Run on the live site; add screenshots |
| B1 | B1-brief (also B1, B2) | Row added and passing; add screenshots |
| B2 | B2-brief (qty) + E3 (image) | Row added and passing; add screenshots |
| B3 | B3 | Screenshots of the admin product form |
| S1 | S3 (SQL injection part) | Split out as brief S1 |
| S2 | S2-brief | Test failed first (product name accepted `<script>`); fixed in `shared/validation.js`, now passing. Add screenshots |
| S3 | S1 (roles on the server) | Rename in the report as brief S3 |
| T1 | T1 | Run on the live site |
| T2 | T3 (invalid status jumps) | Rename in the report as brief T2 |
| E1 | E1-brief (also T2 step 1) | Row added and passing; add screenshots |
| E2 | E1, E2 (server side) | `fetch()` failure row written in `docs/TESTING.md` but **not run yet**: do it in the browser and screenshot |

## Submission package

One zip named `<GROUP NAME>-PROJECT.zip`, assembled by Izzati with Awi. Missing any item drops A5 to 1 mark.

- [ ] Cover page (Izzati)
- [ ] Project report, 10 pages, also uploaded to eLEAP (Izzati)
- [ ] Source code (Awi)
- [ ] Database export (Nessa): `docs/database-export.sql`
- [ ] ERD (Nessa): `docs/ERD.md`
- [ ] Architecture diagram (Izzati): `docs/ARCHITECTURE.md`
- [ ] Testing report, all 15 tests with evidence (Xav): `docs/TESTING.md`, `docs/evidence/`
- [ ] Contribution statement, matching Git history (Xav, signed off by all): `docs/CONTRIBUTION.md`
- [ ] AI and Third-Party Usage Report: signed statement, usage log, verification, third-party list with versions and licences (Xav; everyone sends their own AI log entries): `docs/AI_USAGE.md`
- [ ] Git repository link (Awi)
- [ ] Deployed URL plus Member and Administrator test accounts, no hosting or GitHub passwords (Awi)

## Oral exam prep (everyone)

The viva is individual, so each member must be able to explain and change their own area alone.

1. **Walkthrough with Awi.** A 30-minute screen-share per member: which files, functions and tables make up their area. Record it.
2. **Git commits (B1, 4 marks).** Small, clearly described commits in your own area, spread over several days: fixes found in your tests, added server-side validation, better error messages, test evidence in `/docs/tests`. Write messages like "Add server check that cart qty does not exceed stock", not "update".
3. **Trace sheet (B2, 7 marks).** One page for your main feature: browser action, then request (URL, method, data), then server file and function, then SQL, then response and DOM update. Practise saying it without notes. Starter sheets for every member are in [trace-sheets/](trace-sheets/README.md); read the code behind yours and correct anything that differs. The checkout trace in `docs/ARCHITECTURE.md` is another example.
4. **Know one other area.** Pair up and quiz each other: Izzati with Trisha, Nessa with Cass, Azi with Xav, Harith with Awi.
5. **Explain your AI-assisted code.** Anything AI helped write, you must be able to explain and modify. Log it in `docs/AI_USAGE.md`.
6. **Live change drill (B3, 4 marks).** Practise likely change requests as a group, each person doing the part in their area: a new member status such as Suspended, a new validation rule, a new report field, a new transaction filter on the dashboard. For each, list affected files, change, test, demo.

## Timeline

| Date | What |
|---|---|
| Wed 16 Dec | Roles confirmed; swaps agreed by Thu 17 Dec, 1pm. Everyone gets repo access and pulls the code |
| Thu 17 to Fri 18 Dec | Awi's walkthroughs. Run your tests on the live site, fix and commit what fails, draft your report section |
| Sat 19 Dec | Report sections due to Izzati; test rows with screenshots due to Xav; AI log entries due to Xav |
| Sun 20 Dec | Izzati edits the report to exactly 10 pages; Xav finishes the test, contribution and AI reports; Awi checks HTTPS, error pages and test accounts |
| Mon 21 Dec | Zip assembled, everyone reviews it and signs the AI statement. Submit tonight if ready |
| Tue 22 Dec | Final submission deadline |
| Before the oral | Trace sheets, buddy quizzing, one live-change drill as a group |
