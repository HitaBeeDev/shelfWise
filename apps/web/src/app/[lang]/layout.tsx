import { notFound } from "next/navigation";

import { isLocale } from "@/i18n/config/is-locale";

import { RootDocument } from "../root-document";
import { generateLanguageMetadata } from "./generateLanguageMetadata";
import { generateLanguageParams } from "./generateLanguageParams";

export const generateStaticParams = generateLanguageParams;

export const generateMetadata = generateLanguageMetadata;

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
