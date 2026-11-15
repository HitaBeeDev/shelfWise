# Stripe webhooks locally

Why the card is only authorised at checkout and charged after the stock is reserved:
[PAYMENTS.md](PAYMENTS.md).

Stripe can't reach `localhost`, so the Stripe CLI receives the webhook events for your
test account and forwards them to the API running on your machine. Payments are
confirmed **only** by these webhooks (never by the browser redirect), so checkout can't
finish locally without this.

The webhook URL is always:

```
http://localhost:4000/api/v1/payments/webhook
```

`/api/v1` is the API's global prefix, and `/payments/webhook` the `payments.webhook`
route in `packages/shared/src/contract.ts`. Every command, doc and Stripe dashboard
entry uses this exact path (a test fails if this file drifts from the contract).

## One-time setup

1. Install the CLI: `brew install stripe/stripe-cli/stripe` (other systems:
   <https://docs.stripe.com/stripe-cli>).
2. Log in to your Stripe account (test mode is the default): `stripe login`
3. Put your **test** secret key in `apps/api/.env`:
   `STRIPE_SECRET_KEY=sk_test_…` (Dashboard → Developers → API keys). Never a live key.
4. Put the **test** publishable key of the same account in `apps/web/.env.local`:
   `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_…` (same page). The checkout's Payment
   Element needs it; without it, checkout says card payments aren't set up. A `pk_live_`
   key is ignored. On Vercel it's a build-time variable: redeploy after setting it.

## Every time you work on payments

1. Start the stack: `pnpm dev`
2. In a second terminal, forward the webhooks:

   ```
   pnpm stripe:listen
   ```

   which runs:

   ```
   stripe listen --forward-to localhost:4000/api/v1/payments/webhook \
     --events payment_intent.amount_capturable_updated,payment_intent.succeeded,payment_intent.payment_failed,payment_intent.canceled,charge.refunded
   ```

   Only the events the API handles are forwarded (CHECKLIST 14.2):

   | Event                                         | What the API does                                       |
   | --------------------------------------------- | ------------------------------------------------------- |
   | `payment_intent.amount_capturable_updated`    | Card authorised: reserve stock, order → `AUTHORIZED`    |
   | `payment_intent.succeeded`                    | Payment captured: order → `PAID`, confirmation email    |
   | `payment_intent.payment_failed` / `.canceled` | Order stays `PENDING` or is `CANCELLED`, stock released |
   | `charge.refunded`                             | Order → `REFUNDED`, stock restored                      |

3. The first line it prints is the signing secret:
   `Ready! Your webhook signing secret is whsec_…`. Copy it into `apps/api/.env` as
   `STRIPE_WEBHOOK_SECRET=whsec_…` and restart the API. It stays the same for your
   machine and account, so this is usually a one-time step.

## Trying it

Checkout's payment step is Stripe's **Payment Element**
(`apps/web/src/components/shop/checkout/StripePayment.tsx`) for the order's
PaymentIntent (`capture_method: manual`). It doesn't ask again for the name, email and
address from the details step: they go to `confirmPayment()` as billing details. Test
cards (any future date, any CVC; the shop also lists them under the Pay button):

| Card                  | What happens                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `4242 4242 4242 4242` | Authorised → confirmation page: "Payment approved, setting your books aside" until the webhook reserves the stock and the capture job charges it |
| `4000 0025 0000 3155` | Stripe's 3-D Secure test page first ("Complete" or "Fail"), then as above                                                                        |
| `4000 0000 0000 9995` | Declined on the payment step ("Your card has insufficient funds."); the order stays `PENDING`, nothing charged                                   |

After "Pay", Stripe sends the browser to `/checkout/confirmation?order=…` with
`payment_intent` and `redirect_status`; that page shows what the API says, never what the
redirect claims (the webhook can arrive after it).

- Or fire a single event without the shop: `stripe trigger payment_intent.succeeded`.
  It creates its own PaymentIntent with no matching order, so the API must answer 200
  and change nothing (otherwise Stripe would keep retrying it).
- Every forwarded event shows in the `stripe listen` terminal with the API's response
  code. Resend one with `stripe events resend evt_…` to check idempotency: the second
  delivery must also return 200 and change nothing.

## When it doesn't work

| Symptom in `stripe listen` | Cause                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `connection refused`       | The API isn't running on port 4000 (`pnpm dev`)                                           |
| `[404]`                    | Wrong path: it must include `/api/v1`                                                     |
| `[400]` signature error    | `STRIPE_WEBHOOK_SECRET` isn't the `whsec_…` this CLI printed, or the API wasn't restarted |
| Nothing arrives            | `stripe login` used a different Stripe account than `STRIPE_SECRET_KEY`                   |

Deployed environments don't use the CLI: their webhook endpoint is registered in the
Stripe dashboard with its own signing secret (CHECKLIST: deploy).
