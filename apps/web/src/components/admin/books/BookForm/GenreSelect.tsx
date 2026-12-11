"use client";

import { useQuery } from "@tanstack/react-query";
import type { ComponentProps } from "react";

import { Select } from "@/components/ui/Select";
import { endpoint } from "@/lib/api/endpoint";
import { genreKeys } from "@/lib/query-keys/catalog-keys";

/**
 * The genre dropdown. Its options load after the form has its values, and a native
 * <select> can't show a value it has no option for yet: connected too early, it showed
 * "Choose a genre" on every edit page. So until the options exist, a disabled stand-in
 * that isn't connected to the form; the real one connects once they do, and React Hook
 * Form gives it the stored genre then.
 */
export function GenreSelect({
  ref,
  name,
  onChange,
  onBlur,
  ...props
}: ComponentProps<typeof Select>) {
  const genres = useQuery({
    queryKey: genreKeys.all,
    queryFn: ({ signal }) => endpoint("genres.tree", { signal }),
  });
  if (!genres.data) {
    return (
      <Select {...props} disabled aria-busy={genres.isPending}>
        <option value="">
          {genres.isError ? "Couldn't load the genres. Reload the page." : "Loading genres…"}
        </option>
      </Select>
    );
  }
  return (
    <Select {...props} ref={ref} name={name} onChange={onChange} onBlur={onBlur}>
      <option value="">Choose a genre</option>
      {genres.data.map((parent) =>
        parent.children.length > 0 ? (
          <optgroup key={parent.id} label={parent.name}>
            <option value={parent.id}>{parent.name} (all)</option>
            {parent.children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </optgroup>
        ) : (
          <option key={parent.id} value={parent.id}>
            {parent.name}
          </option>
        ),
      )}
    </Select>
  );
}
