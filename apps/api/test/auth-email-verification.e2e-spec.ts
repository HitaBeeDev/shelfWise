import { authResponseSchema, meSchema } from "@shelfwise/shared";

import { setup } from "./auth.fixture.js";

describe("auth (database, Redis) · email verification", () => {
  const { register, verificationJobs, api, me } = setup();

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
});
