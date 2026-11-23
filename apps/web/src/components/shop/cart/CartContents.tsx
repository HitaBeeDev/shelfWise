"use client";

import Link from "next/link";

import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { useCartView } from "@/lib/queries/cart";
import { routes } from "@/lib/routes";

import { CartChanges } from "./CartChanges";
import { CartLine } from "./CartLine";
import { CartSummary } from "./CartSummary";
import { SavedForLater } from "./SavedForLater";

interface CartContentsProps {
  /** `drawer`: just the lines (the drawer's footer holds the summary). `page`: two columns. */
  layout: "drawer" | "page";
  /** Close the drawer when the user follows a link out of it. */
  onNavigate?: () => void;
}

/** Loading, error, empty and filled states of the cart, shared by the drawer and /cart. */
export function CartContents({ layout, onNavigate }: CartContentsProps) {
  const { cart, isPending, isError, error, refetch } = useCartView();

  if (isPending) {
    return (
      <SkeletonGroup label="Loading your cart…" className="grid gap-4 py-4">
        {[0, 1].map((i) => (
          <div key={i} className="grid grid-cols-[4rem_1fr] gap-4">
            <Skeleton className="aspect-[2/3]" />
            <div className="grid content-start gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
        ))}
      </SkeletonGroup>
    );
  }

  if (isError || !cart) {
    return (
      <ErrorState error={error} title="Couldn't load your cart" onRetry={() => void refetch()} />
    );
  }

  const saved =
    layout === "page" ? (
      <SavedForLater saved={cart.saved} />
    ) : (
      <SavedLink count={cart.saved.length} onNavigate={onNavigate} />
    );

  if (cart.items.length === 0) {
    return (
      <div className="grid gap-8">
        <EmptyState
          title="Your cart is empty"
          description="Describe a book you'd like and we'll find it, or browse the shelves."
          action={
            <Link
              href={routes.books()}
              onClick={onNavigate}
              className={buttonClasses({ variant: "secondary" })}
            >
              Browse books
            </Link>
          }
          className="my-6"
        />
        {saved}
      </div>
    );
  }

  const lines = (
    <div className="grid content-start gap-4">
      <CartChanges cart={cart} />
      <ul className="divide-y divide-line" aria-label="Books in your cart">
        {cart.items.map((item) => (
          <CartLine key={item.id} item={item} compact={layout === "drawer"} />
        ))}
      </ul>
      {saved}
    </div>
  );
  if (layout === "drawer") return lines;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      {lines}
      <aside
        aria-label="Order summary"
        className="h-fit rounded-md border border-line bg-surface p-5 shadow-sm lg:sticky lg:top-24"
      >
        <CartSummary cart={cart} onNavigate={onNavigate} />
      </aside>
    </div>
  );
}

/** The drawer only points to the saved books; the cart page lists them. */
function SavedLink({ count, onNavigate }: { count: number; onNavigate?: () => void }) {
  if (count === 0) return null;
  return (
    <Link
      href={routes.cart()}
      onClick={onNavigate}
      className="justify-self-start text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
    >
      {count} saved for later
    </Link>
  );
}
