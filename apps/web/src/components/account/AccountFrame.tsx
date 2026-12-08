"use client";

import type { ReactNode } from "react";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Skeleton } from "@/components/ui/Skeleton";
import { useShopPathname } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { AccountNav } from "./AccountNav";

/** The pages set as the Reader's Edition: full shell width, their own masthead and index row. */
const EDITION_PAGES: readonly string[] = [
  routes.account(),
  routes.accountWishlist(),
  routes.accountBookshelf(),
  routes.accountFollowing(),
  routes.accountOrders(),
  routes.accountAddresses(),
  routes.accountPaymentMethods(),
  routes.accountData(),
  routes.accountSupport(),
  routes.accountSettings(),
];

/**
 * The frame around every account page. The overview, wishlist, bookshelf, following, orders list, addresses, payment methods, your data, support and settings are the Reader's
 * Edition: full shell width, their own masthead and index row, no sidebar. Every other
 * account page keeps the sidebar beside it, as before.
 */
export function AccountFrame({ children }: { children: ReactNode }) {
  const pathname = useShopPathname();

  if (EDITION_PAGES.includes(pathname)) {
    return (
      <ProtectedRoute
        fallback={
          <div className="mx-auto grid w-full max-w-shell gap-6 px-6 py-10 md:px-12 xl:px-16">
            <Skeleton className="h-24 w-2/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        }
      >
        {children}
      </ProtectedRoute>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[12rem_1fr]">
      <AccountNav />
      <ProtectedRoute fallback={<Skeleton className="h-96 w-full" />}>{children}</ProtectedRoute>
    </div>
  );
}
