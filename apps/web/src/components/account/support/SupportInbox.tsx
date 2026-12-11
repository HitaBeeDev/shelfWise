"use client";

import { useId } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { useInboxFilter } from "./filters/use-inbox-filter";
import { InboxList } from "./InboxList";
import { InboxState } from "./state/InboxState";
import { useSupportRequests } from "./use-support-requests";

/** Only what the API returns: no unread marks, no replies, no invented statuses. */
export function SupportInbox({ sent }: { sent: string | null }) {
  const t = useT();
  const headingId = useId();
  const query = useSupportRequests();
  const requests = query.data?.requests ?? [];
  const { present, active, visible, setFilter } = useInboxFilter(requests);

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
      <InboxState
        pending={query.isPending}
        failed={query.isError}
        empty={requests.length === 0}
        onRetry={() => void query.refetch()}
      >
        <InboxList
          requests={requests}
          present={present}
          active={active}
          visible={visible}
          onFilter={setFilter}
          sent={sent}
        />
      </InboxState>
      {requests.length > 0 && <p className="pt-4 text-xs text-ink-muted">{t("inbox.demoNote")}</p>}
    </section>
  );
}
