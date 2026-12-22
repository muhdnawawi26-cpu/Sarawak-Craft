# AI and Third-Party Usage Report

**Project:** Sarawak Craft (TMN3223 Web Application Development, Group 11)

This report has four parts: the signed acknowledgement, the AI usage log, how AI output was verified, and the third-party list.

## 1. Acknowledgement statement

> We acknowledge using **Claude / Claude Code, ChatGPT, Gemini and Copilot** for **drafting and writing website code, tests and documents, planning tests and tasks, explaining code, troubleshooting, checking test results, and reviewing the ERD and report wording**, as listed in this report. We reviewed, tested and modified all AI output and take full responsibility for this work.

| Member | Signature | Date |
|---|---|---|
| Nawawi | | |
| Izzati | | |
| Vanessa | | |
| Azizah | | |
| Trisha | | |
| Harith | | |
| Cassidy | | |
| Xavier | | |

## 2. AI usage log

| Tool | Member | Date | Purpose | Files affected | Main prompts (summary) |
|---|---|---|---|---|---|
| Claude Code (Claude Sonnet 5.5) | Nawawi | 19 Nov 2026 | First draft of the website: turn an earlier shop project of ours into the Sarawak Craft storefront (React + Tailwind) | `web/src/**`, `web/index.html`, `wrangler.jsonc` | "the project should be Sarawak Craft… change all the theme and the UI" |
| Claude Code | Nawawi | 19 Nov 2026 | Match the layout to a reference picture; add scroll animations, real photos with credits and the hornbill logo | `web/src/components/*`, `web/src/pages/*`, `web/public/photos/*`, `web/src/data/photoCredits.js` | "make the website UI look like this… and don't use AI generated pictures… add scroll animations" |
| Claude Code | Nawawi | 19 Nov 2026 | Textile border patterns, accessibility pass, FPX bank and card detail forms | `web/src/data/motifs.js`, `web/src/components/Decor.jsx`, `web/src/pages/Checkout.jsx` | "use your own design not real photo…"; "when using FPX or card I need to fill in the details first" |
| Claude Code | Nawawi | 19 Nov 2026 | Back end: database schema and seed data, Worker API, business rules, transactions and security | `migrations/*`, `src/**`, `shared/*`, `scripts/*` | "check again using this project instruction… start the backend plan and do all the requirements as in brief" |
| Claude Code | Nawawi | 19 Nov 2026 | Connect the storefront to the API; admin dashboard with Chart.js; login, registration, account and receipt pages | `web/src/api.js`, `web/src/context/*`, `web/src/pages/**`, `web/public/_headers` | Same as above |
| Claude Code (Claude Opus 5.5) | Nawawi | By 18 Dec 2026 (first commit) | Automated tests, browser walkthrough, ERD, architecture and testing documents | `test/api.test.mjs`, `docs/*` | Same as above |
| Claude | Nawawi | 18 Dec 2026 | Upload the draft to the group's GitHub repository | Whole repository (commit `e1cb54a`) | Upload the draft so other members can do their own parts |
| Claude | Nawawi | 18 Dec 2026 | Add missing automated tests for brief IDs B1, B2, S2 and E1 | `test/api.test.mjs`, `shared/validation.js` | Add the missing tests so every test ID in the brief has an automated test |
| Claude | Nawawi | 18 Dec 2026 | Redirect plain `http://` to HTTPS and add the HSTS header | `wrangler.jsonc`, `src/index.js`, `web/public/_headers` | Fix plain http:// not redirecting to HTTPS |
| Claude | Nawawi | 18 Dec 2026 | Add a Log Out option for admins and members | `web/src/components/Header.jsx`, `web/src/pages/admin/AdminLayout.jsx`, `web/src/pages/Account.jsx` | Add a Log Out option for admins and members |
| ChatGPT | Izzati | 19–20 Dec 2026 | Understand the registration, login, profile-edit and logout flow; prepare the trace sheet and oral explanation | None changed; studied `shared/validation.js`, `src/routes/auth.js`, `src/lib/auth.js`, `web/src/pages/Auth.jsx`, `web/src/context/AuthContext.jsx` | Explain the Accounts and Validation role and trace its flow across the frontend, API, validation and authentication modules |
| ChatGPT | Izzati | 20–21 Dec 2026 | Understand field rules, duplicate-email handling, PBKDF2 password hashing, session cookies and CSRF | None changed; used for study and documentation | Review the validation rules and password/session handling, and explain why validation runs on both client and server |
| ChatGPT | Izzati | 21 Dec 2026 | Find the automated tests that cover F2 and B1 | None changed; read `test/api.test.mjs` | Identify the tests relevant to F2 and B1 |
| ChatGPT | Izzati | 21–22 Dec 2026 | Set up and troubleshoot the local test environment | None changed | Guide the setup of Node.js, npm dependencies, Wrangler and the local API server |
| Gemini | Vanessa | 29 Nov 2026 | Check the ERD structure | `docs/ERD.md`, `SarawakCraftERD.jpg` | "review this diagram"; "does the relationships matches the ERD.md" |
| Gemini, Copilot | Vanessa | 8 Dec 2026 | Check the phrasing, formatting and caption of Table 3.1 (`audit_log` and `email_log`) | Project report, Section 3.1 | "do for this now: Admin actions (product.\*, order.status, member.status, category.\*) with old/new values."; "do for this now: Outgoing receipts/notices with status CHECK (sent, logged, failed); nullable user_id."; "how should i label this table" |
| Gemini | Vanessa | 10 Dec 2026 | Fit Section 3 to its page budget, check the ERD packaging rules, polish the cross-reference sentence | Project report, Sections 3.1–3.4; `SarawakCraftERD.jpg`; `docs/ERD.md` | "I've already occupied 1 and a half pages and i still haven't add 3.2, 3.3, and 3.4"; "can i just not add ERD in my report, meaning that i separate it in another file"; "can you check this shortened version" |
| Gemini, Copilot | Vanessa | 15 Dec 2026 | Review the wording and table formatting of prose she wrote | Project report, Sections 3.2 and 3.3, Table 3.2 | "can i rewrite this: Passwords use PBKDF2-SHA256..."; "can i rewrite this: Top-products aggregation and FK lookups."; "is this okay" |
| Gemini | Vanessa | 19 Dec 2026 | Check the updated Mermaid ERD code | `docs/ERD.md`, `SarawakCraftERD.jpg` | "review this updated diagram"; "so when i updated the ERD.md code with the new code, it automatically showed this erd table, is it okay?" |
| Gemini | Harith | 15 Dec 2026 | Explain the missing `dist/` folder error and the `ECONNREFUSED` error when running tests locally | None | Help troubleshoot the missing `dist/` folder for `wrangler dev` and `ECONNREFUSED` when running `npm test` |
| Gemini | Harith | 18 Dec 2026 | F1: check the React state syntax for hiding stale counts and pagination, and for a retry button | `web/src/pages/Shop.jsx` (commits `c338e19`, `33bfcc4`) | Double-check the React edits for the error-state cleanup and the Try Again button |
| Gemini | Harith | 18 Dec 2026 | F1: confirm that the newest and name sort keys match the server's allowed list | `web/src/pages/Shop.jsx` (commit `e5a5c13`) | Double-check the React edit that exposes the Newest and Name: A to Z sort options |
| Gemini | Harith | 21 Dec 2026 | F3: confirm that the cart and guest redirect were not affected by the `Shop.jsx` changes | None | Check that the cart and guest redirect still work after the `Shop.jsx` changes |
| Gemini | Cassidy | 21 Dec 2026 | F5: explain the 403 responses from admin requests; review screenshots of the stock edit, order status update and audit log | None; test evidence only | Whether the checks must be done in the admin account; how to verify the edits and audit log; which member-side screenshots were still missing |
| Gemini | Cassidy | 21 Dec 2026 | T3: help write the browser console `Promise.all` snippet that sends two cancel requests at once | None; test snippet only | How to get the CSRF token and order ID from DevTools, run the `Promise.all` double-cancel in the Console, and read the 200/409 output and the stock restore |
| Gemini | Cassidy | 21 Dec 2026 | D1: check the unfiltered and filtered dashboard views and Network status codes | None; test evidence only | Whether the dashboard filter screenshots were right, and how to capture a before/after pair (Wood Carvings + Cancelled only against the baseline) |
| Gemini | Cassidy | 21 Dec 2026 | D2: guide safe live checks of members, orders and a temporary category | None; test evidence only | What steps to run for Members, Orders and Categories (create TEMPORARY CATEGORY, then delete it to keep the live site clean); put the AI usage log into a copyable format |
| Claude (Claude Opus 5.6) | Xavier | 22 Dec 2026 | Summarise the assessment brief and assigned role; plan the remaining work | None | Shared the task division, brief and report, and asked "tell me step by step what should I do" |
| Claude (Claude Opus 5.6) | Xavier | 22 Dec 2026 | Interpret test screenshots and draft test records | `docs/TESTING.md` | Shared screenshots of B3, F1, F3, F4, F5, T3, T4, D1, D2 and E2 with the result of each |
| Claude (Claude Opus 5.6) | Xavier | 22 Dec 2026 | Draft the testing summary; run the automated tests on a copy of the repository; suggest a clearer price error message | Project report, Section 8 | Same as above |
| Claude (Claude Opus 5.6) | Xavier | 22 Dec 2026 | Check the report for errors; prepare an architecture diagram and website screenshots for the report and submission package | Project report, architecture diagram | Shared the report PDF and asked "tell me what to change" |
| Claude (Claude Opus 5.6) | Xavier | 22 Dec 2026 | Combine the members' logs into this report | `docs/AI_USAGE.md` | "update ai usage, change AI_USAGE.md delete then use my own vers" |
| Claude | Azizah | 27 Nov 2026 | Divide the report and oral exam tasks among the 8 members, based on the brief and both rubrics | Task division document | "help us with this project … we need to divided our task among our 8 group member" |
| Claude | Azizah | 16 Dec 2026 | Check the project code against the brief for missing requirements, and how to move the rebuilt code into the GitHub repository | None; findings noted in the task division document | "Could you crosscheck if we missed anything in the project zip file"; "how do we deal with the github repo" |
| Claude | Azizah | 18 Dec 2026 | Implement business rules R11 (minimum order RM 40) and R12 (at most 2 units of a low-stock product), with test T4 | `src/lib/rules.js`, `src/routes/orders.js`, `test/api.test.mjs` | "the rules are up to us, how can we implement them?" |
| Claude | Azizah | 18 Dec 2026 | Draft Section 4, the order status flow figure and the business rules table | Project report, Section 4, Figure 4.1 and Table 4.1 | "Draft up a clean structure section for business logic and transactions" |
| Claude | Azizah | 18 Dec 2026 | Align R11, R12 and T4 with Nawawi's updated code, fix the npm test script and update the related documents | `package.json`, `README.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/AI_USAGE.md`, `docs/TASK_DIVISION.md`, `docs/trace-sheets/azizah.md` | "updated the code so could you please help align everything if needed" |
| Claude | Azizah | 21 Dec 2026 | Insert Section 4 into the group report, check the report formatting and compile her AI log | Project report, Section 4 | "Does my draft fit into the current report structure"; "Could i have a clean and bullet pointed ai log so i can pass on to xav" |
| Claude | Trisha | 20 Dec 2026 | Access control test: visitors and members cannot reach the admin API | `docs/evidence/tests/S1-visitor-blocked.png`, `S1-member-blocked.png` | "How do I test if an admin API endpoint blocks unauthenticated users and normal members?" |
| Claude | Trisha | 20 Dec 2026 | CSRF test: a request that changes data without a token is refused | `docs/evidence/tests/S2-csrf.png` | "Give me a browser console fetch() snippet to test CSRF protection on a PUT /api/me endpoint" |
| Claude | Trisha | 20 Dec 2026 | XSS test: script tags are blocked in profile fields | `docs/evidence/tests/S2-brief-xss.png` | "What is a safe basic XSS test payload to check form input validation?" |
| Claude | Trisha | 20 Dec 2026 | SQL injection test on the shop search | `docs/evidence/tests/S3-sql-search.png` | "How do I test a product search bar for basic SQL injection safely?" |
| Claude | Trisha | 20 Dec 2026 | Image upload test: a real image is accepted and a disguised file is refused | `docs/evidence/tests/E3-real-image.png`, `E3-fake-image.png` | "How can I test product image upload validation with a real image vs. a fake renamed file?" |
| Claude | Trisha | 20 Dec 2026 | Cart quantity test: zero, negative and very large quantities are refused by the server | `docs/evidence/tests/B2-cart-quantity.png` | "Write a DevTools console script to test POST /api/checkout with quantities 0, -1, and 999 using the CSRF token from /api/me." |

## 3. Verification: how AI output was checked, tested and changed

| Member | What was checked, tested or changed |
|---|---|
| Nawawi | Reviewed and edited the code of the first draft. Made a fresh clone of the repository to check for leftover files and secrets. Ran `npm test` (24 passed, 0 failed at that time). Confirmed on the live site that `http://` returns a 308 redirect to `https://`, that the HSTS and CSP headers are present, and that both test accounts log in. Tested every Log Out button with both accounts, locally and live, and changed the redirect from the login page to the home page. |
| Izzati | Compared the explanations with the actual source files. Checked the names and assertions of the F2 and B1 tests. Ran the setup commands in PowerShell and checked the output. Her later test run passed 25 of 25 (`docs/evidence/tests/F2-B1-test-summary.png`). ChatGPT did not write or change the implementation files. |
| Vanessa | Checked all Gemini and Copilot suggestions against `migrations/0001_schema.sql`, `src/routes/admin.js` and the live repository files before changing anything. Then shortened the Section 3 wording and tables to fit the 1.5-page budget, moved the full ERD out of the report into a separate file (`SarawakCraftERD.jpg`), and updated `docs/ERD.md` with four corrected nullable and cardinality relationships. |
| Harith | Made the `Shop.jsx` edits, rebuilt the site and ran `npm test` (24 passed at that time). Tested offline mode in DevTools and confirmed that pagination hides and "Unable to load count" is shown until recovery. Checked all 6 sort options and their URLs. Checked the guest redirect and the cart total (RM 168.00, free delivery). |
| Cassidy | Ran all live tests and made the pass/fail decisions personally. Confirmed the stock and order status changes in the admin pages and audit log, the 409 response to the second cancel request, the dashboard totals before and after filtering, and the creation and removal of the temporary category. Confirmed that the member's order page shows the new Processing status (`docs/evidence/tests/F5-member-order-processing.png`). Not checked live: a future-date dashboard filter, and the duplicate-name, category-in-use and member-suspension rules. |
| Azizah | Tested rules R11 and R12 on the live site: a RM 38.00 order and an order of 3 low-stock items were refused, and valid orders were accepted. Tested checkout, the receipt, the order history and the stock change for F4 (`docs/evidence/tests/F4-*.png`, `T4-*.png`). |
| Trisha | Ran each test on the live site and saved a screenshot. A visitor got "Please log in to continue." and a member got "Administrator access only." from the admin API. A profile update without a CSRF token returned 403. The profile form refused `<script>` text. Searching `' OR 1=1 --` returned 0 products. A fake `shell.png` was refused. Cart quantities 0 and -1 returned 400, and 999 returned 409. |
| Xavier | Ran `npm test` on his own laptop on 22 Dec 2026 (25 passed, 0 failed), including the E1 rollback test. Ran the E2 offline test on the live site, and corrected the drafted E2 steps and result in `docs/TESTING.md` to match what the page showed. |

**Changes made to AI output after testing:**

* **Stored XSS.** Test S2 failed at first because a product name containing `<script>` was accepted. `<` and `>` are now refused in addresses, cities and product text (`shared/validation.js`), and the re-test passed.
* **Search.** LIKE escaping was changed to a single safe character after testing found an SQL error.
* **Delivery fee.** The express fee was made the same on the server and the page.
* **Dashboard.** Chart options were moved out of the component because the charts were rebuilt on every render.
* **Tests.** The suite grew from 24 to 25 tests when T4 was added for business rules R11 and R12. All 25 pass.

## 4. Third-party list

| Item | Version | Use | Source / licence |
|---|---|---|---|
| React, React DOM | 19.3.1 | User interface | npm · MIT |
| react-router-dom | 7.18.7 | Page routing | npm · MIT |
| Vite | 8.4.3 | Build and development server | npm · MIT |
| @vitejs/plugin-react | 6.3.1 | React support for Vite | npm · MIT |
| Tailwind CSS, @tailwindcss/vite | 4.3.5 | Styling | npm · MIT |
| lucide-react | 1.91.0 | Icons | npm · ISC |
| Chart.js | 4.6.3 | Admin dashboard charts | npm · MIT |
| Wrangler | 4.173.1 | Run and deploy the Worker; database migrations | npm · MIT or Apache-2.0 |
| Cloudflare Workers, D1, KV | – | Hosting, database and image storage | Cloudflare service terms |
| Resend *(optional)* | – | Email delivery when `RESEND_API_KEY` is set | resend.com · service terms |
| Google Fonts: Playfair Display, Poppins, Dancing Script | – | Typography | SIL Open Font License |
| puppeteer-core *(used for testing only, not in the project)* | – | Headless browser test run | npm · Apache-2.0 |
| Photographs (`web/public/photos/`) | – | Product, hero and category pictures | Wikimedia Commons · CC0, CC BY and CC BY-SA. Authors and licences are listed in `web/src/data/photoCredits.js` and on the `/credits` page |

The textile border patterns are drawn in code (`web/src/data/motifs.js`). No UI template or kit and no AI-generated images are used.
