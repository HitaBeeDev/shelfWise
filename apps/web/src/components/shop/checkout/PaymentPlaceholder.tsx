"use client";

import type { Address } from "@shelfwise/shared";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { API_MOCKING, API_ORIGIN } from "@/lib/env";
import { cn } from "@/lib/utils";

/**
 * The payment step's props, shared by the Stripe Payment Element (StripePayment) and this
 * mock-API placeholder (PaymentStep picks one):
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
 * The payment step against the mock API (`pnpm dev:mock`, whose client secrets aren't
 * Stripe's): behaves like Stripe in test mode. Pick a test card, "Pay" confirms the
 * payment (or fails with Stripe's decline message), then the browser goes to `returnUrl`.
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

  if (!API_MOCKING || !orderId) return null; // PaymentStep only renders this for mock secrets

  return (
    <div className="grid gap-4">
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
