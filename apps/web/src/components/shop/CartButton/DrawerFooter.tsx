"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { useCartStore } from "@/stores/cart/use-cart-store";

import { CartSummary } from "../cart/CartSummary/CartSummary";

/**
 */
export function DrawerFooter({ onNavigate }: { onNavigate: () => void }) {
  const cart = useCartStore((s) => s.cart);
  const t = useT();
  if (!cart || cart.items.length === 0) return null;
  const quiet =
    "text-[0.8125rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  return (
    <div className="grid gap-2.5">
      <CartSummary cart={cart} layout="drawer" onNavigate={onNavigate} />
      <div className="flex items-center justify-between gap-4">
        <button type="button" onClick={onNavigate} className={quiet}>
          {t("cartDrawer.continue")}
        </button>
        <Link href={routes.cart()} onClick={onNavigate} className={quiet}>
          {t("cart.viewFull")}
        </Link>
      </div>
      <p className="border-t border-ink/15 pt-2 text-center text-[0.6875rem] tracking-[0.04em] text-ink-muted">
        {t("cartDrawer.demo")}
      </p>
    </div>
  );
}
