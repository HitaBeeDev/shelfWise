import { Fraunces, Geist, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";

/** Titles and headings. A soft, bookish serif with optical sizes; `latin-ext` covers German. */
export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
  axes: ["opsz", "SOFT"],
  // Italic for editorial emphasis: the hero's second line, pull quotes.
  style: ["normal", "italic"],
  display: "swap",
});

/** The home page's expressive editorial headings: one weight, upright and italic. */
export const instrumentSerif = Instrument_Serif({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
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
