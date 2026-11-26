"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { routes } from "@/lib/routes";

/**
 * "This is a demo shop" on every page (DECISIONS D6): a thin strip while browsing, the
 * full notice with the test card during checkout, where the card number matters. Always
 * shown, never dismissible, so nobody can mistake it for a real shop.
 */
export function DemoBanner() {
  const pathname = usePathname();
  return pathname.startsWith("/checkout") ? <DemoBannerBody /> : <DemoBannerSlim />;
}

/**
 * The everyday strip, one quiet line with a link to what is simulated. Also the Suspense
 * fallback in the shop layout, so it's in the first HTML of every page.
 */
export function DemoBannerSlim() {
  return (
    <aside aria-label="Demo notice" className="bg-ink text-paper print:hidden">
      <p className="mx-auto w-full max-w-7xl px-4 py-1.5 text-center text-xs sm:px-6">
        Portfolio demo<span aria-hidden> · </span>
        <span className="sr-only">. </span>Test payments only<span aria-hidden> · </span>
        <span className="sr-only">. </span>No real orders.{" "}
        <Link
          href={routes.demo()}
          className="underline decoration-paper/40 underline-offset-2 hover:decoration-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          What&apos;s simulated
        </Link>
      </p>
    </aside>
  );
}

/** The full notice with the test card, shown during checkout. */
export function DemoBannerBody() {
  return (
    <aside aria-label="Demo notice" className="bg-ink text-paper print:hidden">
      <div className="mx-auto w-full max-w-7xl px-4 py-2 text-xs sm:px-6 sm:text-sm">
        <p className="text-pretty">
          <strong className="font-semibold">Portfolio demo.</strong> Payments are test-only
          (simulated or Stripe test mode) and no order is ever shipped. Use card{" "}
          <span className="font-mono whitespace-nowrap select-all">4242 4242 4242 4242</span>.
        </p>
      </div>
    </aside>
  );
}
