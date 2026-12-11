"use client";

import { useGenreName } from "./use-genre-name";

/** `<GenreName slug="mystery" name="Mystery & Crime" />` for server components. */
export function GenreName({ slug, name }: { slug: string; name: string }) {
  return <>{useGenreName()(slug, name)}</>;
}
