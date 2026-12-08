"use client";

import type { SupportRequest } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog";
import { useUser } from "@/components/providers/AuthProvider";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useFormat, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

type Status = SupportRequest["status"];

/** How each status reads: a small mark and its words, never colour alone. */
const STATUS: Record<Status, { label: MessageKey; dot: string }> = {
  OPEN: { label: "supportStatus.OPEN", dot: "rounded-full bg-[#c08a2a]" },
  ANSWERED: { label: "supportStatus.ANSWERED", dot: "rounded-full bg-[#3f7a4f]" },
  CLOSED: { label: "supportStatus.CLOSED", dot: "rounded-full border border-ink/50" },
};

type Filter = "ALL" | Status;
const FILTERS: { value: Filter; label: MessageKey }[] = [
  { value: "ALL", label: "inbox.filter.all" },
  { value: "OPEN", label: "supportStatus.OPEN" },
  { value: "ANSWERED", label: "supportStatus.ANSWERED" },
  { value: "CLOSED", label: "supportStatus.CLOSED" },
];

/**
 * ★ Account → Support (CHECKLIST 25.14), a personal inbox in the settings family: "Your
 * messages" with the real count and "+ New message" (the contact form) on an ink rule.
 * Empty: three lines of type. With messages: the statuses that occur as text filters
 * (a thin vermilion line under the chosen one, 220ms; the list fades in, 180ms), then one
 * row per request on thin rules: its topic, a one-line preview of the latest word (our
 * answer if there is one, else the message), the date of that word, its status, and a
 * chevron that nudges 3px on hover. A row opens in place (the order archive's
 * disclosure): the reader's message (order, images attached) and, set apart by an ink
 * rule, the shop's answer. Only what the API returns: no unread marks, no replies, no
 * invented statuses. A request just sent from the contact form (`?sent=NUMBER`) rises
 * in (6px, 250ms).
 */
export function SupportInbox({ sent }: { sent: string | null }) {
  const { user } = useUser();
  const t = useT();
  const headingId = useId();
  const [filter, setFilter] = useState<Filter>("ALL");
  const query = useQuery({
    queryKey: ["support", user?.id],
    queryFn: ({ signal }) => endpoint("support.list", { signal }),
    enabled: Boolean(user),
  });
  const requests = query.data?.requests ?? [];
  const present = FILTERS.filter(
    (f) => f.value === "ALL" || requests.some((r) => r.status === f.value),
  );
  const active = present.some((f) => f.value === filter) ? filter : "ALL";
  const visible = active === "ALL" ? requests : requests.filter((r) => r.status === active);

  let body;
  if (query.isPending) {
    body = (
      <div className="grid gap-px py-2">
        <Skeleton className="h-16 rounded-none" />
        <Skeleton className="h-16 rounded-none" />
        <Skeleton className="h-16 rounded-none" />
      </div>
    );
  } else if (query.isError) {
    body = (
      <div className="py-6">
        <ErrorState title={t("supportHistory.error")} onRetry={() => void query.refetch()} />
      </div>
    );
  } else if (requests.length === 0) {
    body = (
      <div className="grid justify-items-start gap-1 py-6">
        <p className="text-lg font-medium">{t("supportHistory.empty")}</p>
        <p className="text-ink-muted">{t("supportHistory.emptyHint")}</p>
        <p className="mt-3 text-xs text-ink-muted">{t("inbox.demoNote")}</p>
      </div>
    );
  } else {
    body = (
      <>
        {present.length > 2 && (
          <div
            role="group"
            aria-label={t("inbox.filter.label")}
            className="flex flex-wrap gap-x-1 border-b border-line"
          >
            {present.map((f, index) => {
              const count =
                f.value === "ALL"
                  ? requests.length
                  : requests.filter((r) => r.status === f.value).length;
              const on = active === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    "relative -mb-px h-10 px-2 text-sm transition-colors duration-(--motion-fast) first:pl-0",
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
                    on ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {t(f.label)} <span className="text-ink-muted tabular-nums">{count}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute right-2 bottom-0 h-0.5 origin-left bg-vermilion",
                      index === 0 ? "left-0" : "left-2",
                      "transition-[scale,opacity] duration-220 ease-page motion-reduce:transition-none",
                      on ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0",
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}
        <ul key={active} data-st-fade={active === "ALL" ? undefined : ""}>
          {visible.map((r) => (
            <Conversation key={r.id} request={r} isNew={r.number === sent} />
          ))}
        </ul>
      </>
    );
  }

  return (
    <section aria-labelledby={headingId} className="pt-8 md:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink pb-3">
        <h2 id={headingId} className="flex items-baseline gap-2 text-base font-medium">
          {t("inbox.title")}
          {requests.length > 0 && (
            <span className="text-ink-muted tabular-nums">
              {String(requests.length).padStart(2, "0")}
            </span>
          )}
        </h2>
        <Link href={routes.support()} className={squareButton("ink")}>
          <span aria-hidden>+</span>
          {t("accountIntro.newMessage")}
        </Link>
      </div>
      {body}
      {requests.length > 0 && <p className="pt-4 text-xs text-ink-muted">{t("inbox.demoNote")}</p>}
    </section>
  );
}

/** One request: a row that opens in place to the message and the shop's answer. */
function Conversation({ request: r, isNew }: { request: SupportRequest; isNew: boolean }) {
  const t = useT();
  const format = useFormat();
  const [open, setOpen] = useState(isNew);
  const panelId = useId();
  const latest = r.answer ?? r.message;
  const latestAt = r.answeredAt ?? r.createdAt;

  return (
    <li data-st-new={isNew ? "" : undefined} className="border-b border-line">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className={cn(
            "group grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-1 py-4 text-left",
            "transition-colors duration-180 ease-page hover:bg-ink/[0.025] sm:grid-cols-[minmax(0,1fr)_8rem_9rem_auto] sm:items-center",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
          )}
        >
          <span className="grid min-w-0 gap-0.5">
            <span className="font-medium">{t(`supportTopic.${r.topic}`)}</span>
            <span className="line-clamp-2 text-sm text-ink-muted sm:line-clamp-1">
              {r.answer && <span className="text-ink">Shelfwise: </span>}
              {latest}
            </span>
          </span>
          <span className="col-start-1 text-sm text-ink-muted tabular-nums sm:col-start-auto">
            <time dateTime={latestAt}>{format.date(latestAt)}</time>
          </span>
          <span className="col-start-1 inline-flex items-center gap-2 text-sm whitespace-nowrap sm:col-start-auto">
            <span aria-hidden className={cn("size-2 shrink-0", STATUS[r.status].dot)} />
            {t(STATUS[r.status].label)}
          </span>
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className={cn(
              "col-start-2 row-start-1 size-4 text-ink-muted transition-[translate,rotate,color] duration-180 ease-page group-hover:text-ink motion-reduce:transition-none sm:col-start-auto sm:row-start-auto",
              open ? "rotate-90" : "group-hover:translate-x-[3px]",
            )}
          >
            <path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </h3>
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr] duration-320" : "grid-rows-[0fr] duration-250",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-[opacity,translate] ease-page motion-reduce:transition-none",
            open
              ? "translate-y-0 opacity-100 delay-50 duration-220"
              : "-translate-y-1.5 opacity-0 duration-120",
          )}
        >
          <div className="grid max-w-3xl gap-4 pb-5 text-sm">
            <div className="grid gap-1.5">
              <p className="flex flex-wrap gap-x-3 text-xs text-ink-muted">
                <span>{t("inbox.you")}</span>
                <time dateTime={r.createdAt}>{format.dateTime(r.createdAt)}</time>
                <span className="font-mono">{r.number}</span>
                {r.orderNumber && (
                  <Link
                    href={routes.accountOrder(r.orderNumber)}
                    className="font-mono text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                  >
                    {r.orderNumber}
                  </Link>
                )}
                {r.attachmentCount > 0 && (
                  <span>
                    {t(r.attachmentCount === 1 ? "inbox.images.one" : "inbox.images.other", {
                      count: r.attachmentCount,
                    })}
                  </span>
                )}
              </p>
              <p className="whitespace-pre-line">{r.message}</p>
            </div>
            {r.answer ? (
              <div className="grid gap-1.5 border-l border-ink pl-4">
                <p className="flex flex-wrap gap-x-3 text-xs text-ink-muted">
                  <span className="font-medium text-ink">Shelfwise</span>
                  {r.answeredAt && (
                    <time dateTime={r.answeredAt}>{format.dateTime(r.answeredAt)}</time>
                  )}
                </p>
                <p className="whitespace-pre-line">{r.answer}</p>
              </div>
            ) : (
              <p className="text-ink-muted">{t("inbox.noAnswer")}</p>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
