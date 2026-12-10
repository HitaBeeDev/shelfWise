import { setup } from "./bookshelf.fixture.js";

describe("bookshelf (database) · reading goals", () => {
  const { api, path, year, shelf } = setup();

  it("reading goals per year: set, change, remove", async () => {
    await api().post(`${path}/goals`).send({ year, target: 24 }).expect(204);
    await api()
      .post(`${path}/goals`)
      .send({ year: year - 1, target: 12 })
      .expect(204);
    await api().post(`${path}/goals`).send({ year, target: 30 }).expect(204);
    await api().post(`${path}/goals`).send({ year, target: 0 }).expect(400);
    expect((await shelf()).goals).toEqual([
      { year, target: 30 },
      { year: year - 1, target: 12 },
    ]);
    await api()
      .post(`${path}/goals`)
      .send({ year: year - 1, target: null })
      .expect(204);
    expect((await shelf()).goals).toEqual([{ year, target: 30 }]);
  });
});
