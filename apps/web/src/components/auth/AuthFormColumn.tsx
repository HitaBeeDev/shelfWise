import type { ReactNode } from "react";

import { T } from "@/i18n/client/T";

/** The right-hand page of the spread: a kicker, an editorial headline, one line, the action. */
export function AuthFormColumn({ children }: { children: ReactNode }) {
  return (
    <div className="grid place-items-center px-6 py-10 md:px-8 lg:px-10 xl:px-14">
      <div data-au-form="" className="grid w-full max-w-[25.5rem] gap-7">
        <header>
          <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
            <T k="signin.kicker" />
          </p>
          <h1 className="mt-3 text-[2.5rem] leading-none font-semibold tracking-[-0.025em] text-ink">
            <T k="demoGuest.title" />{" "}
            <em className="font-editorial text-[1.1em] font-normal tracking-[0.005em] italic">
              <T k="demoGuest.titleEmphasis" />
            </em>
            <span className="text-vermilion">.</span>
          </h1>
          <p className="mt-3 text-[0.9375rem] text-ink-muted">
            <T k="signin.description" />
          </p>
        </header>
        {children}
      </div>
    </div>
  );
}
