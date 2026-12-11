import type { Cart } from "@shelfwise/shared";
import type { QueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys/account-keys";

/** The server's line id for a product (optimistic lines don't have one yet). */
export function serverItemId(queryClient: QueryClient, productId: string): string {
  const cart = queryClient.getQueryData<Cart>(cartKeys.all);
  // In the cart or saved for later: the same line id either way.
  const id = [...(cart?.items ?? []), ...(cart?.saved ?? [])].find(
    (i) => i.product.id === productId,
  )?.id;
  if (!id) {
    throw new ApiError({
      statusCode: 404,
      error: "Not Found",
      message: "That book is no longer in your cart.",
    });
  }
  return id;
}
