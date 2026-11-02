"use client";

import Link from "next/link";

import { useCart } from "@/lib/queries/cart";
import { routes } from "@/lib/routes";

/** Header cart link with the live item count. The cart drawer replaces the link in 4.4. */
export function CartButton() {
  const { data: cart } = useCart();
  const count = cart?.itemCount ?? 0;

  return (
    <Link
      href={routes.cart()}
      aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty"}
      className="relative grid size-10 place-items-center rounded-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5">
        <path
          d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z M9 7V6a3 3 0 0 1 6 0v1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.6875rem] leading-none font-semibold text-accent-ink tabular-nums"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
