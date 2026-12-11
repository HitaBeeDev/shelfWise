"use client";

import type { SupportRequest } from "@shelfwise/shared";
import { useEffect, useRef } from "react";

import { authLinkClass } from "@/components/auth/auth-styles";
import { useUser } from "@/components/providers/auth/use-user";
import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface SentConfirmationProps {
  headingId: string;
  sent: SupportRequest;
  onSendAnother: () => void;
}

export function SentConfirmation({ headingId, sent, onSendAnother }: SentConfirmationProps) {
  const { user } = useUser();
  const t = useT();
  const rich = useRich();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-3 border-t-2 border-ink pt-5 transition-[opacity,translate] duration-[260ms] ease-page motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
    >
      <h2
        ref={headingRef}
        id={headingId}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-[-0.02em] text-ink outline-none"
      >
        {t("contact.received")}
        <span className="text-vermilion">.</span>
      </h2>
      <p className="text-[0.9375rem] text-ink">
        {user ? t("contact.receivedAccount") : t("contact.receivedGuest")}
      </p>
      <p className="text-[0.8125rem] text-ink-muted">
        {rich("contact.number", { code: <span className="font-mono" /> }, { number: sent.number })}
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
        {user && (
          <Link
            href={`${routes.accountSupport()}?sent=${encodeURIComponent(sent.number)}`}
            className="group/inbox flex h-[3.125rem] items-center justify-between gap-8 bg-ink px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-paper uppercase transition-[background-color] duration-[180ms] ease-page hover:bg-ink/88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("contact.viewMessages")}
            <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/inbox:translate-x-1 motion-reduce:transition-none" />
          </Link>
        )}
        <button
          type="button"
          onClick={onSendAnother}
          className={cn("text-sm font-medium text-ink", authLinkClass)}
        >
          {t("contact.sendAnother")}
        </button>
      </div>
      <p className="text-[0.8125rem] text-ink-muted">{t("contact.demo")}</p>
    </section>
  );
}
