import { hash } from "@node-rs/argon2";
import { COOKIES } from "@shelfwise/shared";

import { setup } from "./google-auth.fixture.js";

describe("Google sign-in (database, Redis) · account linking", () => {
  const fixture = setup();
  const { roundTrip, google, web, cookie, email } = fixture;

  it("creates a verified, password-less account and signs it in", async () => {
    const res = await roundTrip(google("new"));
    expect(res.headers.location).toBe(`${web}/account`);
    expect(cookie(res, COOKIES.refresh)).toBeDefined();
    const user = await fixture.prisma.user.findUniqueOrThrow({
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
    expect(await fixture.prisma.user.count({ where: { email: email("again-renamed") } })).toBe(0);
  });

  it("links a verified password account with the same address", async () => {
    await fixture.prisma.user.create({
      data: {
        email: email("verified"),
        name: "Has Password",
        passwordHash: await hash("correct horse battery staple"),
        emailVerifiedAt: new Date(),
      },
    });
    const res = await roundTrip(google("verified"));
    expect(res.headers.location).toBe(`${web}/account`);
    const user = await fixture.prisma.user.findUniqueOrThrow({
      where: { email: email("verified") },
      select: { accounts: true, passwordHash: true },
    });
    expect(user.accounts).toHaveLength(1);
    expect(user.passwordHash).not.toBeNull();
  });

  it("won't link an account whose address isn't confirmed, nor trust an unverified Google address", async () => {
    await fixture.prisma.user.create({
      data: { email: email("unconfirmed"), name: "Not Yet", passwordHash: "x" },
    });
    const link = await roundTrip(google("unconfirmed"));
    expect(link.headers.location).toBe(`${web}/auth/signin?error=google-link`);
    expect(cookie(link, COOKIES.refresh)).toBeUndefined();

    const unverified = await roundTrip(google("unverified", { emailVerified: false }));
    expect(unverified.headers.location).toBe(`${web}/auth/signin?error=google-unverified`);
    expect(await fixture.prisma.user.count({ where: { email: email("unverified") } })).toBe(0);
  });
});
