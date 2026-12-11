"use client";

import { useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { EditionLink } from "../EditionParts";

export function LibraryEmpty({ stage }: { stage: "new" | "returning" }) {
  const t = useT();
  return (
    <>
      <p className="max-w-sm text-base leading-snug text-[#f3f0e7]/80">
        {t(stage === "new" ? "edition.library.emptyNew" : "edition.library.empty")}
      </p>
      <EditionLink href={routes.books()} className="text-lime">
        {t("edition.library.explore")}
      </EditionLink>
    </>
  );
}
