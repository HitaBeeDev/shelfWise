"use client";

import { delayStyle } from "@/components/account/edition/motion/delayStyle";
import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";

import { CirclePanel } from "./circle/CirclePanel";
import { CircleProfiles } from "./circle/CircleProfiles";
import { CircleSkeleton } from "./circle/CircleSkeleton";
import type { WriterCard } from "./data/writer.types";
import { Discovery } from "./discovery/Discovery";
import { useCircle } from "./use-circle";

/**
 * An empty circle still shows the writers' directory, so the page always has something to
 * do. Everything reads the one Following query shared with the author pages.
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
        style={delayStyle(0)}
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
