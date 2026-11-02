"use client";

import type { Address } from "@shelfwise/shared";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { API_MOCKING, API_ORIGIN } from "@/lib/env";
import { cn } from "@/lib/utils";

/**
 * ★ Exactly what the Stripe Payment Element step will need (Phase 18 swaps the inside of
 * this component, not its props):
 * - `clientSecret` mounts `<Elements options={{ clientSecret }}>` for the order's
 *   PaymentIntent (`capture_method: manual`, created by POST /checkout)
 * - `returnUrl` is passed to `stripe.confirmPayment()`; Stripe redirects there after the
 *   payment (including 3-D Secure) and adds `payment_intent` and `redirect_status`
 * - `billingDetails` fill `confirmParams.payment_method_data.billing_details`
 * - `amountCents` labels the button; the amount itself is fixed by the server
 */
export interface PaymentStepProps {
  clientSecret: string;
  amountCents: number;
  currency: "EUR";
  returnUrl: string;
  billingDetails: { email: string; name: string; address: Address };
}

const TEST_CARDS = [
  { number: "4242 4242 4242 4242", outcome: "succeeded", label: "Payment succeeds" },
  { number: "4000 0000 0000 9995", outcome: "declined", label: "Card is declined" },
] as const;

/** "pi_mock_<orderId>_secret_mock" → orderId (only the mock's secrets look like this). */
function mockOrderId(clientSecret: string): string | null {
  return /^pi_mock_(.+)_secret_mock$/.exec(clientSecret)?.[1] ?? null;
}

/**
 * Stand-in for the Stripe Payment Element until Phase 18. Against the mock API it
 * behaves like Stripe in test mode: pick a test card, "Pay" confirms the payment (or
 * fails with Stripe's decline message), then the browser goes to `returnUrl`.
 */
export function PaymentPlaceholder({
  clientSecret,
  amountCents,
  returnUrl,
  billingDetails,
}: PaymentStepProps) {
  const router = useRouter();
  const name = useId();
  const [card, setCard] = useState<(typeof TEST_CARDS)[number]["outcome"]>("succeeded");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const orderId = mockOrderId(clientSecret);

  const pay = async () => {
    if (!orderId) return;
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`${API_ORIGIN}/__mock/stripe/confirm`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, outcome: card }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        setError(body.message ?? "The payment didn't go through. Please try again.");
        return;
      }
      // Stripe appends these to the return URL after confirming.
      const separator = returnUrl.includes("?") ? "&" : "?";
      router.push(
        `${returnUrl}${separator}payment_intent=pi_mock_${orderId}&redirect_status=succeeded`,
      );
    } catch {
      setError("Couldn't reach the payment service. Check your connection and try again.");
    } finally {
      setPaying(false);
    }
  };

  if (!API_MOCKING || !orderId) {
    return (
      <p
        role="status"
        className="rounded-sm border border-dashed border-line-strong p-4 text-sm text-ink-muted"
      >
        Card payment (Stripe) is connected in Phase 18. Your order is reserved until then.
      </p>
    );
  }

  return (
    <div className="grid gap-4">
      <p className="rounded-sm bg-warning-soft px-3 py-2 text-sm text-ink">
        <strong>Test mode.</strong> No real money moves. Pick a Stripe test card.
      </p>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium text-ink">Card</legend>
        {TEST_CARDS.map((c) => (
          <label
            key={c.number}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-sm border border-line-strong bg-surface px-4 py-3",
              "has-checked:border-ink has-checked:ring-1 has-checked:ring-ink",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
            )}
          >
            <input
              type="radio"
              name={name}
              checked={card === c.outcome}
              onChange={() => setCard(c.outcome)}
              className="size-4 accent-accent"
            />
            <span className="grid">
              <span className="font-mono text-sm text-ink">{c.number}</span>
              <span className="text-xs text-ink-muted">{c.label} · any future date · any CVC</span>
            </span>
          </label>
        ))}
      </fieldset>

      <p className="text-xs text-ink-muted">
        Paying as {billingDetails.name} ({billingDetails.email})
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <Button
        size="lg"
        loading={paying}
        onClick={() => void pay()}
        className="w-full sm:w-auto sm:justify-self-start"
      >
        Pay {formatCents(amountCents)}
      </Button>
    </div>
  );
}
