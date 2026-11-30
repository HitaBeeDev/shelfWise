"use client";

import { MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";

/**
 * ★ On phones, once the buy box has scrolled up out of view: a slim bar at the bottom with
 * the title, the price and the same button as the box (one copy; "Add another copy" when
 * it's already in the cart, "View cart" when every copy is). Gone again when the box comes
 * back, below or above. Not from `md` (the buy box sits beside the text there) and never
 * for a book that can't be bought. Hidden, it is `inert`: nothing in it takes focus. The
 * book page leaves room for it at the bottom on phones.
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
      // Only once it has gone off the top: not before the reader has reached it.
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
