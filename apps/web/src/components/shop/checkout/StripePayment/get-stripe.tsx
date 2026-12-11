"use client";

import { loadStripe, type Stripe } from "@stripe/stripe-js";

import { STRIPE_PUBLISHABLE_KEY } from "@/lib/env";

/** Loaded once, on the payment step only. */
export let stripePromise: Promise<Stripe | null> | null = null;

export const getStripe = () => (stripePromise ??= loadStripe(STRIPE_PUBLISHABLE_KEY!));
