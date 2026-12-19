"use client";

import NextLink from "next/link";
import { type ComponentProps } from "react";

import { PAGE_TRANSITION } from "../config/config.constants";
import { localizeHref } from "../config/localize-href";
import { useLang } from "./use-lang";

/**
 * Not prefetched: each link on screen would be a billed request, clicked or not.
 * Tagged as a page navigation, so only these play the shop layout's page transition.
 */
export function Link({
  href,
  transitionTypes = [PAGE_TRANSITION],
  prefetch = false,
  ...props
}: ComponentProps<typeof NextLink>) {
  const lang = useLang();
  const localized =
    typeof href === "string"
      ? localizeHref(href, lang)
      : { ...href, pathname: href.pathname ? localizeHref(href.pathname, lang) : href.pathname };
  return (
    <NextLink href={localized} transitionTypes={transitionTypes} prefetch={prefetch} {...props} />
  );
}
