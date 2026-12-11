"use client";

import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

import { NavLink } from "./AccountNav.types";

export const ACCOUNT_GROUPS: { label: MessageKey | null; links: NavLink[] }[] = [
  { label: null, links: [{ href: routes.account(), label: "accountPage.overview" }] },
  {
    label: "accountNav.group.shopping",
    links: [
      { href: routes.accountOrders(), label: "accountPage.orders" },
      { href: routes.accountGiftCards(), label: "accountPage.giftCards" },
    ],
  },
  {
    label: "accountNav.group.library",
    links: [
      { href: routes.accountWishlist(), label: "accountPage.wishlist" },
      { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
      { href: routes.accountFollowing(), label: "accountPage.following" },
    ],
  },
  {
    label: "accountNav.group.settings",
    links: [
      { href: routes.accountAddresses(), label: "accountPage.addresses" },
      { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
      { href: routes.accountData(), label: "accountPage.data" },
      { href: routes.accountSupport(), label: "accountPage.support" },
      { href: routes.accountSettings(), label: "accountPage.settings" },
    ],
  },
];
