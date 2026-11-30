import "./globals.css";

import type { ReactNode } from "react";

import { Providers } from "@/components/providers/Providers";
import { heroSeenInitScript } from "@/components/shop/home/HeroEntrance";
import { LocaleProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { themeInitScript } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { fraunces, geist, plexMono } from "./fonts";

/**
 * The HTML document every root layout renders. The app has three root layouts (the shop
 * under `[lang]`, `/admin` and `/design`), so `<html lang>` can come from the URL: German
 * pages are `lang="de"` in the very first HTML, for screen readers, hyphenation, browser
 * translation and search engines. The same language goes to every client component,
 * including the app-wide providers (toasts, cart), through `LocaleProvider`.
 */
export function RootDocument({ lang, children }: { lang: Locale; children: ReactNode }) {
  return (
    // suppressHydrationWarning: the head scripts set data-theme and data-hero-seen before
    // React hydrates.
    <html
      lang={lang}
      suppressHydrationWarning
      className={cn(fraunces.variable, geist.variable, plexMono.variable, "h-full")}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: heroSeenInitScript }} />
      </head>
      {/* An open modal <dialog> locks page scroll. */}
      <body className="flex min-h-full flex-col has-[dialog[open]]:overflow-hidden">
        <LocaleProvider lang={lang}>
          <Providers>{children}</Providers>
        </LocaleProvider>
      </body>
    </html>
  );
}
