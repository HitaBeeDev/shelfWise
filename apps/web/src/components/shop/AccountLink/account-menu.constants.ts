import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

/**
 * A few everyday ways in; the overview reaches everything else.
 */
export const MENU_SECTIONS = [
  [
    {
      label: "accountNav.group.library",
      links: [
        { href: routes.accountWishlist(), label: "accountPage.wishlist" },
        { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
      ],
    },
    { label: null, links: [{ href: routes.accountOrders(), label: "accountPage.orders" }] },
  ],
  [
    {
      label: "accountMenu.group.account",
      links: [
        { href: routes.accountAddresses(), label: "accountPage.addresses" },
        { href: routes.accountSettings(), label: "accountPage.settings" },
      ],
    },
  ],
] as const satisfies readonly (readonly {
  label: MessageKey | null;
  links: readonly { href: string; label: MessageKey }[];
}[])[];

export const rowClass =
  "flex h-[2.125rem] items-center px-5 text-[0.9375rem] text-ink transition-colors duration-150 ease-page hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none";

export const groupLabelClass =
  "px-5 pt-0.5 pb-0.5 text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-muted uppercase";
