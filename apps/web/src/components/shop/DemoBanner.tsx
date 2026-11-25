"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { STORAGE_KEYS } from "@/lib/storage-keys";
import { cn } from "@/lib/utils";

const KEY = STORAGE_KEYS.demoBannerHidden;
const listeners = new Set<() => void>();

function readHidden(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function hide() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // Storage blocked: hidden for this page view only.
  }
  for (const listener of listeners) listener();
}

function show() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was stored, so the banner is already showing.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * "This is a demo shop" on every page (DECISIONS D6). Readers can hide it for the rest
 * of their visit, but never during checkout, where the test card number matters.
 * Server and first client render always show it, so hydration matches.
 */
export function DemoBanner() {
  const pathname = usePathname();
  const hidden = useSyncExternalStore(subscribe, readHidden, () => false);
  const onCheckout = pathname.startsWith("/checkout");

  if (hidden && !onCheckout) return null;

  return <DemoBannerBody onHide={onCheckout ? undefined : hide} />;
}

/**
 * The small, always-visible "Demo" mark in the header, so the notice never fully goes
 * away even after the banner is hidden. Clicking it brings the banner back.
 */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={show}
      aria-label="Demo shop, test payments only: show the demo notice"
      title="Demo shop: payments are test-only, no real orders are shipped. Click for details."
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5",
        "text-[0.6875rem] font-semibold tracking-wider text-accent uppercase",
        "hover:bg-accent/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-accent" />
      Demo<span className="hidden lg:inline"> · test payments</span>
    </button>
  );
}

/**
 * The banner itself, without hooks: also the Suspense fallback in the shop layout, so it's
 * in the first HTML of every page (usePathname needs Suspense on dynamic routes).
 */
export function DemoBannerBody({ onHide }: { onHide?: () => void }) {
  return (
    <aside aria-label="Demo notice" className="bg-ink text-paper print:hidden">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-2 text-xs sm:px-6 sm:text-sm">
        <p className="flex-1 text-pretty">
          <strong className="font-semibold">Demo shop.</strong> Payments are test-only (simulated or
          Stripe test mode), no real orders are shipped. Use card{" "}
          <span className="font-mono whitespace-nowrap select-all">4242 4242 4242 4242</span>.
        </p>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            aria-label="Hide demo notice"
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-xs text-paper/70 hover:bg-paper/10 hover:text-paper",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-paper",
            )}
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
        )}
      </div>
    </aside>
  );
}
