import { ACCOUNT_EMAIL_OPTIONS, accountEmailJobId, EMAIL_JOBS } from "./email.queue.js";

/** ★ An account email carries a live token: it must not linger or leak (CHECKLIST 10.1). */
describe("account email jobs", () => {
  const token = "tok_9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

  it("never put the token in the job id, and one token is one job", () => {
    const id = accountEmailJobId(EMAIL_JOBS.passwordReset, token);
    expect(id).not.toContain(token);
    expect(id).not.toContain(token.slice(4, 20));
    expect(id).toBe(accountEmailJobId(EMAIL_JOBS.passwordReset, token));
    expect(id).not.toBe(accountEmailJobId(EMAIL_JOBS.passwordReset, `${token}x`));
    expect(id).not.toMatch(/:/); // BullMQ forbids ":" in custom ids
  });

  it("are deleted from Redis once sent or finally failed", () => {
    expect(ACCOUNT_EMAIL_OPTIONS).toMatchObject({ removeOnComplete: true, removeOnFail: true });
  });

  it("stop retrying inside the 30-minute reset link", () => {
    const { attempts, backoff } = ACCOUNT_EMAIL_OPTIONS;
    const waiting = (2 ** (attempts - 1) - 1) * backoff.delay; // 1 + 2 + 4 min
    expect(waiting).toBeLessThan(30 * 60_000);
  });
});
