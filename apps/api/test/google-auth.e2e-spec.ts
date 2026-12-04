import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { hash } from "@node-rs/argon2";
import { COOKIES } from "@shelfwise/shared";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { GoogleOAuth, type GoogleProfile } from "../src/modules/auth/google-oauth.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

/**
 * ★ "Continue with Google" end to end against Postgres and Redis (CHECKLIST 10.2), with
 * Google itself stubbed (GoogleOAuth.profile): the state cookie, the callback's checks,
 * and which account a Google profile signs in to, links or creates.
 */
describe("Google sign-in (database, Redis)", () => {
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
  async function roundTrip(as: GoogleProfile) {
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

  it("starts at Google with a state, kept in a short-lived httpOnly cookie", async () => {
    const res = await api().get("/api/v1/auth/google").expect(302);
    const to = new URL(res.headers.location as string);
    expect(to.origin).toBe("https://accounts.google.com");
    const set = cookie(res, "sw_google")!;
    expect(set).toContain(to.searchParams.get("state")!);
    expect(set).toMatch(/HttpOnly/i);
    expect(set).toMatch(/Path=\/api\/v1\/auth\/google/);
  });

  it("creates a verified, password-less account and signs it in", async () => {
    const res = await roundTrip(google("new"));
    expect(res.headers.location).toBe(`${web}/account`);
    expect(cookie(res, COOKIES.refresh)).toBeDefined();
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: email("new") },
      select: { emailVerifiedAt: true, passwordHash: true, name: true, accounts: true },
    });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(user.passwordHash).toBeNull();
    expect(user.name).toBe("Ada Reader");
    expect(user.accounts).toHaveLength(1);
  });

  it("finds the account again by Google's id, even with a new address", async () => {
    await roundTrip(google("again"));
    const res = await roundTrip(google("again", { email: email("again-renamed") }));
    expect(res.headers.location).toBe(`${web}/account`);
    expect(await prisma.user.count({ where: { email: email("again-renamed") } })).toBe(0);
  });

  it("links a verified password account with the same address", async () => {
    await prisma.user.create({
      data: {
        email: email("verified"),
        name: "Has Password",
        passwordHash: await hash("correct horse battery staple"),
        emailVerifiedAt: new Date(),
      },
    });
    const res = await roundTrip(google("verified"));
    expect(res.headers.location).toBe(`${web}/account`);
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: email("verified") },
      select: { accounts: true, passwordHash: true },
    });
    expect(user.accounts).toHaveLength(1);
    expect(user.passwordHash).not.toBeNull();
  });

  it("won't link an account whose address isn't confirmed, nor trust an unverified Google address", async () => {
    await prisma.user.create({
      data: { email: email("unconfirmed"), name: "Not Yet", passwordHash: "x" },
    });
    const link = await roundTrip(google("unconfirmed"));
    expect(link.headers.location).toBe(`${web}/auth/signin?error=google-link`);
    expect(cookie(link, COOKIES.refresh)).toBeUndefined();

    const unverified = await roundTrip(google("unverified", { emailVerified: false }));
    expect(unverified.headers.location).toBe(`${web}/auth/signin?error=google-unverified`);
    expect(await prisma.user.count({ where: { email: email("unverified") } })).toBe(0);
  });

  it("refuses a callback whose state doesn't match this browser's", async () => {
    profile = google("forged");
    const start = await api().get("/api/v1/auth/google").expect(302);
    const res = await api()
      .get("/api/v1/auth/google/callback?code=one-time&state=someone-elses")
      .set("Cookie", cookie(start, "sw_google")!.split(";")[0]!)
      .expect(302);
    expect(res.headers.location).toBe(`${web}/auth/signin?error=google`);
    expect(await prisma.user.count({ where: { email: email("forged") } })).toBe(0);
  });

  it("goes back to sign-in quietly when the reader cancels at Google", async () => {
    const res = await api().get("/api/v1/auth/google/callback?error=access_denied").expect(302);
    expect(res.headers.location).toBe(`${web}/auth/signin`);
  });
});
