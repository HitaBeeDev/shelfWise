import { randomUUID } from "node:crypto";

import { setup } from "./personal-shelves.fixture.js";

describe("personal shelves (database) · interests", () => {
  const fixture = setup();
  const { api, newcomer, genreId, parentGenreId, shelves } = fixture;

  it("interests: signed in only, replace the list, unknown genres are a field error", async () => {
    await api().get("/api/v1/account/interests").expect(401);

    fixture.signedIn = newcomer;
    expect((await api().get("/api/v1/account/interests").expect(200)).body).toEqual({
      genreIds: [],
    });
    const bad = await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [randomUUID()] })
      .expect(400);
    expect((bad.body as { details: { fieldErrors: Record<string, string[]> } }).details).toEqual({
      fieldErrors: { genreIds: ["Unknown genre in the list."] },
    });
    await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [genreId, genreId] })
      .expect(400);

    const saved = await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [parentGenreId] })
      .expect(200);
    expect(saved.body).toEqual({ genreIds: [parentGenreId] });
  });

  it("with only interests, picked-for-you is the chosen genre's books (sub-genres too)", async () => {
    fixture.signedIn = newcomer;
    await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [parentGenreId] })
      .expect(200);
    const body = await shelves();
    expect(body.shelves.map((s) => s.kind)).toEqual(["PICKED_FOR_YOU"]);
    expect(body.shelves[0]!.books.every((b) => b.reason.type === "interest")).toBe(true);
    expect(body.shelves[0]!.books[0]!.reason).toEqual({ type: "interest", genre: "PS parent" });
    // One edition per work: book 2 shows once.
    const works = body.shelves[0]!.books.map((b) => b.book.workId);
    expect(new Set(works).size).toBe(works.length);

    await api().patch("/api/v1/account/interests").send({ genreIds: [] }).expect(200);
    expect(await shelves()).toEqual({ shelves: [] });
  });
});
