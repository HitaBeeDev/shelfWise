"use client";

import { INTERESTS_MAX } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useGenreName, useLang, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { genreKeys, personalKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const CHIP = cn(
  "border border-line px-2.5 py-1 text-sm text-ink-muted transition-colors duration-(--motion-fast) ease-page",
  "hover:border-ink hover:text-ink",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
  "aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

/**
 * ★ Settings → Your interests (CHECKLIST 25.2): the genres a reader likes, as toggle
 * chips grouped by top-level genre. Picking a top-level genre covers its sub-genres.
 * They shape "Picked for you" on the homepage, and fill it on their own until the
 * reader has bought or rated a book.
 */
export function InterestsForm({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const genreName = useGenreName();
  const lang = useLang();
  const localize = useLocalizeMessage();
  const tree = useQuery({
    queryKey: genreKeys.all,
    queryFn: ({ signal }) => endpoint("genres.tree", { signal }),
  });
  const saved = useQuery({
    queryKey: personalKeys.interests(userId),
    queryFn: ({ signal }) => endpoint("account.interests", { signal }),
  });
  // Local edits until saved; null means "same as saved".
  const [draft, setDraft] = useState<string[] | null>(null);
  const save = useMutation({
    mutationFn: (genreIds: string[]) => endpoint("account.updateInterests", { body: { genreIds } }),
    onSuccess: (data) => {
      queryClient.setQueryData(personalKeys.interests(userId), data);
      // The homepage shelves change with them.
      void queryClient.invalidateQueries({ queryKey: [...personalKeys.all, "shelves"] });
      setDraft(null);
      toast({ title: t("interests.saved"), variant: "success" });
    },
  });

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
  const full = picked.length >= INTERESTS_MAX;
  const dirty = draft !== null && draft.join() !== saved.data.genreIds.join();
  const toggle = (id: string) =>
    setDraft(chosen.has(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const chip = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={chosen.has(id)}
      disabled={!chosen.has(id) && full}
      onClick={() => toggle(id)}
      className={CHIP}
    >
      {label}
    </button>
  );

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
        <fieldset key={parent.id} className="grid gap-2">
          <legend className="mb-1.5 text-sm text-ink">{genreName(parent.slug, parent.name)}</legend>
          <div className="flex flex-wrap gap-2">
            {chip(
              parent.id,
              // "All fiction"; German nouns keep their capital ("Alles aus Belletristik").
              t("interests.all", {
                genre:
                  lang === "en"
                    ? genreName(parent.slug, parent.name).toLowerCase()
                    : genreName(parent.slug, parent.name),
              }),
            )}
            {parent.children.map((child) => chip(child.id, genreName(child.slug, child.name)))}
          </div>
        </fieldset>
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
