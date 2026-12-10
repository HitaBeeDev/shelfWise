import { randomUUID } from "node:crypto";

import { authorDetailSchema } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./authors.fixture.js";

describe("GET /authors/:slug (database) · author details", () => {
  const fixture = setup();
  const { key, authorId, ids } = fixture;

  it("returns the author with active books in any role, newest first", async () => {
    const response = await request(fixture.app.getHttpServer())
      .get(`/api/v1/authors/${key}`)
      .expect(200);
    const author = authorDetailSchema.parse(response.body);
    expect(author).toMatchObject({ id: authorId, slug: key, name: "Test Author", bio: "Bio" });
    expect(author.books.map((b) => b.id)).toEqual([ids.newer, ids.soldOut, ids.older]);
  });

  it("★ returns the Commons portrait with its credit, and none for a malformed one (CHECKLIST 25.5)", async () => {
    const photo = {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/T.jpg/500px-T.jpg",
      width: 400,
      height: 500,
      credit: "Jane Doe",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:T.jpg",
    };
    const withPhoto = randomUUID();
    const broken = randomUUID();
    await fixture.prisma.author.createMany({
      data: [
        { id: withPhoto, slug: `${key}-photo`, name: "Pictured", photo },
        // A non-Commons URL (or any shape the schema no longer accepts) shows no photo.
        {
          id: broken,
          slug: `${key}-broken`,
          name: "Broken",
          photo: { ...photo, url: "https://evil.example/x.jpg" },
        },
      ],
    });
    try {
      const get = async (slug: string) =>
        authorDetailSchema.parse(
          (await request(fixture.app.getHttpServer()).get(`/api/v1/authors/${slug}`).expect(200))
            .body,
        );
      expect((await get(`${key}-photo`)).photo).toEqual(photo);
      expect((await get(`${key}-broken`)).photo).toBeNull();
      expect((await get(key)).photo).toBeNull();
    } finally {
      await fixture.prisma.author.deleteMany({ where: { id: { in: [withPhoto, broken] } } });
    }
  });

  it("404s for an unknown author", async () => {
    await request(fixture.app.getHttpServer()).get("/api/v1/authors/missing-author").expect(404);
  });
});
