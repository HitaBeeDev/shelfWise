"use client";

import "./globals.css";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Last resort when the root layout itself fails. It replaces the whole document, so it
 * can't rely on providers or fonts; it uses only the tokens from globals.css.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
        <title>Something went wrong · Shelfwise</title>
        <div role="alert" className="grid max-w-md gap-3 text-center">
          <h1 className="font-serif text-3xl">Something went wrong</h1>
          <p className="text-ink-muted">Shelfwise hit an unexpected error. Please try again.</p>
          <button
            type="button"
            onClick={retry}
            className="mx-auto h-10 rounded-sm bg-accent px-4 text-sm font-medium text-accent-ink hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
