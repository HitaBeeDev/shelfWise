"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useUser } from "@/components/providers/auth/use-user";
import { useCartActions } from "@/components/providers/use-cart-actions";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { routes } from "@/lib/routes";

/**
 * Signed out, it goes to sign in and back: the wishlist belongs to an account.
 */
export function useMoveToWishlist() {
  const { user } = useUser();
  const cart = useCartActions();
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  return (product: ProductSummary) =>
    user ? cart.moveToWishlist(product) : router.push(routes.signIn(pathname));
}
