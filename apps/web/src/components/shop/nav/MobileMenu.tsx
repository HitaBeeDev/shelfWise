import Link from "next/link";

import { routes } from "@/lib/routes";

import { LanguageSwitch } from "../LanguageSwitch";
import { navItemClass } from "./nav-styles";
import { NavDisclosure } from "./NavDisclosure";

const LINKS = [
  { href: routes.books(), label: "All books" },
  { href: `${routes.books()}?sort=added`, label: "New on the shelf" },
  { href: `${routes.home()}#moods`, label: "Browse by mood" },
  { href: `${routes.books()}?award=won`, label: "Prize winners" },
  { href: `${routes.books()}?priceMax=10`, label: "Under €10" },
] as const;

/** Below md the header's nav and EN / DE switch fold into this menu. */
export function MobileMenu({ className }: { className?: string }) {
  return (
    <div className={className}>
      <NavDisclosure
        ariaLabel="Menu"
        label={
          <svg aria-hidden viewBox="0 0 20 20" className="size-5">
            <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        }
        panelClassName="w-64"
      >
        <nav aria-label="Main">
          <ul className="grid gap-0.5">
            {LINKS.map(({ href, label }) => (
              <li key={label}>
                <Link href={href} className={navItemClass}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-line px-3 pt-3 pb-1">
          <span className="text-sm text-ink-muted">Book language</span>
          <LanguageSwitch />
        </div>
      </NavDisclosure>
    </div>
  );
}
