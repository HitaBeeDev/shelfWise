import { ACCOUNT_EMAIL_OPTIONS, accountEmailJobId, emailJobId } from "./email-job-options.js";
import { embedJobId } from "./embeddings.queue.js";
import { captureJobId } from "./payments.queue.js";
import { QUEUE_DEFAULTS, QUEUES } from "./queues.js";
import { call, sourceFiles as files } from "./source-policy.fixture.js";

/*
 * Every producer must use backoff, keep failed jobs and set deterministic job ids.
 * Deliberate exceptions:
 * - check-stock has no job id: a fixed id would make BullMQ ignore every later check of
 *   the same books once one had completed.
 * - account emails are removed on failure too, because they carry a live token.
 */
const NO_JOB_ID: Record<string, string> = {
  "queues/inventory.queue.ts": "idempotent check; a fixed id would block later checks",
};

/** Every `.add(…)` / `.addBulk(…)` on a BullMQ queue (`this.bull` / `queue`). */
function jobAdds(code: string): string[] {
  return [...code.matchAll(/\b(?:bull|queue)\.(?:add|addBulk)\(/g)].map((m) =>
    call(code, m.index + m[0].length - 1),
  );
}

describe("job policy", () => {
  it("★ every queue retries with exponential backoff and keeps failed jobs", () => {
    for (const name of Object.values(QUEUES)) {
      expect(QUEUE_DEFAULTS[name].attempts, name).toBeGreaterThan(1);
      expect(QUEUE_DEFAULTS[name].backoff, name).toMatchObject({ type: "exponential" });
      expect(QUEUE_DEFAULTS[name].removeOnFail, name).toBe(false);
    }
  });

  it("★ every job is added with a deterministic id, except the listed ones", () => {
    const adds = files.flatMap(({ file, code }) => jobAdds(code).map((text) => ({ file, text })));
    expect(adds.length).toBeGreaterThanOrEqual(6);
    const missing = adds.filter(({ file, text }) => {
      if (/\bjobId\b/.test(text) || file in NO_JOB_ID) return false;
      // The email producer builds bulk options in inventory-email-batches.ts.
      return (
        file !== "queues/email.queue.ts" ||
        !/^\((?:backInStockEmails|newBookEmails|wishlistEmails)\(/.test(text)
      );
    });
    expect(missing.map((a) => `${a.file}: ${a.text.slice(0, 60)}`)).toEqual([]);
    for (const file of Object.keys(NO_JOB_ID)) {
      expect(
        adds.some((a) => a.file === file && !/\bjobId\b/.test(a.text)),
        file,
      ).toBe(true);
    }
  });

  it("builds the same id for the same work, a different one for different work", () => {
    expect(emailJobId("order-confirmation", "o-1")).toBe("email-order-confirmation-o-1");
    expect(emailJobId("order-confirmation", "o-1")).not.toBe(emailJobId("order-shipped", "o-1"));
    expect(captureJobId("o-1")).toBe("capture-o-1");
    expect(embedJobId("p-1", "a".repeat(64))).not.toBe(embedJobId("p-1", "b".repeat(64)));
    expect(accountEmailJobId("verify-email", "t-1")).toBe(accountEmailJobId("verify-email", "t-1"));
  });

  it("never uses ':' in a job id (BullMQ refuses custom ids with ':')", () => {
    for (const id of [
      emailJobId("order-confirmation", "o-1"),
      captureJobId("o-1"),
      embedJobId("p-1", "a".repeat(64)),
      accountEmailJobId("password-reset", "t-1"),
    ]) {
      expect(id).not.toContain(":");
    }
  });

  it("deletes a failed account email anyway: its token must not sit in Redis", () => {
    expect(ACCOUNT_EMAIL_OPTIONS.removeOnFail).toBe(true);
    expect(ACCOUNT_EMAIL_OPTIONS.backoff.type).toBe("exponential");
  });

  it("would catch a producer without a job id", () => {
    const [text] = jobAdds('await this.bull.add("x", { orderId })');
    expect(/\bjobId\b/.test(text!)).toBe(false);
    expect(
      jobAdds("await this.bull.addBulk(rows.map((r) => ({ opts: { jobId: r.id } })))"),
    ).toHaveLength(1);
  });
});
