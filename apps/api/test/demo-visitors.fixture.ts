import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { hash } from "@node-rs/argon2";
import { type AuthResponse, COOKIES, DEMO_ACCOUNTS } from "@shelfwise/shared";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { DemoVisitors } from "../src/modules/demo/demo-visitors.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

export interface Visitor {
  id: string;
  cookie: string;
  auth: AuthResponse;
  get: (path: string) => request.Test;
  send: (method: "post" | "patch" | "delete", path: string, body?: object) => request.Test;
}

const cookieOf = (res: Response) =>
  [res.headers["set-cookie"] ?? []]
    .flat<(string | string[])[]>()
    .find((c) => c.startsWith(`${COOKIES.refresh}=`))!
    .split(";")[0]!;

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const visitorIds: string[] = [];
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    const { email, name, password } = DEMO_ACCOUNTS.guest;
    const passwordHash = await hash(password);
    await prisma.user.upsert({
      where: { email },
      create: { email, name, passwordHash, emailVerifiedAt: new Date() },
      update: { passwordHash },
      select: { id: true },
    });
  }, 60_000);

  afterAll(async () => {
    for (const id of visitorIds) await app.get(DemoVisitors).end(id);
    await app?.close();
  });

  async function visitor(res: Response): Promise<Visitor> {
    const auth = res.body as AuthResponse;
    visitorIds.push(auth.user.id);
    // after-sales.e2e-spec moves the carrier a week ahead for every open parcel.
    await prisma.shipment.updateMany({
      where: { deliveredAt: null, order: { userId: auth.user.id } },
      data: { shippedAt: new Date(Date.now() + 30 * 86_400_000) },
    });
    const bearer = `Bearer ${auth.accessToken}`;
    return {
      id: auth.user.id,
      cookie: cookieOf(res),
      auth,
      get: (path) => api().get(`/api/v1${path}`).set("Authorization", bearer),
      send: (method, path, body) => {
        const req = api()[method](`/api/v1${path}`).set("Authorization", bearer);
        return body ? req.send(body) : req;
      },
    };
  }
  const oneClick = async () => visitor(await api().post("/api/v1/auth/demo").expect(200));
  const withPassword = async () => {
    const { email, password } = DEMO_ACCOUNTS.guest;
    return visitor(await api().post("/api/v1/auth/login").send({ email, password }).expect(200));
  };

  return {
    api,
    oneClick,
    withPassword,
    get prisma() {
      return prisma;
    },
    get emails() {
      return app.get(EmailJobs);
    },
    get demo() {
      return app.get(DemoVisitors);
    },
  };
}
