import { Fraunces, Geist, IBM_Plex_Mono } from "next/font/google";

/** Titles and headings. A soft, bookish serif with optical sizes; `latin-ext` covers German. */
export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
  axes: ["opsz", "SOFT"],
  display: "swap",
});

/** Interface and body text: navigation, product data, prices, buttons. */
export const geist = Geist({
  subsets: ["latin", "latin-ext"],
  variable: "--font-geist",
  display: "swap",
});

/** ISBNs, order numbers. */
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});
