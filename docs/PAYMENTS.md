# Payments: why the card is authorised first and charged later

Shelfwise never takes money for a book it can't send. At checkout the customer's card is
only **authorised** (the bank reserves the amount); the money is **captured** only after
the shop has reserved the stock. If the last copy went to someone else in between, the
authorisation is released, and the customer is **never charged and refunded**: the
reserved amount simply disappears from their banking app.

This page explains the choice. [STRIPE.md](STRIPE.md) is the hands-on guide for running
the webhooks locally.

## The problem

A bookshop sells copies it physically has. Two customers can have the last copy of a book
in their carts at the same time, and both can reach the payment page: stock can't be
reserved when a book enters a cart (abandoned carts would lock it up for days), and the
cart's stock check is only a snapshot.

So one of them will lose the race. The only question is what that costs them:

| Approach                                      | What the losing customer experiences                                                                                                                                | What the shop pays                                                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Charge at once, refund on oversell            | A charge, an apology email, and a refund that takes several working days to reach their account. Looks like the shop took their money for nothing.                  | Stripe generally keeps its processing fee on a refund; support emails; the refund is a second money movement to reconcile. |
| Reserve stock when the payment page opens     | Nothing, if they pay. But every abandoned payment page holds copies hostage until a timeout, and a refresh or a second tab reserves again.                          | Books shown as sold out that are on the shelf; a bot can empty the shop.                                                   |
| **Authorise, reserve, then capture** (chosen) | Their card shows a pending amount for a moment; if the book sold out, it vanishes and they get an email saying so. Nothing was charged, so nothing needs refunding. | Nothing is charged, so there's no refund and no fee to lose. One extra call to Stripe (capture) per successful order.      |

## The flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer
    participant W as Web app
    participant A as API
    participant DB as Postgres
    participant S as Stripe

    C->>W: Pay
    W->>A: POST /checkout (address, shipping method; no prices)
    A->>DB: Order PENDING, lines priced from Product.priceCents now
    A->>S: PaymentIntent, capture_method manual, metadata.orderId
    S-->>A: clientSecret
    A-->>W: clientSecret
    W->>S: Card details (Payment Element), 3-D Secure if needed
    S-->>A: webhook payment_intent.amount_capturable_updated (card authorised)
    A->>DB: one transaction: reserve stock (stock >= qty, all or nothing), order AUTHORIZED, bought books leave the cart
    alt every copy reserved
        A->>S: capture (job, idempotency key capture:{orderId})
        S-->>A: webhook payment_intent.succeeded
        A->>DB: order PAID, confirmation email
    else a book sold out in the meantime
        A->>DB: order CANCELLED (OUT_OF_STOCK), nothing reserved
        A->>S: cancel the PaymentIntent (authorisation released)
        A-->>C: email: sorry, sold out, you were not charged
    end
```

Three rules make it safe:

- **Only the webhook decides.** The browser's "payment succeeded" redirect is never proof
  of payment; it can be forged or never arrive. Stock is reserved, and the order
  advances, only on Stripe's signed webhook.
- **Stock is reserved with a conditional update**,
  `UPDATE products SET stock = stock - $q WHERE id = $id AND stock >= $q`, for every line
  in one transaction. If any line updates 0 rows, the whole reservation rolls back. Two
  customers can't both get the last copy, however close together they pay.
- **Every step can run twice.** Stripe retries webhooks, and the capture job retries on
  failure. The webhook records Stripe's event id in the same transaction as its work, and
  the capture uses an idempotency key, so a repeat does nothing the second time.

## What can go wrong, and what the customer sees

| Situation                                        | Outcome                                                                                                                                                                                        |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Card declined or 3-D Secure abandoned            | Order stays `PENDING`, nothing reserved, nothing charged. The customer can try another card on the same page.                                                                                  |
| Book sold out between checkout and authorisation | Order `CANCELLED` (`OUT_OF_STOCK`), authorisation released, email to the customer, alert to the admin. No charge, no refund.                                                                   |
| Customer never finishes paying                   | After 24 hours the order is `EXPIRED` and its PaymentIntent cancelled, so a late payment can't arrive for a dead order.                                                                        |
| Capture fails (Stripe down, network)             | The capture job retries with backoff; the stock stays reserved. Card authorisations last about 7 days, so an order still uncaptured near that limit is flagged to the admin.                   |
| Redis is down when the card is authorised        | The stock is reserved but the capture job can't be queued. A sweep every 5 minutes (`capture-requeue.service.ts`) queues captures that are missing, so the card is charged once Redis is back. |
| A webhook is delivered twice                     | The second delivery finds its event id already recorded and does nothing.                                                                                                                      |

## The cost of the choice

- **Capture is a second step that can fail**, so it runs as a retried background job and
  is monitored (above).
- **Not every payment method supports manual capture.** Stripe only offers, in the
  Payment Element, the methods enabled in the Dashboard that do; cards, Apple Pay and
  Google Pay do. A method that can only charge at once would bring back the refund case.
- **An authorisation expires** (about 7 days for card payments online). Shelfwise
  captures within seconds of reserving the stock, so this only matters when capture keeps
  failing.

## Where it is in the code

| Step                                                                                                 | Where                                                                                                                         | Status                                                                                                                    |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Checkout: order, server prices, manual-capture payment                                               | `apps/api/src/modules/orders/checkout.service.ts`, `apps/api/src/modules/payments/stripe.gateway.ts`                          | Built (CHECKLIST 14.1)                                                                                                    |
| Bought books leave the cart, exactly once                                                            | `CartService.removePurchased()`                                                                                               | Built (CHECKLIST 13), called by the webhook                                                                               |
| Webhook: signature, once per event, authorised → reserve stock, sold out → cancel                    | `apps/api/src/modules/payments/` (`stripe-webhook.verifier.ts`, `payment-events.service.ts`, `authorized-payment.handler.ts`) | Built (CHECKLIST 14.2)                                                                                                    |
| Customer email and admin alert when sold out                                                         | `email` queue jobs (`apps/api/src/queues/email.queue.ts`)                                                                     | Built; sent by the worker                                                                                                 |
| Capture job: only AUTHORIZED orders, key `capture:{orderId}`, 8 tries with backoff                   | `apps/api/src/modules/payments/payment.jobs.ts` (worker process)                                                              | Built (CHECKLIST 14.2)                                                                                                    |
| Captured → PAID, confirmation email queued, `order.paid` published                                   | `apps/api/src/modules/payments/captured-payment.handler.ts`, `apps/api/src/modules/events/admin-events.ts`                    | Built (CHECKLIST 14.2); the email is sent by the worker (CHECKLIST 15, `src/mail`), the live feed by `src/modules/events` |
| Failed / cancelled payments (reserved stock given back once), refunds (restock only before dispatch) | `apps/api/src/modules/payments/ended-payment.handler.ts`, `refunded-payment.handler.ts`                                       | Built (CHECKLIST 14.2)                                                                                                    |
| Expiry of abandoned orders, stale-capture alert                                                      | `apps/api/src/modules/payments/`                                                                                              | Built (`order-expiry.service.ts`, `capture-watch.service.ts`, `capture-requeue.service.ts`)                               |

## The demo payment provider (CHECKLIST 25.8)

Shelfwise is a portfolio project, so it doesn't need a real PSP. Without `STRIPE_SECRET_KEY`
(or with `PAYMENT_PROVIDER=demo`) the API uses `DemoGateway` instead of `StripeGateway`. It
keeps Stripe's contract, so nothing downstream changes:

| Stripe                                      | Demo provider                                                                                                     |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| PaymentIntent + client secret               | `pi_demo_…` per order; the client secret is HMAC-signed, so only the API can issue one (`demo/demo.gateway.ts`)   |
| Payment Element + `stripe.confirmPayment()` | `DemoPayment.tsx` + `POST /payments/demo/confirm`: card (3-D Secure), PayPal, Apple Pay, Google Pay, SEPA, Klarna |
| The bank's answer                           | `simulateDemoPayment()` (shared, pure): test cards, a failing test IBAN, a cancelled approval                     |
| Webhook events                              | `DemoWebhook` sends Stripe-shaped events into the same `PaymentEventsService`: same idempotency, checks, handlers |
| Capture / refund                            | `capture()` and `refund()` answer at once; `payment_intent.succeeded` / `charge.refunded` follow a moment later   |

Events are delivered _after_ the call that caused them (a timer, with retries), like real
webhooks: the admin's refund holds the order's row lock while it calls the gateway, and a
handler run inside that call would wait for the same lock forever.

Also in 25.8:

- **Retry / change the payment** of a PENDING order: `POST /orders/:number/payment` returns the
  order's own PaymentIntent again (never a second one), for the owner only; 409 once paid.
- **Promo codes** reach the shipping only (Buchpreisbindung): `evaluatePromoCode()` caps the
  discount at the shipping price, and a CHECK constraint does too. One code per order.
- **Gift cards** are a payment, not a discount: the total and its VAT stay the same, and the
  PaymentIntent is for `total − giftCardCents`. Codes are stored as SHA-256 only; balances move
  only with a ledger row, under row locks; an order that expires, is cancelled or refunded
  gives the money back inside `transitionOrder()`.
- **Saved payment methods**: brand, last 4, expiry and a keyed fingerprint, never the number.
- **Invoice PDF** (`orders/invoice/`): a dependency-free PDF writer, § 14 UStG fields, for the
  owner or through the signed link in the confirmation email.
