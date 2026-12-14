"use client";

import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useT } from "@/i18n/client/use-t";

import { LanguageSwitch } from "../LanguageSwitch";

export function FooterBase() {
  const t = useT();
  return (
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
        <p className="max-w-3xl text-ink">{t("footer.noLogin")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-ink">
        <LanguageSwitch />
        <ThemeToggle />
      </div>
    </div>
  );
}
