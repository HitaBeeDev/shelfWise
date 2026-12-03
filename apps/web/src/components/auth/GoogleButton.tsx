import { contract } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { buttonClasses } from "@/components/ui/Button";
import { T } from "@/i18n/client";
import { API_BASE_URL } from "@/lib/env";

/**
 * "Continue with Google": a plain link, because OAuth is a full-page round trip. The API
 * redirects to Google (with a `state` against CSRF), Google returns to the API, the API
 * sets the refresh cookie and sends the browser back here; the silent refresh then
 * signs the user in. Accounts are linked only when both emails are verified (10.2).
 */
export function GoogleButton({
  label,
  square = false,
}: {
  label?: ReactNode;
  /** The sign-in page's rectangular fields: square corners, 48px, a thin ink frame. */
  square?: boolean;
}) {
  return (
    <>
      <a
        href={`${API_BASE_URL}${contract["auth.google"].path}`}
        className={buttonClasses({
          variant: "secondary",
          size: "lg",
          className: square
            ? "h-12 w-full rounded-none border-ink/50 bg-surface/70 text-[0.9375rem] font-medium transition-[border-color,background-color] duration-[170ms] hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            : "w-full",
        })}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-5">
          <path
            fill="#4285F4"
            d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"
          />
          <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
          <path
            fill="#EA4335"
            d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.7l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
          />
        </svg>
        {label ?? <T k="google.continue" />}
      </a>
      <div className="flex items-center gap-3 text-xs text-ink-muted" aria-hidden>
        <span className={square ? "h-px flex-1 bg-ink/20" : "h-px flex-1 bg-line"} />
        <T k="google.or" />
        <span className={square ? "h-px flex-1 bg-ink/20" : "h-px flex-1 bg-line"} />
      </div>
    </>
  );
}
