"use client";

import type { GenreTree } from "@shelfwise/shared";

import { useGenreName } from "@/i18n/client/use-genre-name";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";

import { InterestChip } from "./InterestChip";

interface GenreInterestsProps {
  parent: GenreTree[number];
  chosen: Set<string>;
  full: boolean;
  onToggle: (genreId: string) => void;
}

/** Picking a top-level genre covers its sub-genres. */
export function GenreInterests({ parent, chosen, full, onToggle }: GenreInterestsProps) {
  const t = useT();
  const lang = useLang();
  const genreName = useGenreName();
  const parentName = genreName(parent.slug, parent.name);
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm text-ink">{parentName}</legend>
      <div className="flex flex-wrap gap-2">
        <InterestChip
          // "All fiction"; German nouns keep their capital ("Alles aus Belletristik").
          label={t("interests.all", {
            genre: lang === "en" ? parentName.toLowerCase() : parentName,
          })}
          on={chosen.has(parent.id)}
          disabled={!chosen.has(parent.id) && full}
          onToggle={() => onToggle(parent.id)}
        />
        {parent.children.map((child) => (
          <InterestChip
            key={child.id}
            label={genreName(child.slug, child.name)}
            on={chosen.has(child.id)}
            disabled={!chosen.has(child.id) && full}
            onToggle={() => onToggle(child.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}
