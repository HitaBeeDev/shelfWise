"use client";

import { ArrowLink } from "@/components/shop/home/SectionHead/ArrowLink";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function LibraryEmpty({ stage }: { stage: "new" | "returning" }) {
  const t = useT();
  return (
    <>
      <p className="max-w-sm text-base leading-snug text-[#f3f0e7]/80">
        {t(stage === "new" ? "edition.library.emptyNew" : "edition.library.empty")}
      </p>
      <ArrowLink href={routes.books()} className="text-lime">
        {t("edition.library.explore")}
      </ArrowLink>
    </>
  );
}
