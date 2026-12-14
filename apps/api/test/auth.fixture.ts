import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { COOKIES } from "@shelfwise/shared";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { AuthSessions } from "../src/modules/auth/auth-sessions.js";
import { USER_SELECT } from "../src/modules/auth/auth-user.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = (name: string) => `auth-${name}-${tag}@example.com`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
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

  /** A visitor's row with a live session; nobody can register one through the API. */
  const signedInUser = async (name: string) => {
    const user = await prisma.user.create({
      data: {
        email: email(name),
        name: "Test Reader",
        demoExpiresAt: new Date(Date.now() + 3_600_000),
      },
      select: USER_SELECT,
    });
    return signInAgain(user.id);
  };
  const signInAgain = async (id: string) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id }, select: USER_SELECT });
    const { body, refreshToken } = await app.get(AuthSessions).signIn(user);
    return { ...body, cookie: `${COOKIES.refresh}=${refreshToken}` };
  };
  const login = (address: string, password: string) =>
    api().post("/api/v1/auth/login").send({ email: address, password });
  const refresh = (cookie?: string) => {
    const req = api().post("/api/v1/auth/refresh");
    return cookie ? req.set("Cookie", cookie) : req;
  };
  const me = (token?: string) => {
    const req = api().get("/api/v1/auth/me");
    return token ? req.set("Authorization", `Bearer ${token}`) : req;
  };

  return {
    signedInUser,
    signInAgain,
    email,
    setCookie,
    me,
    get prisma() {
      return prisma;
    },
    login,
    refresh,
    cookieOf,
    api,
    get app() {
      return app;
    },
  };
}
