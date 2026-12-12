"use client";

import type { ReactNode } from "react";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Skeleton } from "@/components/ui/Skeleton";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { routes } from "@/lib/routes";

import { AccountNav } from "./AccountNav/AccountNav";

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
 * Edition pages get the full width with their own index row; every other account page
 * keeps the sidebar.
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
    <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
      <AccountNav />
      <ProtectedRoute fallback={<Skeleton className="h-96 w-full" />}>{children}</ProtectedRoute>
    </div>
  );
}
