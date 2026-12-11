"use client";

import "./globals.css";

import { LocaleProvider } from "@/i18n/client/LocaleProvider";
import { useLangFromUrl } from "@/i18n/client/use-lang-from-url";
import { useReportError } from "@/lib/use-report-error";

import { GlobalErrorMessage } from "./GlobalErrorMessage";

/**
 * Last resort when the root layout itself fails. It replaces the whole document, so it
 * can't rely on the layouts' providers or fonts; it uses only the tokens from globals.css.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // No root layout here: the language comes from the URL (/de/… is German).
  const lang = useLangFromUrl();
  useReportError(error);

  return (
    <html lang={lang}>
      <body className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
        <LocaleProvider lang={lang}>
          <GlobalErrorMessage retry={retry} />
        </LocaleProvider>
      </body>
    </html>
  );
}
