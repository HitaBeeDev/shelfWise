"use client";

import { INTERESTS_MAX } from "@shelfwise/shared";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import { GenreInterests } from "./interests/GenreInterests";
import { useInterests } from "./interests/use-interests";

/** Interests fill "Picked for you" on their own until the reader has bought or rated a book. */
export function InterestsForm({ userId }: { userId: string }) {
  const t = useT();
  const localize = useLocalizeMessage();
  const { tree, saved, draft, setDraft, save } = useInterests(userId);

  if (tree.isPending || saved.isPending) {
    return (
      <SkeletonGroup label={t("interests.loading")} className="grid gap-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-16 w-full" />
      </SkeletonGroup>
    );
  }
  if (tree.isError || saved.isError) {
    return (
      <ErrorState
        error={tree.error ?? saved.error}
        title={t("interests.error")}
        onRetry={() => void Promise.all([tree.refetch(), saved.refetch()])}
      />
    );
  }

  const picked = draft ?? saved.data.genreIds;
  const chosen = new Set(picked);
  const dirty = draft !== null && draft.join() !== saved.data.genreIds.join();

  return (
    <form
      className="grid gap-4"
      aria-label={t("interests.label")}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(picked);
      }}
    >
      {tree.data.map((parent) => (
        <GenreInterests
          key={parent.id}
          parent={parent}
          chosen={chosen}
          full={picked.length >= INTERESTS_MAX}
          onToggle={(id) =>
            setDraft(chosen.has(id) ? picked.filter((x) => x !== id) : [...picked, id])
          }
        />
      ))}
      <p className="text-sm text-ink-muted" aria-live="polite">
        {picked.length === 0
          ? t("interests.none")
          : t("interests.count", { count: picked.length, max: INTERESTS_MAX })}
      </p>
      {save.isError && (
        <p role="alert" className="text-sm text-danger">
          {localize(save.error.message)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!dirty || save.isPending}
          aria-busy={save.isPending || undefined}
          className={squareButton("ink")}
        >
          {t("interests.save")}
        </button>
        {dirty && (
          <button type="button" onClick={() => setDraft(null)} className={squareButton("quiet")}>
            {t("interests.undo")}
          </button>
        )}
      </div>
    </form>
  );
}
