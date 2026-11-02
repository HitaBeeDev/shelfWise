import { Fraunces, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";

/** Titles and headings. A soft, bookish serif with optical sizes; `latin-ext` covers German. */
export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
  axes: ["opsz", "SOFT"],
  display: "swap",
});

/** Interface and body text. */
export const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-instrument-sans",
  display: "swap",
});

/** ISBNs, order numbers. */
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});
