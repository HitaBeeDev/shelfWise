import { randomBytes, randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { accountEmailJobId, EMAIL_JOBS } from "../src/queues/email.queue.js";
import { HIDDEN, mountQueueBoard, QUEUE_BOARD_PATH } from "../src/queues/queue-board.js";
import { QUEUES } from "../src/queues/queues.js";

const USER = "ops";
const PASSWORD = "p".repeat(40);

/**
 * ★ Bull Board (CHECKLIST 15) over HTTP against the real Redis queues: Basic auth, every
 * queue listed, tokens never shown, work-creating actions refused, off without its login.
 */
describe("queue board (Redis)", () => {
  let app: INestApplication<App>;
  let board: { close: () => Promise<void> } | null;
  let email: Queue;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    const env = loadConfig().env;
    configureApp(app, env);
    board = mountQueueBoard(app, { ...env, BULL_BOARD_USER: USER, BULL_BOARD_PASSWORD: PASSWORD });
    await app.init();
    email = new Queue(QUEUES.email, { connection: { url: process.env.REDIS_URL! } });
  }, 60_000);

  afterAll(async () => {
    await email?.close();
    await board?.close();
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const authed = <T extends request.Test>(req: T) => req.auth(USER, PASSWORD);

  it("★ asks for the login, and refuses a wrong one", async () => {
    const none = await api().get(QUEUE_BOARD_PATH).expect(401);
    expect(none.headers["www-authenticate"]).toMatch(/^Basic realm="Shelfwise queues"/);
    await api().get(QUEUE_BOARD_PATH).auth(USER, "wrong").expect(401);
    await api().get(QUEUE_BOARD_PATH).auth("admin", PASSWORD).expect(401);
    await api().get(`${QUEUE_BOARD_PATH}/api/queues`).expect(401); // the data too, not just the page
  });

  it("serves the board, under the API's security headers", async () => {
    const page = await authed(api().get(QUEUE_BOARD_PATH)).expect(200);
    expect(page.text).toContain('<script id="__UI_CONFIG__" type="application/json">');
    expect(page.headers["content-security-policy"]).toContain("script-src 'self'");
  });

  it("lists every queue", async () => {
    const res = await authed(api().get(`${QUEUE_BOARD_PATH}/api/queues`)).expect(200);
    const names = (res.body as { queues: { name: string }[] }).queues.map((q) => q.name).sort();
    expect(names).toEqual(Object.values(QUEUES).sort());
  });

  it("★ never shows an account email's link token", async () => {
    const token = randomBytes(32).toString("base64url");
    const id = accountEmailJobId(EMAIL_JOBS.passwordReset, token);
    // Delayed, so no running worker sends it while we look.
    await email.add(
      EMAIL_JOBS.passwordReset,
      { userId: randomUUID(), token, expiresAt: new Date().toISOString() },
      { jobId: id, delay: 60_000 },
    );
    try {
      const res = await authed(
        api().get(`${QUEUE_BOARD_PATH}/api/queues/${QUEUES.email}/${id}`),
      ).expect(200);
      expect(JSON.stringify(res.body)).not.toContain(token);
      expect((res.body as { job: { data: { token: string } } }).job.data.token).toBe(HIDDEN);
    } finally {
      await email.remove(id);
    }
  });

  it("★ refuses actions that create, rewrite or wipe work; allows unsticking", async () => {
    const q = `${QUEUE_BOARD_PATH}/api/queues/${QUEUES.payments}`;
    await authed(api().post(`${q}/add`).send({ name: "capture-payment", data: {} })).expect(403);
    await authed(api().put(`${q}/empty`)).expect(403);
    await authed(api().put(`${q}/obliterate`)).expect(403);
    await authed(api().patch(`${q}/some-job/update-data`).send({ data: {} })).expect(403);
    await authed(api().patch(`${q}/job-schedulers/expire-pending-orders`).send({})).expect(403);
    // Retrying the failed jobs is what the board is for.
    await authed(api().put(`${q}/retry/failed`)).expect(200);
  });
});

describe("queue board without a login", () => {
  it("isn't there at all", async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = module.createNestApplication<INestApplication<App>>();
    const env = loadConfig().env;
    configureApp(app, env);
    expect(
      mountQueueBoard(app, { ...env, BULL_BOARD_USER: undefined, BULL_BOARD_PASSWORD: undefined }),
    ).toBeNull();
    await app.init();
    await request(app.getHttpServer()).get(QUEUE_BOARD_PATH).expect(404);
    await app.close();
  }, 60_000);
});
