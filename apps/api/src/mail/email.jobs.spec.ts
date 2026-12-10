import { UnrecoverableError } from "bullmq";

import type { AppConfig } from "../config/config.module.js";
import { EmailJobs } from "./email.jobs.js";
import { orderIdOf } from "./email-job-payload.js";
import type { MailMessage, MailTransport } from "./mail-transport.js";

const message: MailMessage = {
  to: "a@example.test",
  subject: "S",
  html: "H",
  text: "T",
  idempotencyKey: "k",
};

const setup = () => {
  const sent: MailMessage[] = [];
  const transport = {
    name: "test",
    send: (m: MailMessage) => {
      sent.push(m);
      return Promise.resolve();
    },
  } as MailTransport;
  return { jobs: new EmailJobs({ env: {} } as AppConfig, transport), sent };
};

describe("EmailJobs", () => {
  it("sends what the registered composer builds for the job", async () => {
    const { jobs, sent } = setup();
    jobs.register("order-confirmation", (d) =>
      Promise.resolve({ ...message, subject: orderIdOf(d) }),
    );
    expect(await jobs.run({ name: "order-confirmation", data: { orderId: "o-1" } })).toBe("sent");
    expect(sent.map((m) => m.subject)).toEqual(["o-1"]);
  });

  it("sends nothing when the composer says there is nothing to send", async () => {
    const { jobs, sent } = setup();
    jobs.register("order-confirmation", () => Promise.resolve(null));
    expect(await jobs.run({ name: "order-confirmation", data: { orderId: "o-1" } })).toBe(
      "skipped: nothing to send",
    );
    expect(sent).toEqual([]);
  });

  it("keeps a job without a template as failed, never retrying it blindly", async () => {
    const { jobs } = setup();
    await expect(
      jobs.run({ name: "admin-capture-stuck", data: { orderId: "o-1" } }),
    ).rejects.toBeInstanceOf(UnrecoverableError);
  });

  it("lets a send failure through, so BullMQ retries with backoff", async () => {
    const { jobs } = setup();
    Object.assign(jobs, {
      transport: { name: "t", send: () => Promise.reject(new Error("SMTP down")) },
    });
    jobs.register("order-confirmation", () => Promise.resolve(message));
    const error = await jobs
      .run({ name: "order-confirmation", data: { orderId: "o-1" } })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(UnrecoverableError);
  });

  it("refuses two composers for one email", () => {
    const { jobs } = setup();
    jobs.register("order-confirmation", () => Promise.resolve(null));
    expect(() => jobs.register("order-confirmation", () => Promise.resolve(null))).toThrow(
      "registered twice",
    );
  });
});
