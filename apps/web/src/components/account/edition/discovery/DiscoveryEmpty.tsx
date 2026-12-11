"use client";

import { ArrowLink } from "@/components/shop/home/SectionHead/ArrowLink";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { DiscoveryHeadline } from "./DiscoveryHeadline";

export function DiscoveryEmpty() {
  const t = useT();
  return (
    <div className="grid content-start gap-4">
      <DiscoveryHeadline />
      <p className="max-w-xs text-lg leading-snug">{t("edition.discovery.none")}</p>
      <ArrowLink href={routes.books()}>{t("edition.library.explore")}</ArrowLink>
    </div>
  );
}
