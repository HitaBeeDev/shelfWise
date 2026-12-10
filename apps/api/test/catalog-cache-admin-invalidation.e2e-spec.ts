import { cacheTags } from "@shelfwise/shared";

import { AdminAuthorsService } from "../src/modules/admin/catalog/admin-authors.service.js";
import { AdminBooksService } from "../src/modules/admin/catalog/admin-books.service.js";
import { setup } from "./catalog-cache.fixture.js";

describe("catalog cache (database, Redis) · admin invalidation", () => {
  const fixture = setup(12);
  const { api, slug, a, authorId, tag, b, invalidate } = fixture;

  it("★ renaming an author (admin) refreshes the cached pages of their books", async () => {
    await api()
      .get(`/api/v1/books/${slug(a)}`)
      .expect(200);
    await fixture.app.get(AdminAuthorsService).updateAuthor(authorId, { name: `New Name ${tag}` });
    const fresh = (
      await api()
        .get(`/api/v1/books/${slug(a)}`)
        .expect(200)
    ).body as {
      authorNames: string;
      authors: { author: { name: string } }[];
    };
    expect(fresh.authorNames).toBe(`New Name ${tag}`);
    expect(fresh.authors.map((x) => x.author.name)).toEqual([`New Name ${tag}`]);
  });

  it("★ deactivating a book (admin) drops its page, its list entries and its genre count", async () => {
    /** Our genre's active-book count, from the (cached) tree; it's a top-level genre. */
    const genreCount = async () => {
      const tree = (await api().get("/api/v1/genres").expect(200)).body as {
        slug: string;
        bookCount: number;
      }[];
      return tree.find((g) => g.slug === `cache-${tag}`)?.bookCount;
    };
    const q = { genre: `cache-${tag}` };
    await api()
      .get(`/api/v1/books/${slug(b)}`)
      .expect(200); // cached
    const listed = (await api().get("/api/v1/books").query(q).expect(200)).body as {
      items: { slug: string }[];
    };
    expect(listed.items.map((i) => i.slug)).toContain(slug(b));
    await invalidate(cacheTags.genres);
    expect(await genreCount()).toBe(2); // now cached

    await fixture.app.get(AdminBooksService).deactivateBook(b);

    await api()
      .get(`/api/v1/books/${slug(b)}`)
      .expect(404);
    const after = (await api().get("/api/v1/books").query(q).expect(200)).body as typeof listed;
    expect(after.items.map((i) => i.slug)).not.toContain(slug(b));
    expect(await genreCount()).toBe(1);
  });
});
