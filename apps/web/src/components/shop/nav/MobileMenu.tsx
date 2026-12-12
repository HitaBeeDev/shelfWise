"use client";

import type { ReactNode } from "react";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

import { LanguageSwitch } from "../LanguageSwitch";
import { navItemClass } from "./nav-styles";
import { NavDisclosure } from "./NavDisclosure/NavDisclosure";

const LINKS = [
  { href: routes.books(), label: "nav.allBooks" },
  { href: `${routes.books()}?sort=added`, label: "nav.newArrivals" },
  { href: `${routes.home()}#moods`, label: "nav.byMood" },
  { href: "/search", label: "nav.smartSearch" },
  { href: `${routes.books()}?award=won`, label: "nav.prizeWinners" },
  { href: `${routes.books()}?priceMax=10`, label: "nav.underTen" },
] as const satisfies readonly { href: string; label: MessageKey }[];

/**
 * `sections` are rendered on the server and stream in.
 */
export function MobileMenu({ className, sections }: { className?: string; sections?: ReactNode }) {
  const t = useT();
  return (
    <div className={className}>
      <NavDisclosure
        ariaLabel={t("nav.menu")}
        buttonClassName="max-sm:w-11 max-sm:justify-center"
        chevronClassName="max-sm:hidden"
        label={
          <svg aria-hidden viewBox="0 0 20 20" className="size-5">
            <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        }
        // The button sits at the header's right edge: the panel opens leftwards from it.
        align="end"
        panelClassName="max-h-[75vh] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto"
      >
        <nav aria-label={t("nav.main")}>
          <ul className="grid gap-0.5">
            {LINKS.map(({ href, label }) => (
              <li key={label}>
                <Link href={href} className={navItemClass}>
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
          {sections}
        </nav>
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-line px-3 pt-3 pb-1">
          <span className="text-sm text-ink-muted">{t("nav.language")}</span>
          <LanguageSwitch />
        </div>
      </NavDisclosure>
    </div>
  );
}
