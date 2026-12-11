import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

export const GROUPS: { title: MessageKey; links: { href: string; label: MessageKey }[] }[] = [
  {
    title: "footer.shop",
    links: [
      { href: routes.books(), label: "footer.browse" },
      { href: routes.giftCards(), label: "footer.giftCards" },
    ],
  },
  {
    title: "footer.help",
    links: [{ href: routes.support(), label: "footer.contact" }],
  },
  {
    title: "footer.legal",
    links: [{ href: routes.impressum(), label: "footer.impressum" }],
  },
];
