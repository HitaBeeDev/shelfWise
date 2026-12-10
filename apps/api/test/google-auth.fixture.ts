import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import type { GoogleProfile } from "../src/modules/auth/google-id-token.js";
import { GoogleOAuth } from "../src/modules/auth/google-oauth.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let profile: GoogleProfile;
  const tag = randomUUID().slice(0, 8);
  const email = (name: string) => `google-${name}-${tag}@example.com`;
  const web = loadConfig().env.WEB_ORIGIN[0]!;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    const google = app.get(GoogleOAuth);
    vi.spyOn(google, "enabled", "get").mockReturnValue(true);
    vi.spyOn(google, "profile").mockImplementation(() => Promise.resolve(profile));
  }, 60_000);

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { email: { endsWith: `-${tag}@example.com` } } });
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const cookies = (res: Response) =>
    [res.headers["set-cookie"] ?? []].flat<(string | string[])[]>();
  const cookie = (res: Response, name: string) =>
    cookies(res).find((c) => c.startsWith(`${name}=`) && !c.startsWith(`${name}=;`));

  /** The whole round trip: start, then come back from Google with the right state. */
  async function roundTrip(as: GoogleProfile): Promise<Response> {
    profile = as;
    const start = await api().get("/api/v1/auth/google").expect(302);
    const state = new URL(start.headers.location as string).searchParams.get("state")!;
    const attempt = cookie(start, "sw_google")!.split(";")[0]!;
    return api()
      .get(`/api/v1/auth/google/callback?code=one-time&state=${state}`)
      .set("Cookie", attempt)
      .expect(302);
  }

  const google = (name: string, overrides: Partial<GoogleProfile> = {}): GoogleProfile => ({
    sub: `sub-${name}-${tag}`,
    email: email(name),
    emailVerified: true,
    name: "Ada Reader",
    ...overrides,
  });

  return {
    roundTrip,
    google,
    web,
    cookie,
    get prisma() {
      return prisma;
    },
    email,
    api,
    get profile() {
      return profile;
    },
    set profile(value: typeof profile) {
      profile = value;
    },
  };
}
