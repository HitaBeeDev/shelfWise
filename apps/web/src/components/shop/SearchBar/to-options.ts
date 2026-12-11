import { type SearchSuggestResponse } from "@shelfwise/shared";

import { routes } from "@/lib/routes";

import { Option } from "./SearchBar.types";

export function toOptions(q: string, data: SearchSuggestResponse | undefined): Option[] {
  const books: Option[] = (data?.books ?? []).map((b) => ({
    kind: "book",
    id: `book-${b.id}`,
    label: b.title,
    detail: b.authorNames,
    href: routes.book(b.slug),
    coverId: b.coverId,
    coverUrl: b.coverUrl,
    genreSlug: b.genre.slug,
    genreName: b.genre.name,
    priceCents: b.priceCents,
  }));
  const authors: Option[] = (data?.authors ?? []).map((a) => ({
    kind: "author",
    id: `author-${a.id}`,
    label: a.name,
    href: routes.author(a.slug),
  }));
  const genres: Option[] = (data?.genres ?? []).map((g) => ({
    kind: "genre",
    id: `genre-${g.id}`,
    label: g.name,
    href: routes.genre(g.slug),
  }));
  return [
    ...books,
    ...authors,
    ...genres,
    { kind: "search", id: "search", label: q, href: routes.search(q) },
  ];
}
