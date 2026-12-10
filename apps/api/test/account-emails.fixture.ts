import { randomBytes, randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { QUEUES } from "../src/queues/queues.js";

const MAILPIT = "http://localhost:8025/api/v1";

interface MailpitMessage {
  Subject: string;
  To: { Address: string }[];
  HTML: string;
  Text: string;
}

export function setup() {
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

  return {
    userWith,
    token,
    get app() {
      return app;
    },
    inAnHour,
    mailTo,
    get raw() {
      return raw;
    },
  };
}
