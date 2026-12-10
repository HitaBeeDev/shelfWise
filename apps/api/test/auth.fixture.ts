import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { COOKIES } from "@shelfwise/shared";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { type AccountEmailJob } from "../src/queues/email-job.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = (name: string) => `auth-${name}-${tag}@example.com`;
  const password = "correct horse battery staple";
  const verificationJobs: AccountEmailJob[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    // The email itself is tested in account-emails.e2e; here: what gets queued.
    vi.spyOn(app.get(EmailQueue), "enqueueAccountEmail").mockImplementation((_, job) => {
      verificationJobs.push(job);
      return Promise.resolve();
    });
  }, 60_000);

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { email: { endsWith: `-${tag}@example.com` } } });
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  /** The refresh cookie's `Set-Cookie` line, if the response set or cleared it. */
  const setCookie = (res: Response) =>
    [res.headers["set-cookie"] ?? []]
      .flat<(string | string[])[]>()
      .find((c) => c.startsWith(`${COOKIES.refresh}=`));
  /** `name=value` to send back, as the browser would. */
  const cookieOf = (res: Response) => setCookie(res)!.split(";")[0]!;

  const register = (name: string, body: object = {}) =>
    api()
      .post("/api/v1/auth/register")
      .send({ email: email(name), password, name: "Test Reader", ...body });
  const login = (name: string, pw = password) =>
    api()
      .post("/api/v1/auth/login")
      .send({ email: email(name), password: pw });
  const refresh = (cookie?: string) => {
    const req = api().post("/api/v1/auth/refresh");
    return cookie ? req.set("Cookie", cookie) : req;
  };
  const me = (token?: string) => {
    const req = api().get("/api/v1/auth/me");
    return token ? req.set("Authorization", `Bearer ${token}`) : req;
  };

  return {
    register,
    email,
    setCookie,
    me,
    get prisma() {
      return prisma;
    },
    verificationJobs,
    tag,
    login,
    password,
    refresh,
    cookieOf,
    api,
  };
}
