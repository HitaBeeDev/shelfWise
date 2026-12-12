"use client";

import { type ReactNode, useId } from "react";

import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

import { CART_DRAWER_CSS } from "./cart-drawer/cart-drawer-css";
import { CartDrawerHeader } from "./cart-drawer/CartDrawerHeader";
import { useScrollLock } from "./cart-drawer/use-scroll-lock";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  count: number | null;
  children?: ReactNode;
  footer?: ReactNode;
}

/** A native modal <dialog> for its focus trap, Escape and inert page. */
export function CartDrawer({ open, onClose, count, children, footer }: CartDrawerProps) {
  const dialog = useNativeDialog(open, onClose);
  const titleId = useId();
  useScrollLock(open);

  return (
    <dialog
      {...dialog}
      data-cart-drawer=""
      aria-labelledby={titleId}
      className={cn(
        "mr-0 ml-auto h-dvh max-h-dvh w-full max-w-none border-0 bg-paper p-0 text-ink sm:w-[min(28.75rem,100vw)] sm:border-l sm:border-ink",
        "translate-x-full open:translate-x-0",
      )}
    >
      <style href="cart-drawer" precedence="default">
        {CART_DRAWER_CSS}
      </style>
      {/* Short windows (phones on their side): the whole drawer scrolls, or the totals would
          leave no room for the books. */}
      <div className="flex h-full max-h-[inherit] flex-col pt-[env(safe-area-inset-top)] [@media(max-height:36rem)]:overflow-y-auto">
        <CartDrawerHeader titleId={titleId} count={count} onClose={onClose} />
        <div
          data-cd-rise=""
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 [@media(max-height:36rem)]:flex-none [@media(max-height:36rem)]:overflow-visible"
        >
          {children}
        </div>
        {footer && (
          <footer
            data-cd-rise=""
            className="border-t border-ink bg-paper px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
          >
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
