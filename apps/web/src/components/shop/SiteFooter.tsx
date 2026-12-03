"use client";

import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Link, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";

import { Arrow } from "./home/Arrow";
import { LanguageSwitch } from "./LanguageSwitch";
import { Wordmark } from "./nav/Wordmark";

/** The footer's link groups: only pages that exist. */
const GROUPS: { title: MessageKey; links: { href: string; label: MessageKey }[] }[] = [
  {
    title: "footer.shop",
    links: [
      { href: routes.books(), label: "footer.browse" },
      { href: routes.giftCards(), label: "footer.giftCards" },
      { href: routes.accountSpecialOrders(), label: "footer.specialOrder" },
    ],
  },
  {
    title: "footer.help",
    links: [
      { href: routes.support(), label: "footer.contact" },
      { href: routes.prices(), label: "footer.prices" },
    ],
  },
  {
    title: "footer.legal",
    links: [
      { href: routes.impressum(), label: "footer.impressum" },
      { href: routes.privacy(), label: "footer.privacy" },
      { href: routes.withdrawal(), label: "footer.withdrawal" },
    ],
  },
];

/** A footer link: muted, brightening, nudged 3px and underlined from the left on hover. */
function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group/fl inline-block rounded-xs text-[0.9375rem] text-ink-muted transition-[color,translate] duration-(--motion-fast) ease-page hover:translate-x-[3px] hover:text-ink focus-visible:translate-x-[3px] focus-visible:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
    >
      <span className="relative">
        {children}
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-current transition-transform duration-(--motion-fast) ease-page group-hover/fl:scale-x-100 group-focus-visible/fl:scale-x-100"
        />
      </span>
    </Link>
  );
}

/**
 * ★ The last page of the publication, on rich black (a dark island: tokens flip inside).
 *
 * Three bands on one grid, divided by faint rules: a closing statement in the home
 * page's two voices ("THE LAST PAGE. FOR NOW." in lime, "GOOD STORIES / never end."),
 * the shop in a line (with its demo disclosure) and the link groups, with a quiet "Back
 * to top"; then the header's own wordmark set across the full width as the signature;
 * then the utility bar: the Open Library credit and the demo note, the language and
 * theme switches in the header's rectangular style.
 *
 * On the home page its parts are revealed as they scroll in (HomeMotion: the statement
 * rises out of masks, the groups settle 60ms apart, the rules draw out, the wordmark
 * rises "shelf", then "wise", then sets its square). Everywhere else, and without
 * JavaScript or with reduced motion, it is simply there.
 */
export function SiteFooter() {
  const t = useT();
  const toTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <footer data-theme="dark" className="mt-auto border-t border-ink/10 bg-paper text-ink">
      <div className="mx-auto grid w-full max-w-shell gap-y-10 px-6 pt-12 pb-6 md:px-12 lg:pt-14 xl:px-16">
        {/* Closing statement and links. */}
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-x-[clamp(2rem,5vw,5rem)]">
          <div className="grid content-start gap-4">
            <p
              data-scroll="fade"
              className="text-[0.6875rem] font-bold tracking-[0.14em] text-lime uppercase"
            >
              {t("footer.closing")}
            </p>
            <p className="text-[clamp(2.25rem,1.4rem+2.2vw,3.25rem)] leading-[0.88] tracking-[-0.04em]">
              <span data-scroll="mask" className="block overflow-hidden">
                <span className="block font-black uppercase">{t("footer.line1")}</span>
              </span>
              <span
                data-scroll="mask"
                data-scroll-delay={70}
                className="block overflow-hidden pr-[0.08em] pb-[0.14em]"
              >
                <em className="block font-editorial text-[1.1em] font-normal tracking-[0.005em] italic">
                  {t("footer.line2")}
                  <span className="text-vermilion">.</span>
                </em>
              </span>
            </p>
            <p
              data-scroll="fade"
              data-scroll-delay={140}
              className="max-w-md text-pretty text-ink-muted"
            >
              {t("footer.tagline")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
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
            <button
              type="button"
              onClick={toTop}
              className="group/top grid content-start justify-items-start gap-2 self-start rounded-xs text-[0.6875rem] font-bold tracking-[0.14em] text-lime uppercase transition-[scale] duration-(--motion-instant) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:scale-[0.97] sm:justify-items-center"
            >
              <span className="grid size-12 place-items-center rounded-full border-2 border-lime transition-[background-color,color] duration-(--motion-hover) ease-page group-hover/top:bg-lime group-hover/top:text-[#171714] group-focus-visible/top:bg-lime group-focus-visible/top:text-[#171714]">
                <Arrow
                  direction="up"
                  className="size-4 transition-[translate] duration-(--motion-hover) ease-page group-hover/top:-translate-y-1"
                />
              </span>
              {t("footer.top")}
            </button>
          </div>
        </div>

        {/* The signature: the header's wordmark across the full width. */}
        <div className="grid gap-6">
          <span aria-hidden data-scroll="rule" className="h-px bg-ink/20" />
          <div className="[container-type:inline-size]">
            {/* The letters' line box is half again their height (the masks' room plus
                the fonts' ascent): the negative margins give that back, so the signature
                sits close to the rules around it. In em, so it scales with the mark. */}
            <Wordmark reveal className="-mt-[0.36em] -mb-[0.4em] text-[23cqw] text-ink" />
          </div>
        </div>

        {/* Utility bar: credits and the demo note; language and theme. */}
        <div className="grid gap-4 border-t border-ink/20 pt-5 text-sm text-ink-muted sm:flex sm:flex-wrap sm:items-center sm:justify-between">
          <div className="grid gap-0.5">
            <p>
              {t("footer.dataFrom")}{" "}
              <a
                href="https://openlibrary.org"
                rel="noopener"
                className="rounded-xs text-ink underline underline-offset-4 hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
              >
                Open Library
              </a>
              .
            </p>
            <p>{t("footer.demo")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-ink">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
