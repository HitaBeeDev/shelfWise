import type { ReactNode } from "react";

import { T } from "@/i18n/client/T";
import type { MessageKey } from "@/i18n/messages/messages.types";

export function AuthFormColumn({
  title,
  description,
  children,
  footer,
  after,
}: {
  title: MessageKey;
  description: MessageKey;
  children: ReactNode;
  footer: ReactNode;
  after?: ReactNode;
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
        {after}
      </div>
    </div>
  );
}
