import { hash } from "@node-rs/argon2";
import { authResponseSchema, meSchema } from "@shelfwise/shared";

import { EMAIL_TAKEN, WRONG_CREDENTIALS } from "../src/modules/auth/auth.service.js";
import { setup } from "./auth.fixture.js";

describe("auth (database, Redis) · credentials", () => {
  const fixture = setup();
  const { register, email, setCookie, me, verificationJobs, tag, login, password } = fixture;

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

    const stored = await fixture.prisma.user.findUniqueOrThrow({ where: { email: email("new") } });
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
    await fixture.prisma.user.create({
      data: { email: email("google"), name: "G", passwordHash: null },
    });
    await login("google", "anything at all").expect(401);
  });

  it("logs in the seeded way too (argon2id hashes made elsewhere)", async () => {
    await fixture.prisma.user.create({
      data: { email: email("seeded"), name: "S", passwordHash: await hash(password) },
    });
    await login("seeded").expect(200);
  });
});
