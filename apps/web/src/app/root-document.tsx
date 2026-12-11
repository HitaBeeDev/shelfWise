import "./globals.css";

import type { ReactNode } from "react";

import { Providers } from "@/components/providers/Providers";
import { LocaleProvider } from "@/i18n/client/LocaleProvider";
import type { Locale } from "@/i18n/config/config.types";
import { themeInitScript } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { fraunces, geist, instrumentSerif, plexMono } from "./fonts";

/**
 * Three root layouts exist so `<html lang>` can come from the URL: German pages are
 * `lang="de"` in the very first HTML, for screen readers, hyphenation and search engines.
 */
export function RootDocument({ lang, children }: { lang: Locale; children: ReactNode }) {
  return (
    // suppressHydrationWarning: the head script sets data-theme before
    // React hydrates.
    <html
      lang={lang}
      suppressHydrationWarning
      className={cn(
        fraunces.variable,
        geist.variable,
        plexMono.variable,
        instrumentSerif.variable,
        "h-full",
      )}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      {/* An open modal <dialog> locks page scroll. suppressHydrationWarning: browser
          extensions add attributes to <body> before React loads (one added
          location="localhost", which Next reported as a hydration mismatch). It covers
          this tag's own attributes only; mismatches inside the page are still reported. */}
      <body
        suppressHydrationWarning
        className="flex min-h-full flex-col has-[dialog[open]]:overflow-hidden"
      >
        <LocaleProvider lang={lang}>
          <Providers>{children}</Providers>
        </LocaleProvider>
      </body>
    </html>
  );
}
