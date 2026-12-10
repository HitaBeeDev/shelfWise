import type { PersonalShelves } from "@shelfwise/shared";
import request from "supertest";

export function personalShelvesRequests(
  api: () => ReturnType<typeof request>,
  book: Record<string, string>,
) {
  const shelves = async (viewed: string[] = []) => {
    const res = await api()
      .get("/api/v1/personal/shelves")
      .query(viewed.length ? { viewed: viewed.join(",") } : {})
      .expect(200);
    return res.body as PersonalShelves;
  };
  /** kind → [fixture key, reason] of each book, fixture books only. */
  const summary = (body: PersonalShelves) => {
    const keyOf = new Map(Object.entries(book).map(([k, id]) => [id, k]));
    return Object.fromEntries(
      body.shelves.map((s) => [
        s.kind,
        s.books.flatMap((b) => (keyOf.has(b.book.id) ? [[keyOf.get(b.book.id), b.reason]] : [])),
      ]),
    );
  };

  return { shelves, summary };
}
