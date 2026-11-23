import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { savedAddressesSchema, savedAddressSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Saved addresses (CHECKLIST 25.7): per account, at most 10, exactly one default,
 * no duplicates, gone with the account.
 */
describe("saved addresses (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const [reader, other] = [randomUUID(), randomUUID()];
  const path = "/api/v1/account/addresses";
  const home = {
    fullName: "Ada Lovelace",
    line1: "Torstraße 1",
    postalCode: "10119",
    city: "Berlin",
    country: "DE",
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.createMany({
      data: [
        { id: reader, email: `addr-${tag}@example.test`, name: "Ada" },
        { id: other, email: `addr-${tag}-2@example.test`, name: "O" },
      ],
    });
  }, 60_000);

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { id: { in: [reader, other] } } });
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });
  afterEach(() => prisma.savedAddress.deleteMany({ where: { userId: { in: [reader, other] } } }));

  const api = () => request(app.getHttpServer());
  const list = async () => savedAddressesSchema.parse((await api().get(path).expect(200)).body);
  const add = async (body: object) =>
    savedAddressSchema.parse((await api().post(path).send(body).expect(201)).body);

  it("signed-in only, private, validated like a shipping address", async () => {
    signedIn = null;
    await api().get(path).expect(401);
    signedIn = reader;
    await api()
      .post(path)
      .send({ ...home, country: "FR" })
      .expect(400);
    await api()
      .post(path)
      .send({ ...home, postalCode: "" })
      .expect(400);
    const saved = await add(home);
    signedIn = other;
    expect((await list()).addresses).toEqual([]);
    await api().patch(`${path}/${saved.id}`).send({ city: "X" }).expect(404);
    await api().delete(`${path}/${saved.id}`).expect(204);
    signedIn = reader;
    expect((await list()).addresses).toHaveLength(1);
  });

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

  it("gone with the account", async () => {
    signedIn = other;
    await add(home);
    await prisma.user.delete({ where: { id: other } });
    expect(await prisma.savedAddress.count({ where: { userId: other } })).toBe(0);
    await prisma.user.create({
      data: { id: other, email: `addr-${tag}-2@example.test`, name: "O" },
    });
  });
});
