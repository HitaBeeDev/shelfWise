"use client";

import type { AuthorPhoto } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

/** The attribution a Commons licence requires. */
export function PhotoCredit({ photo, className }: { photo: AuthorPhoto; className?: string }) {
  const t = useT();
  const link = "underline decoration-current/40 underline-offset-2 hover:decoration-current";
  return (
    <p className={cn("text-[0.6875rem] leading-snug text-ink-muted", className)}>
      {t("circle.photoCredit")}
      {photo.credit ? `: ${photo.credit}` : ""},{" "}
      {photo.licenceUrl ? (
        <a href={photo.licenceUrl} rel="license noopener" target="_blank" className={link}>
          {photo.licence}
        </a>
      ) : (
        photo.licence
      )}
      {t("authorPage.via")}
      <a href={photo.sourceUrl} rel="noopener" target="_blank" className={link}>
        Wikimedia Commons
      </a>
    </p>
  );
}
