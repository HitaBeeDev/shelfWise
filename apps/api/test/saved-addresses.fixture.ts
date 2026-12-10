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

export function setup() {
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

  return {
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    api,
    path,
    reader,
    home,
    add,
    other,
    list,
    get prisma() {
      return prisma;
    },
    tag,
  };
}
