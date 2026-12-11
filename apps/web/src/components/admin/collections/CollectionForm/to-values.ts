import { type AdminCollection, type CollectionFormValues } from "@shelfwise/shared";

export function toValues(c: AdminCollection): CollectionFormValues {
  return {
    kind: c.kind,
    title: c.title,
    slug: c.slug,
    description: c.description ?? "",
    startsOn: c.startsOn ?? "",
    endsOn: c.endsOn ?? "",
    books: c.books.map((b) => ({ productId: b.book.id, note: b.note ?? "" })),
  };
}
