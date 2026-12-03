"use client";

import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { Link, useT } from "@/i18n/client";
import { useCartView } from "@/lib/queries/cart";
import { routes } from "@/lib/routes";

import { CartChanges } from "./CartChanges";
import { CartLine } from "./CartLine";
import { cartLineId, CartSummary } from "./CartSummary";
import { EmptyShelf } from "./EmptyShelf";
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
  const t = useT();

  if (isPending) {
    return (
      <SkeletonGroup label={t("cartPage.loading")} className="grid gap-4 py-4">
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
    return <ErrorState error={error} title={t("cartPage.error")} onRetry={() => void refetch()} />;
  }

  const saved =
    layout === "page" ? (
      <SavedForLater saved={cart.saved} />
    ) : (
      <SavedLink count={cart.saved.length} onNavigate={onNavigate} />
    );

  if (cart.items.length === 0 && layout === "drawer") {
    return (
      <div className="grid gap-6">
        <EmptyShelf onClose={onNavigate} />
        {saved}
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="grid gap-8">
        <EmptyState
          title={t("cartPage.empty")}
          description={t("cartPage.emptyHint")}
          action={
            <Link
              href={routes.books()}
              onClick={onNavigate}
              className={buttonClasses({ variant: "secondary" })}
            >
              {t("cartPage.browse")}
            </Link>
          }
          className="my-6"
        />
        {saved}
      </div>
    );
  }

  const lines = (
    <div
      className={layout === "drawer" ? "grid content-start gap-2 pb-4" : "grid content-start gap-4"}
    >
      <CartChanges cart={cart} />
      <ul
        className={layout === "drawer" ? "grid" : "divide-y divide-line"}
        aria-label={t("cartPage.lines")}
      >
        {cart.items.map((item) => (
          <CartLine
            key={item.id}
            id={cartLineId(layout, item.id)}
            item={item}
            compact={layout === "drawer"}
          />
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
        aria-label={t("cartPage.summary")}
        className="h-fit rounded-md border border-line bg-surface p-5 shadow-sm lg:sticky lg:top-24"
      >
        <CartSummary cart={cart} layout="page" onNavigate={onNavigate} />
      </aside>
    </div>
  );
}

/** The drawer only points to the saved books; the cart page lists them. */
function SavedLink({ count, onNavigate }: { count: number; onNavigate?: () => void }) {
  const t = useT();
  if (count === 0) return null;
  return (
    <Link
      href={routes.cart()}
      onClick={onNavigate}
      className="justify-self-start text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
    >
      {t("cartPage.savedCount", { count })}
    </Link>
  );
}
