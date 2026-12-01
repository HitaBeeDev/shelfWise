import type { GiftOptions, ShippingMethod } from "@shelfwise/shared";
import { useMemo, useSyncExternalStore } from "react";

import { STORAGE_KEYS } from "./storage-keys";

/**
 * Hands a guest's email and name from checkout to the confirmation page, so the
 * "create an account" offer is prefilled. sessionStorage: this tab only, gone when it
 * closes, and removed as soon as the account is created.
 */
const key = STORAGE_KEYS.guestCheckout;

export interface GuestDetails {
  email: string;
  name: string;
}

export function rememberGuestDetails(orderNumber: string, details: GuestDetails) {
  try {
    sessionStorage.setItem(key(orderNumber), JSON.stringify(details));
  } catch {
    // Storage blocked (private mode): the offer just starts empty.
  }
}

export function readGuestDetails(orderNumber: string): GuestDetails | null {
  try {
    const raw = sessionStorage.getItem(key(orderNumber));
    const parsed = raw ? (JSON.parse(raw) as Partial<GuestDetails>) : null;
    return parsed && typeof parsed.email === "string" && typeof parsed.name === "string"
      ? { email: parsed.email, name: parsed.name }
      : null;
  } catch {
    return null;
  }
}

export function forgetGuestDetails(orderNumber: string) {
  try {
    sessionStorage.removeItem(key(orderNumber));
  } catch {
    // ignore
  }
}

/* ── Order snapshot for the confirmation page ─────────────────────────────
 * GET /orders/:number/status returns no personal data, and guests can't read the full
 * order. So checkout keeps what it just showed (items, totals, email) for this tab. */

export interface OrderSnapshot {
  email: string;
  items: {
    title: string;
    format: "PAPERBACK" | "HARDCOVER";
    quantity: number;
    lineTotalCents: number;
    /** Optional: snapshots stored before gift options existed have none. */
    gift?: GiftOptions | null;
  }[];
  totals: { subtotalCents: number; shippingCents: number; vatCents: number; totalCents: number };
  /** Optional: snapshots stored before the "what happens next" timeline have none. */
  shippingMethod?: ShippingMethod;
}

const snapshotKey = STORAGE_KEYS.orderSnapshot;

export function rememberOrderSnapshot(orderNumber: string, snapshot: OrderSnapshot) {
  try {
    sessionStorage.setItem(snapshotKey(orderNumber), JSON.stringify(snapshot));
  } catch {
    // Storage blocked: the confirmation page shows the number and status only.
  }
}

function parseOrderSnapshot(raw: string | null): OrderSnapshot | null {
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<OrderSnapshot>) : null;
    return parsed &&
      typeof parsed.email === "string" &&
      Array.isArray(parsed.items) &&
      parsed.totals
      ? (parsed as OrderSnapshot)
      : null;
  } catch {
    return null;
  }
}

const noopSubscribe = () => () => undefined;

/**
 * The snapshot as a hook: null on the server and in the first client render (so they
 * match), then the stored value. The raw string is the snapshot, so it stays stable.
 */
export function useOrderSnapshot(orderNumber: string): OrderSnapshot | null {
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return sessionStorage.getItem(snapshotKey(orderNumber));
      } catch {
        return null;
      }
    },
    () => null,
  );
  return useMemo(() => parseOrderSnapshot(raw), [raw]);
}
