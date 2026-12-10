import { savedAddressSchema } from "@shelfwise/shared";

import { setup } from "./saved-addresses.fixture.js";

describe("saved addresses (database) · default address", () => {
  const { add, home, api, path, list } = setup();

  it("★ the first is the default; one default at a time; deleting it hands it on", async () => {
    const first = await add({ ...home, label: "Home" });
    expect(first).toMatchObject({ isDefault: true, label: "Home" });
    const office = await add({ ...home, line1: "Büroweg 5", label: "Office" });
    expect(office.isDefault).toBe(false);

    const made = savedAddressSchema.parse(
      (await api().patch(`${path}/${office.id}`).send({ isDefault: true }).expect(200)).body,
    );
    expect(made.isDefault).toBe(true);
    let { addresses } = await list();
    expect(addresses.map((a) => [a.label, a.isDefault])).toEqual([
      ["Office", true],
      ["Home", false],
    ]);

    await add({ ...home, line1: "Neu 1", isDefault: true });
    expect((await list()).addresses.filter((a) => a.isDefault)).toHaveLength(1);

    // Deleting the default: the newest remaining one takes over.
    const current = (await list()).addresses[0]!;
    await api().delete(`${path}/${current.id}`).expect(204);
    ({ addresses } = await list());
    expect(addresses.filter((a) => a.isDefault).map((a) => a.label)).toEqual(["Office"]);
  });

  it("two tabs adding at once still end with one default", async () => {
    await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        api()
          .post(path)
          .send({ ...home, line1: `Tab ${i}` }),
      ),
    );
    const { addresses } = await list();
    expect(addresses).toHaveLength(4);
    expect(addresses.filter((a) => a.isDefault)).toHaveLength(1);
  });
});
