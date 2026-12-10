import { randomUUID } from "node:crypto";

import type { PersonalShelves } from "@shelfwise/shared";

import { setup } from "./dismissals.fixture.js";

describe("not interested (database) · work visibility", () => {
  const fixture = setup();
  const { api, en, reader, picked, works, de, count, other, third } = fixture;

  it("signed-in only, and unknown books are a 404", async () => {
    fixture.signedIn = null;
    await api().get("/api/v1/account/dismissed").expect(401);
    await api().post("/api/v1/account/dismissed").send({ productId: en }).expect(401);
    fixture.signedIn = reader;
    await api().post("/api/v1/account/dismissed").send({ productId: randomUUID() }).expect(404);
    await api().post("/api/v1/account/dismissed").send({ productId: "nope" }).expect(404);
  });

  it("hides the whole work, idempotently, and undo brings it back", async () => {
    expect(await picked()).toEqual([works[0], works[1], works[2]]);

    await api().post("/api/v1/account/dismissed").send({ productId: en }).expect(204);
    await api().post("/api/v1/account/dismissed").send({ productId: de }).expect(204); // same work
    expect(await count()).toBe(1);
    expect(await picked()).toEqual([works[1], works[2]]);

    await api().delete(`/api/v1/account/dismissed/${de}`).expect(204);
    await api().delete(`/api/v1/account/dismissed/${de}`).expect(204);
    expect(await count()).toBe(0);
    expect(await picked()).toEqual([works[0], works[1], works[2]]);
  });

  it("show them again clears every one", async () => {
    await api().post("/api/v1/account/dismissed").send({ productId: en }).expect(204);
    await api().post("/api/v1/account/dismissed").send({ productId: other }).expect(204);
    expect(await count()).toBe(2);
    await api().delete("/api/v1/account/dismissed").expect(204);
    expect(await count()).toBe(0);
  });

  it("a guest's hidden books (sent by the browser) are left off too", async () => {
    fixture.signedIn = null;
    const body = (
      await api()
        .get("/api/v1/personal/shelves")
        .query({ viewed: third, hidden: `${de},junk` })
        .expect(200)
    ).body as PersonalShelves;
    const suggested = body.shelves
      .filter((s) => s.kind !== "RECENTLY_VIEWED")
      .flatMap((s) => s.books.map((b) => b.book.workId));
    expect(suggested).not.toContain(works[0]);
  });
});
