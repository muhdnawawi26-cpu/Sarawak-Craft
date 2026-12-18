# Trace sheets (viva B2, 7 marks)

One page per member for their main feature: **browser action → request → server file and function → SQL → response and DOM update.** Each member should practise saying their sheet aloud without notes, then change it if they find anything that differs from the code.

| Member | File | Main feature traced |
|---|---|---|
| Awi | [awi.md](awi.md) | A page view and an API call on the deployed site; deploying a release |
| Izzati | [izzati.md](izzati.md) | Registration (validation, hashing, session) |
| Nessa | [nessa.md](nessa.md) | Admin changes a price → audit log → Audit page (plus table and query map) |
| Azi | [azi.md](azi.md) | Card checkout in one transaction, and the overselling / rollback path |
| Trisha | [trisha.md](trisha.md) | A member calls an admin endpoint directly (session, CSRF, role), plus SQL injection and XSS |
| Harith | [harith.md](harith.md) | Shop price filter with `fetch()`, and add to cart |
| Cass | [cass.md](cass.md) | Dashboard filter change → charts |
| Xav | [xav.md](xav.md) | A failing `fetch()` and a failing checkout; how the tests drive the API |

Notes for everyone

* These were written from the code on 18 Dec 2026. Line numbers will drift after edits, so search for the function name.
* Check the "Likely questions" at the bottom of your sheet, then pair up (Izzati–Trisha, Nessa–Cass, Azi–Xav, Harith–Awi) and quiz each other on the *other* person's sheet.
* A sheet is only useful if you have read the code behind it. Open each file listed while you rehearse.
