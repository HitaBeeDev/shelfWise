import type { ReactNode } from "react";

import { T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";

/**
 * ★ The account pages' working side: the form straight on the paper, about 400px wide,
 * centred in its column. "YOUR SHELFWISE ACCOUNT", the heading, one line on what the
 * page is for, then the form and the link to the other page. The page's own content;
 * the panel beside it belongs to the layout.
 */
export function AuthFormColumn({
  title,
  description,
  children,
  footer,
}: {
  title: MessageKey;
  description: MessageKey;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid place-items-center px-6 py-8 md:px-8 md:py-6 lg:px-10 xl:px-14">
      <div data-au-form="" className="grid w-full max-w-[25.5rem] gap-5">
        <header>
          <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
            <T k="signin.account" />
          </p>
          <h1 className="mt-2 text-[2.25rem] leading-none font-semibold tracking-[-0.025em] text-ink">
            <T k={title} />
          </h1>
          <p className="mt-2.5 text-sm text-ink-muted">
            <T k={description} />
          </p>
        </header>
        {children}
        <p className="text-center text-[0.8125rem] text-ink-muted">{footer}</p>
      </div>
    </div>
  );
}
