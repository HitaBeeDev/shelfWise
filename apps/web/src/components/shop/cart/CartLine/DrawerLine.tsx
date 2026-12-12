"use client";

import type { CartItem } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { CartLineGift } from "@/components/shop/cart/CartLineGift";
import { cn } from "@/lib/utils";

import { DrawerLineDetails } from "./DrawerLineDetails";
import { LineCover } from "./LineCover";
import { LineMoves } from "./LineMoves";
import { LineNotice } from "./LineNotice";
import { LineQuantityRow } from "./LineQuantityRow";
import { useLeavingLine } from "./use-leaving-line";

export function DrawerLine({ item, id }: { item: CartItem; id?: string }) {
  const cart = useCartActions();
  const { leaving, fadeMs, foldMs, leave } = useLeavingLine(() =>
    cart.remove(item.product, item.quantity, item.gift),
  );

  return (
    <li
      id={id}
      tabIndex={-1}
      style={{
        transitionDuration: `${foldMs}ms`,
        transitionDelay: leaving ? `${fadeMs}ms` : undefined,
      }}
      className={cn(
        "grid scroll-mt-4 grid-cols-[minmax(0,1fr)] border-b border-ink/15 transition-[grid-template-rows,border-color] ease-page last:border-0 focus:outline-2 focus:-outline-offset-2 focus:outline-ink",
        leaving ? "grid-rows-[0fr] border-transparent" : "grid-rows-[1fr]",
      )}
    >
      <div
        className={cn(
          "min-h-0 overflow-hidden transition-[opacity,translate] ease-page",
          leaving && "translate-x-3 opacity-0",
        )}
        style={{ transitionDuration: `${fadeMs}ms` }}
        inert={leaving}
      >
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 py-4">
          <LineCover
            product={item.product}
            soldOut={item.notice === "OUT_OF_STOCK"}
            sizes="72px"
            className="self-start"
          />
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2.5">
            <DrawerLineDetails item={item} />
            <LineNotice item={item} />
            <CartLineGift item={item} compact />
            <LineQuantityRow item={item} drawer onRemove={leave} />
            <LineMoves product={item.product} small />
          </div>
        </div>
      </div>
    </li>
  );
}
