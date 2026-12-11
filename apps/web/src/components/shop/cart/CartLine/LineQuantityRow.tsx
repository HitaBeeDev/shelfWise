"use client";

import { type CartItem, MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { lineAction } from "@/components/shop/cart/SavedForLater/line-action";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

interface LineQuantityRowProps {
  item: CartItem;
  drawer: boolean;
  onRemove: () => void;
}

/** The quantity stepper (none for a sold-out line) and Remove. */
export function LineQuantityRow({ item, drawer, onRemove }: LineQuantityRowProps) {
  const cart = useCartActions();
  const t = useT();
  const { product } = item;
  return (
    <div className="flex items-center justify-between gap-3">
      {item.notice === "OUT_OF_STOCK" ? (
        <span />
      ) : (
        <QuantityStepper
          value={item.quantity}
          max={Math.min(product.stock, MAX_CART_LINE_QUANTITY)}
          rolling={drawer || undefined}
          label={t("line.quantityOf", { title: product.title })}
          onChange={(next) => cart.changeQuantity(product.id, next - item.quantity)}
          className={drawer ? "rounded-none border-ink/25 bg-transparent" : undefined}
        />
      )}
      <button type="button" onClick={onRemove} className={cn(lineAction, "hover:text-danger")}>
        {t("common.remove")}
        <span className="sr-only"> {product.title}</span>
      </button>
    </div>
  );
}
