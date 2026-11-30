import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { isLocale, LOCALES } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { defaultOpenGraph, getLang } from "@/i18n/server";
import { SITE_URL } from "@/lib/env";

import { RootDocument } from "../root-document";

/** Both languages are known up front, so every shop page is prerendered in each. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

/** The site description in the page's language (pages set their own titles). */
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

/**
 * The shop's root layout, in one language: "en" (served at today's URLs through
 * src/proxy.ts) or "de" (/de/…). `<html lang>` and the language every client component
 * reads both come from the URL.
 */
export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <RootDocument lang={lang}>{children}</RootDocument>;
}
