# Privacy: processors, DPAs and retention

The Datenschutzerklärung (`apps/web/src/app/(shop)/datenschutz`, content in
`apps/web/src/content/privacy.ts`) makes promises to visitors. This file records why each one
holds and what would break it. `privacy.test.ts` checks that this register and the page list
the same processors.

**Last verified: 6 November 2026**, against each provider's own pages (linked below). Check
again **when signing each DPA** and whenever a plan changes: retention depends on the plan.

## Retention promises

| Promise on the page                                                     | Why it holds                                                                                                                                                                                                                                                                                                                                                                           | What would break it                                                                                                                                                   |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server logs: at most 30 days                                            | The API logs to stdout only (pino, `apps/api/src/common/logging.ts`), with no IP, headers, query string or body. Render keeps logs 7 days (Hobby), 14 (Pro), 30 (Scale / Enterprise). Vercel keeps runtime logs 1 hour (Hobby) or 1 day (Pro).                                                                                                                                         | A Render **log stream** or a Vercel **log drain** to a service that keeps logs longer; Vercel Observability Plus (30 days is the limit, so fine, but nothing longer). |
| Error reports (Sentry): at most 90 days                                 | Sentry keeps errors 30 days (Developer) or 90 days (Team, Business). Retention is fixed when an event arrives.                                                                                                                                                                                                                                                                         | An Enterprise plan with longer retention, unless it is set back to ≤ 90 days.                                                                                         |
| Email sending logs: at most 30 days                                     | Resend keeps data 30 days on Free, Pro and Scale.                                                                                                                                                                                                                                                                                                                                      | A Resend plan with longer retention.                                                                                                                                  |
| Searches: 90 days, not linked to a user                                 | Yes: no user/email/IP field on `SearchLog` (pinned by a test); `SearchLogRetentionService.purge()` runs daily at 03:15 via the `maintenance` queue in the worker; 90 days = `SEARCH_LOG_RETENTION_DAYS` (shared with the page).                                                                                                                                                        | Deploying without a running worker (the purge then never runs): check `Scheduled: purge-search-logs` in the production logs.                                          |
| Guest carts: 30 days without use                                        | Daily maintenance job `purge-guest-carts` (03:30 Berlin, `apps/api/src/modules/cart/guest-cart-retention.service.ts`) deletes guest carts whose `updated_at` is older than `GUEST_CART_RETENTION_DAYS` (30, `packages/shared`); reading or changing the cart bumps it. The `sw_cart` cookie expires after the same 30 days. Users' carts are not affected.                             | Shipping without the worker process running, or a change that stops cart reads from counting as use.                                                                  |
| Back-in-stock requests: until sent, cancelled or the account is deleted | Signed-in customers only (`back_in_stock_subscriptions`, user + book). The row is deleted when the one notice is queued (`BackInStockService.notify`), on `DELETE /books/:slug/notify-me`, and with the account or the book (cascade). ⚠ The Datenschutzerklärung doesn't mention it yet: add it with the "Notify me" button (CHECKLIST, UI item).                                     | A notice sent without deleting the row (repeat emails), or guest subscriptions without double opt-in.                                                                 |
| Sign-in sessions: 7 days after the last use                             | Redis only (`SessionStore`, `apps/api/src/modules/auth/session-store.ts`): user id, SHA-256 hashes of the current and previous refresh token, created / last-rotated times; no IP or device. The key expires 7 days (`REFRESH_TOKEN_TTL_DAYS`) after the last refresh; logout, "log out everywhere" and a reused token delete it at once. The `sw_refresh` cookie has the same 7 days. | A longer TTL, or storing IP / user agent per session (for a device list) without adding it to the page.                                                               |

## Processor register

One row per processor (Art. 28 GDPR). "DPA" is the data processing agreement to accept in the
provider's dashboard **before real visitors arrive**. Tick it here once signed.

| Processor (as on the page)             | Contracting entity                                                            | DPA                                                                         | Transfer basis                                                                                                      | Signed |
| -------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------ |
| Vercel Inc.                            | Vercel Inc.                                                                   | [vercel.com/legal/dpa](https://vercel.com/legal/dpa)                        | DPF (EU–US, UK, Swiss) [^vercel]                                                                                    | [ ]    |
| Render Services, Inc.                  | Render Services, Inc.                                                         | [render.com/dpa](https://render.com/dpa)                                    | DPF since 6 Jan 2025 [^render]; the DPA also includes the EU SCCs                                                   | [ ]    |
| Databricks, Inc. (Neon)                | Databricks, Inc., parent of Neon, LLC (Neon's terms, 14 Oct 2026) [^neon]     | [neon.com/dpa](https://neon.com/dpa)                                        | **To confirm when signing**: the Neon page refers to a DPA without naming the mechanism. Data stays in an EU region | [ ]    |
| Upstash, Inc.                          | Upstash, Inc. (Delaware) [^upstash]                                           | [upstash.com/trust/dpa.pdf](https://upstash.com/trust/dpa.pdf) (April 2025) | SCCs (Decision 2021/914) or the DPF; **confirm Upstash's own DPF listing**                                          | [ ]    |
| Stripe Payments Europe, Ltd. (Ireland) | Stripe Payments Europe, Ltd.; transfers to Stripe, Inc.                       | Part of the Stripe Services Agreement                                       | DPF                                                                                                                 | [ ]    |
| Google Ireland Limited                 | Google Ireland Limited; transfers to Google LLC                               | Google Cloud / Identity data processing terms                               | DPF                                                                                                                 | [ ]    |
| Cloudinary Ltd.                        | Cloudinary Ltd. (Israel) or the subsidiary sold through [^cloudinary]         | Cloudinary customer DPA                                                     | Israel has an EU adequacy decision (2011, confirmed 2024); no visitor data                                          | [ ]    |
| Resend (Plus Five Five, Inc.)          | Plus Five Five, Inc.                                                          | Resend DPA (dashboard)                                                      | DPF (EU–US, UK) since March 2025 [^resend]                                                                          | [ ]    |
| Functional Software, Inc. (Sentry)     | Functional Software, Inc.; EU representative Sentry Software Netherlands B.V. | Accepted in Sentry: Settings → Legal & Compliance (Owner or Billing role)   | DPF (EU–US, UK, Swiss), written into the DPA since 29 May 2024 [^sentry]                                            | [ ]    |

**Every DPF claim:** look the company up on the official list,
[dataprivacyframework.gov](https://www.dataprivacyframework.gov/list), and check the status says
"Active". A company's own page says it is certified; the list says whether it still is.

## Sources

[^vercel]: [Is Vercel certified under DPF?](https://vercel.com/kb/guide/is-vercel-certified-under-dpf); runtime log retention: [vercel.com/docs/plans/hobby](https://vercel.com/docs/plans/hobby).

[^render]: [Render achieves certification under the EU-US DPF](https://render.com/changelog/render-achieves-certification-under-the-eu-us-data-privacy-framework); log retention: [render.com/docs/logging](https://render.com/docs/logging).

[^neon]: [neon.com/dpa](https://neon.com/dpa), "Last Updated: October 14, 2026".

[^upstash]: [Upstash DPA](https://upstash.com/trust/dpa.pdf), section 3 (Data Transfers).

[^cloudinary]: [Cloudinary DPA](https://cloudinary-res.cloudinary.com/image/upload/Cloudinary_Customer_Data_Processing_Addendum_V.2_May_2018.pdf).

[^resend]: [Resend: Data Privacy Framework certification](https://resend.com/changelog/data-privacy-framework-certification); retention: [resend.com/pricing](https://resend.com/pricing).

[^sentry]: [Sentry and your data](https://sentry.io/trust/privacy/), [legal changelog](https://sentry.io/legal/changelog); retention: [Data retention periods](https://docs.sentry.io/security-legal-pii/security/data-retention-periods/).
