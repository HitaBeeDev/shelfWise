import { randomUUID } from "node:crypto";

import { EmailJobs } from "../src/mail/email.jobs.js";
import { EMAIL_JOBS } from "../src/queues/email-job.js";
import { setup } from "./account-emails.fixture.js";

describe("account emails (Redis, Mailpit) · expired or used links", () => {
  const fixture = setup();
  const { userWith, token, inAnHour, mailTo } = fixture;

  it("sends nothing that couldn't work: expired link, confirmed address, deleted account", async () => {
    const jobs = fixture.app.get(EmailJobs);
    const run = (name: string, data: object) =>
      jobs.run({ name, data: data as { userId: string; token: string; expiresAt: string } });
    const fresh = await userWith();
    const past = new Date(Date.now() - 1_000).toISOString();
    expect(
      await run(EMAIL_JOBS.passwordReset, { userId: fresh.id, token: token(), expiresAt: past }),
    ).toBe("skipped: nothing to send");
    const verified = await userWith(true);
    expect(
      await run(EMAIL_JOBS.verifyEmail, {
        userId: verified.id,
        token: token(),
        expiresAt: inAnHour(),
      }),
    ).toBe("skipped: nothing to send");
    expect(
      await run(EMAIL_JOBS.verifyEmail, {
        userId: randomUUID(),
        token: token(),
        expiresAt: inAnHour(),
      }),
    ).toBe("skipped: nothing to send");
    expect(await mailTo(fresh.email, 500)).toBeNull();
    expect(await mailTo(verified.email, 500)).toBeNull();
  });
});
