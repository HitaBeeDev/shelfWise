"use client";

import { useState } from "react";

import { Drawer } from "@/components/ui/Drawer";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useCartDrawer } from "@/stores/cartDrawerStore";
import { useCartStore } from "@/stores/cartStore";

import { CartContents } from "./cart/CartContents";
import { CartSummary } from "./cart/CartSummary";

/**
 * Header cart button with the live item count. Opens the cart drawer; the full /cart page
 * is one link away (and the button's href, so it still works before JavaScript loads).
 */
export function CartButton() {
  const count = useCartStore((s) => s.cart?.itemCount ?? 0);
  // The count rolls when it changes (the old number up and out, the new one in from
  // below), not when the page loads.
  const [shown, setShown] = useState(count);
  const [previous, setPrevious] = useState<number | null>(null);
  if (count !== shown) {
    setPrevious(shown);
    setShown(count);
  }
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
        {count > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 overflow-hidden bg-lime px-1 text-[0.6875rem] leading-none font-bold text-ink tabular-nums"
          >
            {previous !== null && previous > 0 && (
              <span
                key={`out-${previous}-${count}`}
                className={cn(
                  "col-start-1 row-start-1 grid place-items-center",
                  "-translate-y-full opacity-0 transition-[translate,opacity] duration-(--motion-fast) ease-page starting:translate-y-0 starting:opacity-100",
                )}
              >
                {previous > 99 ? "99+" : previous}
              </span>
            )}
            <span
              key={count}
              className={cn(
                "col-start-1 row-start-1 grid place-items-center",
                previous !== null &&
                  "transition-[translate,opacity] duration-(--motion-fast) ease-page starting:translate-y-full starting:opacity-0",
              )}
            >
              {count > 99 ? "99+" : count}
            </span>
          </span>
        )}
      </Link>

      <Drawer
        open={open}
        onClose={close}
        title={t("cart.drawerTitle")}
        footer={count > 0 ? <DrawerFooter onNavigate={close} /> : undefined}
      >
        {open && <CartContents layout="drawer" onNavigate={close} />}
      </Drawer>
    </>
  );
}

/** The drawer's sticky footer: summary + link to the full cart, once there's something in it. */
function DrawerFooter({ onNavigate }: { onNavigate: () => void }) {
  const cart = useCartStore((s) => s.cart);
  const t = useT();
  if (!cart || cart.items.length === 0) return null;
  return (
    <div className="grid gap-3">
      <CartSummary cart={cart} layout="drawer" onNavigate={onNavigate} />
      <Link
        href={routes.cart()}
        onClick={onNavigate}
        className="justify-self-center text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
      >
        {t("cart.viewFull")}
      </Link>
    </div>
  );
}
