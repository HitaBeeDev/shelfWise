import "./globals.css";

import type { Metadata } from "next";
import Link from "next/link";

import { themeInitScript } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { fraunces, geist } from "./fonts";

export const metadata: Metadata = {
  title: "Page not found · Shelfwise",
  robots: { index: false, follow: false },
};

/**
 * The 404 for URLs outside every root layout (an unknown /admin/… or /design/… path).
 * Shop URLs never get here: [lang]/[...missing] sends them to the shop's own, translated
 * 404. It bypasses every layout, so it brings its own styles, fonts and theme.
 */
export default function GlobalNotFound() {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(fraunces.variable, geist.variable, "h-full")}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="grid min-h-full place-items-center bg-paper p-6 text-ink">
        <main className="grid max-w-md gap-3 text-center">
          <h1 className="font-serif text-3xl">Page not found</h1>
          <p className="text-ink-muted">This page doesn’t exist or has moved.</p>
          <Link
            href="/"
            className="mx-auto inline-flex h-10 items-center rounded-sm border border-line-strong bg-surface px-4 text-sm font-medium hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Back to the shop
          </Link>
        </main>
      </body>
    </html>
  );
}
