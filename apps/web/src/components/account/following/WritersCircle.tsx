"use client";

import type { CSSProperties } from "react";

import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client";

import { CircleProfiles } from "./CircleProfiles";
import { Discovery } from "./Discovery";
import { useCircle } from "./use-circle";
import type { WriterCard } from "./writers";

/**
 * ★ Account → Following, "Behind the words." (CHECKLIST 25.5): the Writers' Circle.
 *
 * Nobody followed yet: an asymmetric spread, a compact midnight panel ("YOUR CIRCLE",
 * "GOOD STORIES / have voices.", what following means) beside the writers' directory
 * (search and a few of the writers with the most books in the shop), so the page always
 * has something to do. Once the first writer is followed the spread recomposes: the
 * reader's circle leads (profiles, directory or list as it grows) and the directory
 * follows as "Find more writers", with the note on emails under the circle.
 *
 * Everything is the account's one Following query (useCircle), shared with the author
 * pages and the overview; follows and unfollows are optimistic with rollback.
 */
export function WritersCircle({ starters }: { starters: Promise<WriterCard[] | null> }) {
  const t = useT();
  const { list, items } = useCircle();

  if (list.isPending) return <CircleSkeleton />;
  if (list.isError) {
    return (
      <div className="pt-6">
        <ErrorState
          error={list.error}
          title={t("following.error")}
          onRetry={() => void list.refetch()}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div
        key="empty"
        data-ed-section=""
        style={{ "--d": 0 } as CSSProperties}
        className="grid gap-6 pt-5 lg:grid-cols-[minmax(0,37fr)_minmax(0,63fr)] lg:gap-8 lg:pt-6"
      >
        <CirclePanel />
        <Discovery starters={starters} title={t("circle.discover")} />
      </div>
    );
  }

  return (
    <div key="circle" data-wl-in="" className="grid gap-10 pt-5 lg:pt-6">
      <div className="grid gap-3">
        <CircleProfiles items={items} />
        <p className="max-w-3xl text-xs leading-relaxed text-ink-muted">{t("circle.email")}</p>
      </div>
      <Discovery starters={starters} title={t("circle.discoverMore")} columns={2} />
    </div>
  );
}

/** The midnight panel of an empty circle: type only, and what following really means. */
function CirclePanel() {
  const t = useT();
  return (
    <section
      aria-labelledby="circle-panel-title"
      className="grid content-between gap-8 self-start bg-[#202940] p-6 text-[#f3f0e7] sm:p-8"
    >
      <div className="grid gap-4">
        <p className="text-[0.6875rem] font-semibold tracking-[0.1em] text-lime uppercase">
          {t("circle.panel.kicker")}
        </p>
        <h2
          id="circle-panel-title"
          className="text-[clamp(2.25rem,1.6rem+2vw,3.25rem)] leading-[0.88] tracking-[-0.045em]"
        >
          <span className="block font-black uppercase">{t("circle.panel.line1")}</span>
          <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t("circle.panel.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </h2>
        <p className="max-w-xs text-base leading-snug text-[#f3f0e7]/85">
          {t("circle.panel.text")}
        </p>
      </div>
      <p className="border-t border-[#f3f0e7]/20 pt-4 text-xs leading-relaxed text-[#f3f0e7]/70">
        {t("circle.email")}
      </p>
    </section>
  );
}

function CircleSkeleton() {
  return (
    <div
      aria-hidden
      className="grid gap-6 pt-5 lg:grid-cols-[minmax(0,37fr)_minmax(0,63fr)] lg:gap-8 lg:pt-6"
    >
      <Skeleton className="h-80 w-full rounded-none" />
      <div className="grid content-start gap-3">
        <Skeleton className="h-11 w-full rounded-none" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}
