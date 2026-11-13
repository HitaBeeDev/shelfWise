import { randomBytes, randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { accountEmailJobId, EMAIL_JOBS, EmailQueue } from "../src/queues/email.queue.js";
import { QUEUES } from "../src/queues/queues.js";

const MAILPIT = "http://localhost:8025/api/v1";

interface MailpitMessage {
  Subject: string;
  To: { Address: string }[];
  HTML: string;
  Text: string;
}

/**
 * ★ Verification and password-reset emails, all the way (CHECKLIST 15 / 10.1): a job on
 * the real `email` queue (as Phase 10's auth flows will queue it), the worker's
 * processor, SMTP into Mailpit. Needs Postgres, Redis and Mailpit.
 */
describe("account emails (Redis, Mailpit)", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let raw: Queue;
  const tag = randomUUID().slice(0, 8);
  const users: string[] = [];
  const addresses: string[] = [];
  const inAnHour = () => new Date(Date.now() + 3_600_000).toISOString();
  const token = () => randomBytes(32).toString("base64url");

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    raw = new Queue(QUEUES.email, { connection: { url: process.env.REDIS_URL! } });
    app.get(EmailJobs).start();
  }, 60_000);

  afterAll(async () => {
    if (prisma) await prisma.user.deleteMany({ where: { id: { in: users } } });
    for (const to of addresses) {
      await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`, {
        method: "DELETE",
      });
    }
    await raw?.close();
    await app?.close();
  });

  const userWith = async (verified = false) => {
    const id = randomUUID();
    const email = `account-${tag}-${users.length}@example.test`;
    users.push(id);
    addresses.push(email);
    await prisma.user.create({
      data: { id, email, name: "Ada", emailVerifiedAt: verified ? new Date() : null },
    });
    return { id, email };
  };

  const mailTo = async (to: string, waitMs = 15_000): Promise<MailpitMessage | null> => {
    for (let waited = 0; waited <= waitMs; waited += 250) {
      const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`);
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages[0]) {
        return (await (
          await fetch(`${MAILPIT}/message/${messages[0].ID}`)
        ).json()) as MailpitMessage;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    return null;
  };

  it("★ sends the verification link with the token, then removes the job (and token) from Redis", async () => {
    const { id, email } = await userWith();
    const t = token();
    await app
      .get(EmailQueue)
      .enqueueAccountEmail(EMAIL_JOBS.verifyEmail, { userId: id, token: t, expiresAt: inAnHour() });

    const mail = await mailTo(email);
    expect(mail?.Subject).toBe("Confirm your email address");
    expect(mail!.HTML).toContain(`http://localhost:3000/auth/verify-email?token=${t}`);
    // Sent: the job and its token are gone from Redis.
    let job = await raw.getJob(accountEmailJobId(EMAIL_JOBS.verifyEmail, t));
    for (let i = 0; i < 20 && job; i++) {
      await new Promise((r) => setTimeout(r, 100));
      job = await raw.getJob(accountEmailJobId(EMAIL_JOBS.verifyEmail, t));
    }
    expect(job).toBeUndefined();
  });

  it("★ sends the password-reset link", async () => {
    const { id, email } = await userWith(true);
    const t = token();
    await app.get(EmailQueue).enqueueAccountEmail(EMAIL_JOBS.passwordReset, {
      userId: id,
      token: t,
      expiresAt: inAnHour(),
    });
    const mail = await mailTo(email);
    expect(mail?.Subject).toBe("Reset your Shelfwise password");
    expect(mail!.Text).toContain(`http://localhost:3000/auth/reset-password?token=${t}`);
  });

  it("sends nothing that couldn't work: expired link, confirmed address, deleted account", async () => {
    const jobs = app.get(EmailJobs);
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
