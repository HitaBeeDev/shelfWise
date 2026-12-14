"use client";

import { useT } from "@/i18n/client/use-t";

import { BackToTopButton } from "./BackToTopButton";
import { FooterLink } from "./FooterLink";
import { GROUPS } from "./site-footer.constants";

export function FooterLinks() {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-[repeat(2,minmax(0,1fr))_auto]">
      {GROUPS.map((group, i) => (
        <nav
          key={group.title}
          aria-label={t(group.title)}
          data-scroll="fade"
          data-scroll-delay={120 + i * 60}
          className="grid content-start gap-3"
        >
          <p className="text-[0.6875rem] font-bold tracking-[0.14em] text-lime uppercase">
            {t(group.title)}
          </p>
          <ul className="grid gap-2">
            {group.links.map((link) => (
              <li key={link.label}>
                <FooterLink href={link.href}>{t(link.label)}</FooterLink>
              </li>
            ))}
          </ul>
        </nav>
      ))}
      <BackToTopButton />
    </div>
  );
}
