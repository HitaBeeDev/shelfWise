"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { useCartStore } from "@/stores/cart/use-cart-store";
import { useCartDrawer } from "@/stores/cartDrawerStore";

import { CartContents } from "../cart/CartContents/CartContents";
import { CartDrawer } from "../cart/CartDrawer";
import { CountBadge } from "./CountBadge";
import { DrawerFooter } from "./DrawerFooter";

/**
 * Its href is /cart, so it still works before JavaScript loads.
 */
export function CartButton() {
  const count = useCartStore((s) => s.cart?.itemCount ?? 0);
  const loaded = useCartStore((s) => s.cart !== null);
  const open = useCartDrawer((s) => s.open);
  const setOpen = useCartDrawer((s) => s.setOpen);
  const t = useT();
  const close = () => setOpen(false);

  return (
    <>
      <Link
        href={routes.cart()}
        onClick={(e) => {
          // Modified clicks (new tab) keep the link behaviour.
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={
          count === 0
            ? t("cart.label.empty")
            : count === 1
              ? t("cart.label.one")
              : t("cart.label.other", { count })
        }
        className="relative grid size-11 place-items-center rounded-sm text-ink transition-colors duration-150 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-5">
          <path
            d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z M9 7V6a3 3 0 0 1 6 0v1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
        <CountBadge count={count} />
      </Link>

      <CartDrawer
        open={open}
        onClose={close}
        count={loaded ? count : null}
        footer={count > 0 ? <DrawerFooter onNavigate={close} /> : undefined}
      >
        {open && <CartContents layout="drawer" onNavigate={close} />}
      </CartDrawer>
    </>
  );
}
