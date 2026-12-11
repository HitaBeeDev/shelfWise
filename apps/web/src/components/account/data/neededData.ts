import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

export type NeededData = {
  title: MessageKey;
  stored: MessageKey;
  why: MessageKey;
  links: { href: string; label: MessageKey }[];
};

/** Data an account needs: nothing to switch off, so only where to manage it. */
export const NEEDED: NeededData[] = [
  {
    title: "data.account.title",
    stored: "data.account.stored",
    why: "data.account.why",
    links: [{ href: routes.accountSettings(), label: "accountPage.settings" }],
  },
  {
    title: "data.orders.title",
    stored: "data.orders.stored",
    why: "data.orders.why",
    links: [{ href: routes.accountOrders(), label: "accountPage.orders" }],
  },
  {
    title: "data.saved.title",
    stored: "data.saved.stored",
    why: "data.saved.why",
    links: [
      { href: routes.accountAddresses(), label: "accountPage.addresses" },
      { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
    ],
  },
  {
    title: "data.reading.title",
    stored: "data.reading.stored",
    why: "data.reading.why",
    links: [
      { href: routes.accountWishlist(), label: "accountPage.wishlist" },
      { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
      { href: routes.accountFollowing(), label: "accountPage.following" },
    ],
  },
];
