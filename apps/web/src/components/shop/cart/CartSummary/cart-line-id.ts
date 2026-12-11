import { CartLayout } from "./CartSummary.types";

export const cartLineId = (layout: CartLayout, itemId: string) => `cart-${layout}-${itemId}`;
