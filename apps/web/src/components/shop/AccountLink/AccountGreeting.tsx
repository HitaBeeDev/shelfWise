"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function AccountGreeting({ name }: { name: string }) {
  const t = useT();
  return (
    <div className="px-5 pt-4 pb-4">
      <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-muted uppercase">
        {t("accountMenu.kicker")}
      </p>
      {/* A long name steps down a size, then truncates; the full name stays in the title. */}
      <p
        title={name}
        className={cn(
          "mt-1 flex min-w-0 items-baseline leading-[1.15] tracking-[-0.03em] text-ink",
          name.length > 10 ? "text-[1.375rem]" : "text-[1.75rem]",
        )}
      >
        <span className="shrink-0 pr-[0.22em] font-bold">{t("accountMenu.hi")}</span>
        <em className="min-w-0 truncate pr-[0.06em] font-editorial font-normal tracking-normal italic">
          {name}
        </em>
        <span aria-hidden className="shrink-0 font-editorial text-vermilion">
          .
        </span>
      </p>
      <Link
        href={routes.account()}
        className="group/acct mt-3 flex h-10 items-center justify-between bg-[#202940] px-4 text-[0.9375rem] font-medium text-[#f3f0e7] transition-colors duration-150 hover:bg-[#2a3552] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("accountMenu.myAccount")}
        <Arrow className="transition-transform duration-(--motion-fast) ease-page group-hover/acct:translate-x-1 group-focus-visible/acct:translate-x-1 motion-reduce:transition-none" />
      </Link>
    </div>
  );
}
