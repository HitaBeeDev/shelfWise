import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { hash } from "@node-rs/argon2";
import { authResponseSchema, COOKIES, meSchema } from "@shelfwise/shared";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EMAIL_TAKEN, WRONG_CREDENTIALS } from "../src/modules/auth/auth.service.js";
import { ADMINS_ONLY, SESSION_EXPIRED, SIGN_IN } from "../src/modules/auth/contract-auth.guard.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { type AccountEmailJob, EmailQueue } from "../src/queues/email.queue.js";

/**
 * ★ Email + password auth against Postgres and Redis (CHECKLIST 10.1 / 18): register,
 * login, the rotating refresh cookie, logout, logout everywhere, email verification, and
 * every route's contract `auth` level enforced by ContractAuthGuard. The cookie travels
 * the way a browser sends it: only what the API set, back to the auth path.
 */
describe("auth (database, Redis)", () => {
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

  it("★ registers, signs in at once, and sets the refresh cookie the right way", async () => {
    const res = await register("new").expect(201);
    const body = authResponseSchema.parse(res.body);
    expect(body.user).toMatchObject({
      email: email("new"),
      name: "Test Reader",
      role: "CUSTOMER",
      emailVerified: false,
    });

    const cookie = setCookie(res)!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Max-Age=604800/); // 7 days
    expect(cookie).not.toMatch(/Domain=/); // host-only, on the API's own domain
    expect(cookie).not.toMatch(/Secure/); // http locally; Secure in production
    expect(JSON.stringify(res.body)).not.toContain(cookie.split(";")[0]!.split("=")[1]!);

    const profile = meSchema.parse((await me(body.accessToken).expect(200)).body);
    expect(profile).toMatchObject({ hasPassword: true, googleLinked: false, emailVerified: false });

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: email("new") } });
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
    expect(verificationJobs.some((j) => j.userId === stored.id)).toBe(true);
  });

  it("refuses a second account for the same email, however it's typed", async () => {
    await register("twice").expect(201);
    const res = await register("twice", { email: `  AUTH-TWICE-${tag}@Example.COM ` }).expect(409);
    expect((res.body as { message: string }).message).toBe(EMAIL_TAKEN);
  });

  it("★ logs in; a wrong password and an unknown email get the same answer", async () => {
    await register("login").expect(201);
    authResponseSchema.parse((await login("login").expect(200)).body);
    const wrong = await login("login", "not the password").expect(401);
    const unknown = await login("nobody").expect(401);
    expect((wrong.body as { message: string }).message).toBe(WRONG_CREDENTIALS);
    expect((unknown.body as { message: string }).message).toBe(WRONG_CREDENTIALS);
    expect(setCookie(wrong)).toBeUndefined();
  });

  it("a Google-only account (no password) can't log in with one", async () => {
    await prisma.user.create({ data: { email: email("google"), name: "G", passwordHash: null } });
    await login("google", "anything at all").expect(401);
  });

  it("logs in the seeded way too (argon2id hashes made elsewhere)", async () => {
    await prisma.user.create({
      data: { email: email("seeded"), name: "S", passwordHash: await hash(password) },
    });
    await login("seeded").expect(200);
  });

  it("★ refresh rotates the cookie and returns a new access token; the old cookie works only within the grace window", async () => {
    const first = await register("refresh").expect(201);
    const second = await refresh(cookieOf(first)).expect(200);
    const body = authResponseSchema.parse(second.body);
    expect(cookieOf(second)).not.toBe(cookieOf(first));
    await me(body.accessToken).expect(200);

    // Another tab with the previous cookie, a moment later: the same new cookie back.
    const otherTab = await refresh(cookieOf(first)).expect(200);
    expect(cookieOf(otherTab)).toBe(cookieOf(second));
  });

  it("★ refresh without a valid cookie is 401 and clears the cookie", async () => {
    const none = await refresh().expect(401);
    expect(setCookie(none)).toMatch(/Expires=Thu, 01 Jan 1970/);
    const garbage = await refresh(`${COOKIES.refresh}=garbage`).expect(401);
    expect(setCookie(garbage)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it("logout ends the session and clears the cookie", async () => {
    const res = await register("logout").expect(201);
    const out = await api().post("/api/v1/auth/logout").set("Cookie", cookieOf(res)).expect(204);
    expect(setCookie(out)).toMatch(/Expires=Thu, 01 Jan 1970/);
    await refresh(cookieOf(res)).expect(401);
    await api().post("/api/v1/auth/logout").expect(204); // signed out already: still 204
  });

  it("★ log out everywhere ends every session of the user", async () => {
    const phone = await register("everywhere").expect(201);
    const laptop = await login("everywhere").expect(200);
    const { accessToken } = authResponseSchema.parse(laptop.body);
    await api()
      .post("/api/v1/auth/logout-all")
      .set("Authorization", `Bearer ${accessToken}`)
      .expect(204);
    await refresh(cookieOf(phone)).expect(401);
    await refresh(cookieOf(laptop)).expect(401);
  });

  it("a deleted account's refresh cookie stops working", async () => {
    const res = await register("deleted").expect(201);
    await prisma.user.delete({ where: { email: email("deleted") } });
    await refresh(cookieOf(res)).expect(401);
  });

  it("★ verifies the email from the link once; a used or unknown link is a 400", async () => {
    const res = await register("verify").expect(201);
    const { accessToken, user } = authResponseSchema.parse(res.body);
    const job = verificationJobs.findLast((j) => j.userId === user.id)!;

    await api().post("/api/v1/auth/verify-email").send({ token: job.token }).expect(204);
    expect(meSchema.parse((await me(accessToken).expect(200)).body).emailVerified).toBe(true);
    await api().post("/api/v1/auth/verify-email").send({ token: job.token }).expect(400);
    await api()
      .post("/api/v1/auth/verify-email")
      .send({ token: "x".repeat(43) })
      .expect(400);
  });

  it("resend: a new link replaces the old one; nothing for a verified address", async () => {
    const res = await register("resend").expect(201);
    const { accessToken, user } = authResponseSchema.parse(res.body);
    const old = verificationJobs.findLast((j) => j.userId === user.id)!;
    const resend = () =>
      api()
        .post("/api/v1/auth/resend-verification")
        .set("Authorization", `Bearer ${accessToken}`)
        .expect(204);

    await resend();
    const fresh = verificationJobs.findLast((j) => j.userId === user.id)!;
    expect(fresh.token).not.toBe(old.token);
    await api().post("/api/v1/auth/verify-email").send({ token: old.token }).expect(400);
    await api().post("/api/v1/auth/verify-email").send({ token: fresh.token }).expect(204);

    const before = verificationJobs.length;
    await resend();
    expect(verificationJobs).toHaveLength(before);
  });

  it("★ enforces every route's contract auth level", async () => {
    const customer = authResponseSchema.parse((await register("levels").expect(201)).body);
    const admin = await prisma.user.create({
      data: {
        email: email("admin"),
        name: "Admin",
        role: "ADMIN",
        passwordHash: await hash(password),
      },
    });
    const adminToken = authResponseSchema.parse(
      (await login("admin").expect(200)).body,
    ).accessToken;
    const adminRoute = () => api().get(`/api/v1/admin/books/${randomUUID()}`);

    // user: none → 401, an invalid token → 401 (the client refreshes), a valid one → 200
    expect((await me().expect(401)).body).toMatchObject({ message: SIGN_IN });
    expect((await me("not.a.token").expect(401)).body).toMatchObject({ message: SESSION_EXPIRED });
    // admin: none → 401, a customer → 403, an admin → past the guard (unknown id: 404)
    await adminRoute().expect(401);
    const forbidden = await adminRoute()
      .set("Authorization", `Bearer ${customer.accessToken}`)
      .expect(403);
    expect((forbidden.body as { message: string }).message).toBe(ADMINS_ONLY);
    await adminRoute().set("Authorization", `Bearer ${adminToken}`).expect(404);
    // optional (cart): a guest is fine, an invalid token is not
    await api().get("/api/v1/cart").expect(200);
    await api().get("/api/v1/cart").set("Authorization", "Bearer nope").expect(401);
    // public: an invalid token is ignored
    await api().get("/api/v1/genres").set("Authorization", "Bearer nope").expect(200);
    // a signed-in customer's own orders
    await api()
      .get("/api/v1/orders")
      .set("Authorization", `Bearer ${customer.accessToken}`)
      .expect(200);
    expect(admin.role).toBe("ADMIN");
  });
});
