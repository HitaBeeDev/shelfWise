import { berlinToday } from "../src/modules/products/collections/collection-dates.js";
import { setup } from "./collections.fixture.js";

describe("collections and homepage shelves (database) · visibility", () => {
  const fixture = setup();
  const { create, tag, api, adminId, books } = fixture;

  it("shows a collection only inside its dates (Berlin days, both ends included)", async () => {
    const { id } = await create({
      slug: `season-${tag}`,
      kind: "SEASONAL",
      startsOn: "2030-12-01",
      endsOn: "2030-12-31",
    });
    const slugs = async (day: string) => (await fixture.service.live(day)).items.map((c) => c.slug);
    expect(await slugs("2030-11-30")).not.toContain(`season-${tag}`);
    expect(await slugs("2030-12-01")).toContain(`season-${tag}`);
    expect(await slugs("2030-12-31")).toContain(`season-${tag}`);
    expect(await slugs("2031-01-01")).not.toContain(`season-${tag}`);
    await expect(fixture.service.get(`season-${tag}`, "2031-01-01")).rejects.toThrow(
      "No collection",
    );

    fixture.signedIn = null;
    await api().get(`/api/v1/collections/season-${tag}`).expect(404); // not yet, today
    fixture.signedIn = { id: adminId, role: "ADMIN" };
    const admin = await api().get(`/api/v1/admin/collections/${id}`).expect(200);
    expect(admin.body).toMatchObject({ live: false, startsOn: "2030-12-01", endsOn: "2030-12-31" });
    expect(berlinToday(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("books.list: awardWinner keeps wins (not nominations), sort=added puts the newest first", async () => {
    fixture.signedIn = null;
    const res = await api()
      .get(`/api/v1/books?genre=col-${tag}&awardWinner=true&limit=100`)
      .expect(200);
    expect((res.body as { items: { slug: string }[] }).items.map((b) => b.slug).sort()).toEqual(
      [books[0]!.slug, books[2]!.slug].sort(),
    );
    const added = await api()
      .get(`/api/v1/books?genre=col-${tag}&sort=added&limit=100`)
      .expect(200);
    expect((added.body as { items: { slug: string }[] }).items.map((b) => b.slug)).toEqual([
      books[2]!.slug,
      books[1]!.slug,
      books[0]!.slug,
    ]);
  });
});
