import type { CartItem } from "@shelfwise/shared";
import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

export const capFor = (item: CartItem) => Math.min(item.product.stock, MAX_CART_LINE_QUANTITY);
