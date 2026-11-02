import "./globals.css";

import type { Metadata } from "next";

import { MockToolbar } from "@/components/dev/MockToolbar";
import { Providers } from "@/components/providers/Providers";
import { API_MOCKING, SITE_URL } from "@/lib/env";
import { themeInitScript } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { fraunces, instrumentSans, plexMono } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Shelfwise", template: "%s · Shelfwise" },
  description: "An online bookshop for English and German books",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script sets data-theme before React hydrates.
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(fraunces.variable, instrumentSans.variable, plexMono.variable, "h-full")}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      {/* An open modal <dialog> locks page scroll. */}
      <body className="flex min-h-full flex-col has-[dialog[open]]:overflow-hidden">
        <Providers>
          {children}
          {API_MOCKING && <MockToolbar />}
        </Providers>
      </body>
    </html>
  );
}
