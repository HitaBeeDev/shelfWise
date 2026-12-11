"use client";

import { isActiveLink } from "@/components/account/AccountNav/is-active-link";
import { Link } from "@/i18n/client/Link";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { READER_LINKS } from "./edition-nav-links";
import { useNavUnderline } from "./useNavUnderline";

export function ReaderLinks({
  preview,
  onPreview,
}: {
  preview: string | null;
  onPreview: (href: string | null) => void;
}) {
  const t = useT();
  const pathname = useShopPathname();
  const target = preview ?? READER_LINKS.find((l) => isActiveLink(l.href, pathname))?.href;
  const { rowRef, barRef } = useNavUnderline(target);

  return (
    <ul
      ref={rowRef}
      onPointerLeave={() => onPreview(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onPreview(null);
      }}
      className={cn(
        "relative -ml-3 flex min-w-0 flex-1 overflow-x-auto",
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        "[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] sm:[mask-image:none]",
      )}
    >
      {READER_LINKS.map((link) => (
        <li key={link.href} className="shrink-0">
          <Link
            href={link.href}
            data-href={link.href}
            aria-current={isActiveLink(link.href, pathname) ? "page" : undefined}
            onPointerEnter={() => onPreview(link.href)}
            onFocus={() => onPreview(link.href)}
            className={cn(
              "flex h-12 items-center px-3 text-sm whitespace-nowrap text-ink-muted transition-colors duration-(--motion-fast) ease-page sm:text-[0.9375rem]",
              "hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
            )}
          >
            {t(link.label)}
          </Link>
        </li>
      ))}
      <li aria-hidden className="w-6 shrink-0 sm:hidden" />
      <li
        ref={barRef}
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left bg-vermilion opacity-0 duration-[280ms] ease-page data-placed:transition-[translate,scale] motion-reduce:transition-none"
      />
    </ul>
  );
}
