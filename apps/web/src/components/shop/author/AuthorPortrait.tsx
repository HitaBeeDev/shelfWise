"use client";

import type { AuthorPhoto } from "@shelfwise/shared";
import Image from "next/image";

import { useT } from "@/i18n/client/use-t";

const link =
  "underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current";

/**
 * With the attribution the Commons licence requires: author, linked licence and source page.
 */
export function AuthorPortrait({ name, photo }: { name: string; photo: AuthorPhoto }) {
  const t = useT();
  return (
    <figure className="grid w-32 shrink-0 content-start gap-2 sm:w-40">
      <Image
        src={photo.url}
        alt={t("authorPage.portrait", { name })}
        width={photo.width}
        height={photo.height}
        sizes="(min-width: 640px) 160px, 128px"
        priority
        className="aspect-[4/5] w-full rounded-md bg-surface-sunken object-cover object-top shadow-sm"
      />
      <figcaption className="text-xs leading-snug text-pretty break-words text-ink-muted">
        {t("authorPage.photo")}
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
      </figcaption>
    </figure>
  );
}
