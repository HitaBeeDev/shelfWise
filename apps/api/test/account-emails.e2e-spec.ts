import { EmailQueue } from "../src/queues/email.queue.js";
import { EMAIL_JOBS } from "../src/queues/email-job.js";
import { accountEmailJobId } from "../src/queues/email-job-options.js";
import { setup } from "./account-emails.fixture.js";

describe("account emails (Redis, Mailpit) · token delivery", () => {
  const fixture = setup();
  const { userWith, token, inAnHour, mailTo } = fixture;

  it("★ sends the verification link with the token, then removes the job (and token) from Redis", async () => {
    const { id, email } = await userWith();
    const t = token();
    await fixture.app
      .get(EmailQueue)
      .enqueueAccountEmail(EMAIL_JOBS.verifyEmail, { userId: id, token: t, expiresAt: inAnHour() });

    const mail = await mailTo(email);
    expect(mail?.Subject).toBe("Confirm your email address");
    expect(mail!.HTML).toContain(`http://localhost:3000/auth/verify-email?token=${t}`);
    // Sent: the job and its token are gone from Redis.
    let job = await fixture.raw.getJob(accountEmailJobId(EMAIL_JOBS.verifyEmail, t));
    for (let i = 0; i < 20 && job; i++) {
      await new Promise((r) => setTimeout(r, 100));
      job = await fixture.raw.getJob(accountEmailJobId(EMAIL_JOBS.verifyEmail, t));
    }
    expect(job).toBeUndefined();
  });

  it("★ sends the password-reset link", async () => {
    const { id, email } = await userWith(true);
    const t = token();
    await fixture.app.get(EmailQueue).enqueueAccountEmail(EMAIL_JOBS.passwordReset, {
      userId: id,
      token: t,
      expiresAt: inAnHour(),
    });
    const mail = await mailTo(email);
    expect(mail?.Subject).toBe("Reset your Shelfwise password");
    expect(mail!.Text).toContain(`http://localhost:3000/auth/reset-password?token=${t}`);
  });
});
