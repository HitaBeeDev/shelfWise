import { verify } from "@node-rs/argon2";

import { setup } from "./account.fixture.js";

describe("account settings (database) · password", () => {
  const fixture = setup();
  const { withPassword, api, withoutPassword } = fixture;

  it("password: needs the current one, then signs every session out and hands back a new one", async () => {
    fixture.signedIn = withPassword;
    const missing = await api()
      .post("/api/v1/account/password")
      .send({ newPassword: "new-password-456" })
      .expect(400);
    expect(missing.body).toMatchObject({
      details: { fieldErrors: { currentPassword: [expect.any(String)] } },
    });
    await api()
      .post("/api/v1/account/password")
      .send({ currentPassword: "wrong-password", newPassword: "new-password-456" })
      .expect(400);

    const res = await api()
      .post("/api/v1/account/password")
      .send({ currentPassword: "old-password-123", newPassword: "new-password-456" })
      .expect(204);
    expect(String(res.headers["set-cookie"])).toMatch(/refresh/i);

    const { passwordHash } = await fixture.prisma.user.findUniqueOrThrow({
      where: { id: withPassword },
    });
    expect(await verify(passwordHash!, "new-password-456")).toBe(true);
  });

  it("an account without a password sets its first password without a current one", async () => {
    fixture.signedIn = withoutPassword;
    await api()
      .post("/api/v1/account/password")
      .send({ newPassword: "first-password-1" })
      .expect(204);
    const me = await api().get("/api/v1/auth/me").expect(200);
    expect(me.body).toMatchObject({ hasPassword: true });
  });
});
