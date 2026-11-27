import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LocaleProvider } from "@/i18n/client";
import { isLocale, LOCALES } from "@/i18n/config";
import { getServerT } from "@/i18n/server";

/** Both languages are known up front, so every shop page is prerendered in each. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

/** The site description in the page's language (pages set their own titles). */
export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const t = await getServerT(params);
  return { description: t("site.description") };
}

/**
 * The language must be in the very first HTML (no English flash on German pages), so this
 * layout reads it from the URL on the server. It's one of two prerendered values, never
 * request data, so the opt-out only tells the navigation check it may wait for it.
 * (docs: app/guides/instant-navigation, "Opting out")
 */
export const instant = false;

/**
 * The shop in one language: "en" (served at today's URLs through src/proxy.ts) or "de"
 * (/de/…). The provider gives every client component the language and marks the subtree
 * with `lang` for screen readers and search engines.
 */
export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <LocaleProvider lang={lang}>{children}</LocaleProvider>;
}
