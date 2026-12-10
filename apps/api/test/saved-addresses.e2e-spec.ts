import { savedAddressSchema } from "@shelfwise/shared";

import { setup } from "./saved-addresses.fixture.js";

describe("saved addresses (database) · access and validation", () => {
  const fixture = setup();
  const { api, path, reader, home, add, other, list, tag } = fixture;

  it("signed-in only, private, validated like a shipping address", async () => {
    fixture.signedIn = null;
    await api().get(path).expect(401);
    fixture.signedIn = reader;
    await api()
      .post(path)
      .send({ ...home, country: "FR" })
      .expect(400);
    await api()
      .post(path)
      .send({ ...home, postalCode: "" })
      .expect(400);
    const saved = await add(home);
    fixture.signedIn = other;
    expect((await list()).addresses).toEqual([]);
    await api().patch(`${path}/${saved.id}`).send({ city: "X" }).expect(404);
    await api().delete(`${path}/${saved.id}`).expect(204);
    fixture.signedIn = reader;
    expect((await list()).addresses).toHaveLength(1);
  });

  it("★ the same address isn't saved twice; labels and fields change; limit of 10", async () => {
    const saved = await add(home);
    const again = await add({ ...home, fullName: " ADA lovelace ", label: "Home" });
    expect(again.id).toBe(saved.id);
    expect(again.label).toBe("Home"); // filled in, since it had none
    expect((await list()).addresses).toHaveLength(1);

    const changed = savedAddressSchema.parse(
      (
        await api()
          .patch(`${path}/${saved.id}`)
          .send({ label: "", line2: "Hinterhaus", city: "Potsdam" })
          .expect(200)
      ).body,
    );
    expect(changed).toMatchObject({ label: null, line2: "Hinterhaus", city: "Potsdam" });
    // A change that doesn't name the country keeps it.
    const vienna = await add({
      ...home,
      line1: "Ring 1",
      city: "Wien",
      postalCode: "1010",
      country: "AT",
    });
    const renamed = savedAddressSchema.parse(
      (await api().patch(`${path}/${vienna.id}`).send({ label: "Wien" }).expect(200)).body,
    );
    expect(renamed.country).toBe("AT");
    await api().delete(`${path}/${vienna.id}`).expect(204);
    await api().patch(`${path}/${saved.id}`).send({}).expect(400);
    await api().patch(`${path}/${saved.id}`).send({ isDefault: false }).expect(400);

    for (let i = 0; i < 9; i++) await add({ ...home, line1: `Weg ${i}` });
    await api()
      .post(path)
      .send({ ...home, line1: "One too many" })
      .expect(409);
    // A duplicate still works at the limit: nothing new is stored.
    const { id: _id, label: _label, isDefault: _default, ...sameAgain } = changed;
    await api().post(path).send(sameAgain).expect(201);
  });

  it("gone with the account", async () => {
    fixture.signedIn = other;
    await add(home);
    await fixture.prisma.user.delete({ where: { id: other } });
    expect(await fixture.prisma.savedAddress.count({ where: { userId: other } })).toBe(0);
    await fixture.prisma.user.create({
      data: { id: other, email: `addr-${tag}-2@example.test`, name: "O" },
    });
  });
});
