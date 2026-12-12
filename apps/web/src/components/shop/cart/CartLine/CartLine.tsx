"use client";

import type { CartItem } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { CartLineGift } from "@/components/shop/cart/CartLineGift";

import { DrawerLine } from "./DrawerLine";
import { LineCover } from "./LineCover";
import { LineMoves } from "./LineMoves";
import { LineNotice } from "./LineNotice";
import { LineQuantityRow } from "./LineQuantityRow";
import { PageLineDetails } from "./PageLineDetails";

/** The cart page's line; `compact` is the drawer's, which animates its removal. */
export function CartLine({
  item,
  compact = false,
  id,
}: {
  item: CartItem;
  compact?: boolean;
  id?: string;
}) {
  const cart = useCartActions();
  if (compact) return <DrawerLine item={item} id={id} />;
  return (
    <li
      id={id}
      tabIndex={-1}
      className="grid scroll-mt-4 grid-cols-[4rem_minmax(0,1fr)] gap-4 py-4 focus:outline-2 focus:outline-offset-2 focus:outline-ring sm:grid-cols-[5.5rem_minmax(0,1fr)]"
    >
      <LineCover product={item.product} soldOut={item.notice === "OUT_OF_STOCK"} sizes="96px" />
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2">
        <PageLineDetails item={item} />
        <LineNotice item={item} className="rounded-xs" />
        <CartLineGift item={item} compact={false} />
        <LineQuantityRow
          item={item}
          drawer={false}
          onRemove={() => cart.remove(item.product, item.quantity, item.gift)}
        />
        <LineMoves product={item.product} />
      </div>
    </li>
  );
}
