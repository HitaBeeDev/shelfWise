import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

import { navItemIndicator } from "../nav-styles";

export const discoverHeading = "font-editorial text-[1.75rem] leading-none italic text-ink";

export const discoverColumn =
  "transition-[opacity,translate] duration-300 ease-page motion-reduce:transition-none starting:-translate-y-[5px] starting:opacity-0";

/** The menus' buttons share the links' indicator instead of a grey box. */
export const menuButton = `${navItemIndicator} gap-1 hover:bg-transparent aria-expanded:bg-transparent`;

export const DISCOVER_LINKS = [
  {
    href: `${routes.books()}?sort=added`,
    label: "nav.newArrivals",
    note: "nav.discover.newArrivals",
  },
  { href: `${routes.home()}#moods`, label: "nav.byMood", note: "nav.discover.byMood" },
  { href: "/search", label: "nav.smartSearch", note: "nav.discover.smartSearch" },
  {
    href: `${routes.books()}?award=won`,
    label: "nav.prizeWinners",
    note: "nav.discover.prizeWinners",
  },
  { href: `${routes.books()}?priceMax=10`, label: "nav.underTen", note: "nav.discover.underTen" },
] as const satisfies readonly { href: string; label: MessageKey; note: MessageKey }[];
