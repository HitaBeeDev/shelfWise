import { randomUUID } from "node:crypto";

type Body = Record<string, unknown>;

import { setup } from "./collections.fixture.js";

describe("collections and homepage shelves (database) · validation", () => {
  const fixture = setup();
  const { create, tag, api, input, books } = fixture;

  it("refuses bad input with field errors", async () => {
    await create({ slug: `taken-${tag}` });
    const fields = async (body: Body, status: number) =>
      Object.keys(
        (
          (await api().post("/api/v1/admin/collections").send(body).expect(status)).body as {
            details: { fieldErrors: Record<string, string[]> };
          }
        ).details.fieldErrors,
      );
    expect(await fields(input({ slug: `taken-${tag}` }), 409)).toEqual(["slug"]);
    expect(
      await fields(input({ slug: `x-${tag}`, startsOn: "2030-02-01", endsOn: "2030-01-01" }), 400),
    ).toEqual(["endsOn"]);
    expect(
      await fields(
        input({
          slug: `y-${tag}`,
          books: [
            { productId: books[0]!.id, note: "" },
            { productId: books[0]!.id, note: "" },
          ],
        }),
        400,
      ),
    ).toEqual(["books"]);
    expect(
      await fields(
        input({ slug: `z-${tag}`, books: [{ productId: randomUUID(), note: "" }] }),
        400,
      ),
    ).toEqual(["books"]);
    expect(await fields(input({ slug: "Not A Slug" }), 400)).toEqual(["slug"]);
  });

  it("the database refuses what the API never writes", async () => {
    const bad = [
      { slug: `db-${tag}-1`, title: "" },
      { slug: `DB ${tag}`, title: "T" },
      {
        slug: `db-${tag}-2`,
        title: "T",
        startsOn: new Date("2030-02-01"),
        endsOn: new Date("2030-01-01"),
      },
    ];
    for (const data of bad) {
      await expect(
        fixture.prisma.collection.create({ data: { kind: "BOOK_CLUB", ...data } }),
      ).rejects.toThrow();
    }
  });
});
