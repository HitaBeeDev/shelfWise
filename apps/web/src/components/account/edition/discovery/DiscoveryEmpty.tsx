"use client";

import { useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { EditionLink } from "../EditionParts";
import { DiscoveryHeadline } from "./DiscoveryHeadline";

export function DiscoveryEmpty() {
  const t = useT();
  return (
    <div className="grid content-start gap-4">
      <DiscoveryHeadline />
      <p className="max-w-xs text-lg leading-snug">{t("edition.discovery.none")}</p>
      <EditionLink href={routes.books()}>{t("edition.library.explore")}</EditionLink>
    </div>
  );
}
