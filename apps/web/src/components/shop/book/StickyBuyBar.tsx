"use client";

import { MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart/use-cart-store";

/**
 * Phones only, once the buy box has scrolled out of view. Hidden, it is `inert`. The book
 * page leaves room for it at the bottom.
 */
export function StickyBuyBar({ product, targetId }: { product: ProductSummary; targetId: string }) {
  const [past, setPast] = useState(false);
  const cart = useCartActions();
  const t = useT();
  const inCart = useCartStore((s) =>
    s.cart?.items.find((i) => i.product.id === product.id),
  )?.quantity;
  const room = Math.min(product.stock, MAX_CART_LINE_QUANTITY) - (inCart ?? 0);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      // Only once it has gone off the top, not before the reader has reached it.
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  if (product.stock === 0) return null;

  return (
    <div
      role="region"
      aria-label={t("buyBar.label")}
      inert={!past}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(var(--shadow-color)/0.08)] backdrop-blur-sm md:hidden",
        "transition-transform duration-(--motion-hover) ease-emphasis motion-reduce:transition-none",
        past ? "translate-y-0" : "translate-y-full",
      )}
    >
      <div className="flex items-center gap-3">
        <div className="grid min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{product.title}</p>
          <p className="font-serif font-semibold text-ink tabular-nums">
            {formatCents(product.priceCents)}
          </p>
        </div>
        {inCart !== undefined && room <= 0 ? (
          <Link href={routes.cart()} className={buttonClasses({ variant: "secondary" })}>
            {t("common.viewCart")}
          </Link>
        ) : (
          <Button
            onClick={() =>
              cart.add(product, 1, undefined, inCart !== undefined ? { again: true } : undefined)
            }
          >
            {t(inCart !== undefined ? "addToCart.another" : "addToCart.add")}
          </Button>
        )}
      </div>
    </div>
  );
}
