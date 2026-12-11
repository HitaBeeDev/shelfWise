import type { Cart, GiftOptions, ProductSummary } from "@shelfwise/shared";
import type { UseMutationResult } from "@tanstack/react-query";

export type CartMutation<TVariables> = UseMutationResult<Cart, Error, TVariables>;

export interface AddToCartVariables {
  product: ProductSummary;
  quantity: number;
  gift?: GiftOptions | null;
}
