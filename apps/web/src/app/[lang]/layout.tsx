import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { isLocale, LOCALES } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { defaultOpenGraph, getLang } from "@/i18n/server";
import { SITE_URL } from "@/lib/env";

import { RootDocument } from "../root-document";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = await getLang(params);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: "Shelfwise", template: "%s · Shelfwise" },
    description: getT(lang)("site.description"),
    // Pages without their own (the private ones) share these; public pages extend them.
    openGraph: defaultOpenGraph(lang),
    twitter: { card: "summary_large_image" },
  };
}

/**
 * The language must be in the very first HTML (no English flash on German pages), so this
 * layout reads it from the URL on the server. It's one of two prerendered values, never
 * request data, so the opt-out only tells the navigation check it may wait for it.
 * (docs: app/guides/instant-navigation, "Opting out")
 */
export const instant = false;

/** English is served at unprefixed URLs through src/proxy.ts; German at /de/…. */
export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <RootDocument lang={lang}>{children}</RootDocument>;
}
