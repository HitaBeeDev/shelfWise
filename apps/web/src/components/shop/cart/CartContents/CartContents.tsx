"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";
import { useCartView } from "@/lib/queries/cart/use-cart-view";

import { CartChanges } from "../CartChanges";
import { CartLine } from "../CartLine/CartLine";
import { cartLineId } from "../CartSummary/cart-line-id";
import { CartSummary } from "../CartSummary/CartSummary";
import { SavedForLater } from "../SavedForLater/SavedForLater";
import { CartLoading } from "./CartLoading";
import { EmptyCart } from "./EmptyCart";
import { SavedLink } from "./SavedLink";

export interface CartContentsProps {
  layout: "drawer" | "page";
  onNavigate?: () => void;
}

export function CartContents({ layout, onNavigate }: CartContentsProps) {
  const { cart, isPending, isError, error, refetch } = useCartView();
  const t = useT();

  if (isPending) return <CartLoading />;

  if (isError || !cart) {
    return <ErrorState error={error} title={t("cartPage.error")} onRetry={() => void refetch()} />;
  }

  const saved =
    layout === "page" ? (
      <SavedForLater saved={cart.saved} />
    ) : (
      <SavedLink count={cart.saved.length} onNavigate={onNavigate} />
    );

  if (cart.items.length === 0) {
    return <EmptyCart drawer={layout === "drawer"} saved={saved} onNavigate={onNavigate} />;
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
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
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
