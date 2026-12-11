import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

export const READER_LINKS = [
  { href: routes.account(), label: "accountPage.overview" },
  { href: routes.accountWishlist(), label: "accountPage.wishlist" },
  { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
  { href: routes.accountFollowing(), label: "accountPage.following" },
  { href: routes.accountOrders(), label: "accountPage.orders" },
] as const satisfies readonly { href: string; label: MessageKey }[];

export const SETTINGS_LINKS = [
  { href: routes.accountGiftCards(), label: "accountPage.giftCards" },
  { href: routes.accountAddresses(), label: "accountPage.addresses" },
  { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
  { href: routes.accountData(), label: "accountPage.data" },
  { href: routes.accountSupport(), label: "accountPage.support" },
  { href: routes.accountSettings(), label: "accountPage.settings" },
] as const satisfies readonly { href: string; label: MessageKey }[];

/** Tests check nothing the sidebar had goes missing. */
export const EDITION_DESTINATIONS = [...READER_LINKS, ...SETTINGS_LINKS].map((l) => l.href);
