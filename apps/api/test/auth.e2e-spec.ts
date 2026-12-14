import { hash } from "@node-rs/argon2";
import { authResponseSchema, DEMO_ACCOUNTS } from "@shelfwise/shared";

import { WRONG_CREDENTIALS } from "../src/modules/auth/auth.service.js";
import { DemoVisitors } from "../src/modules/demo/demo-visitors.service.js";
import { setup } from "./auth.fixture.js";

describe("auth (database, Redis) · credentials", () => {
  const fixture = setup();
  const { email, setCookie, login, api } = fixture;
  const { email: demoEmail, name, password } = DEMO_ACCOUNTS.guest;

  beforeAll(async () => {
    const passwordHash = await hash(password);
    await fixture.prisma.user.upsert({
      where: { email: demoEmail },
      create: { email: demoEmail, name, passwordHash, emailVerifiedAt: new Date() },
      update: { passwordHash },
      select: { id: true },
    });
  });

  it("★ signs in the demo account and sets the refresh cookie the right way", async () => {
    const res = await login(`  ${demoEmail.toUpperCase()} `, password).expect(200);
    const body = authResponseSchema.parse(res.body);
    expect(body.user).toMatchObject({ email: demoEmail, role: "CUSTOMER", demo: true });

    const cookie = setCookie(res)!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Max-Age=604800/); // 7 days
    expect(cookie).not.toMatch(/Domain=/); // host-only, on the API's own domain
    expect(cookie).not.toMatch(/Secure/); // http locally; Secure in production
    expect(JSON.stringify(res.body)).not.toContain(cookie.split(";")[0]!.split("=")[1]!);
    await fixture.app.get(DemoVisitors).end(body.user.id);
  });

  it("★ refuses every other account, even with its right password", async () => {
    const other = "correct horse battery staple";
    const passwordHash = await hash(other);
    for (const role of ["CUSTOMER", "ADMIN"] as const) {
      await fixture.prisma.user.create({
        data: { email: email(role.toLowerCase()), name: "O", role, passwordHash },
      });
      const res = await login(email(role.toLowerCase()), other).expect(401);
      expect((res.body as { message: string }).message).toBe(WRONG_CREDENTIALS);
      expect(setCookie(res)).toBeUndefined();
    }
    await login(demoEmail, "not the password").expect(401);
  });

  it("★ has no way to register, use Google, or confirm or recover an account", async () => {
    const body = { email: email("new"), password: "long enough", name: "X", token: "x".repeat(43) };
    for (const path of ["register", "verify-email", "forgot-password", "reset-password"]) {
      await api().post(`/api/v1/auth/${path}`).send(body).expect(404);
    }
    await api().get("/api/v1/auth/google").expect(404);
    expect(await fixture.prisma.user.count({ where: { email: email("new") } })).toBe(0);
  });
});
