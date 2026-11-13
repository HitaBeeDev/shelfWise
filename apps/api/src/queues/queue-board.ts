import { createHash, timingSafeEqual } from "node:crypto";

import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";
import type { INestApplication } from "@nestjs/common";
import { Queue } from "bullmq";
import type { NextFunction, Request, Response } from "express";

import type { Env } from "../config/env.js";
import { producerConnection, QUEUES } from "./queues.js";

/** Where the board lives on the API's origin (outside `/api/v1`: it's a page, not the API). */
export const QUEUE_BOARD_PATH = "/admin/queues";

/**
 * Board actions that create, rewrite or wipe work: refused. What's left is what inspecting
 * and unsticking need (retry, promote, clean a state, remove one job, pause / resume).
 * Hand-made jobs could send any email to anyone or queue captures; emptying a queue drops
 * waiting captures and emails without a trace.
 */
const BLOCKED: readonly [method: string, path: RegExp][] = [
  ["POST", /\/api\/queues\/[^/]+\/add$/],
  ["PATCH", /\/api\/queues\/[^/]+\/[^/]+\/update-data$/],
  ["PUT", /\/api\/queues\/[^/]+\/empty$/],
  ["PUT", /\/api\/queues\/[^/]+\/obliterate$/],
  ["PATCH", /\/api\/queues\/[^/]+\/job-schedulers\/[^/]+$/],
  ["PUT", /\/api\/queues\/[^/]+\/job-schedulers\/[^/]+\/remove$/],
];

/** Shown instead of a value that must never be on screen. */
export const HIDDEN = "[hidden]";

/**
 * A job's data as the board shows it: account emails carry a live link token (10.1);
 * whoever sees it can reset that customer's password. Any `token` field, at any depth.
 */
export function redactJobData(data: unknown): unknown {
  if (Array.isArray(data)) return data.map(redactJobData);
  if (data === null || typeof data !== "object") return data;
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      /token/i.test(key) ? HIDDEN : redactJobData(value),
    ]),
  );
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Equal in constant time (same-length digests), so the response time leaks nothing. */
function same(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}

/** HTTP Basic auth against BULL_BOARD_USER / BULL_BOARD_PASSWORD. */
export function basicAuth(user: string, password: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? "";
    const [scheme, encoded = ""] = header.split(" ");
    const [givenUser = "", ...rest] = Buffer.from(encoded, "base64").toString("utf8").split(":");
    const ok = scheme === "Basic" && same(givenUser, user) && same(rest.join(":"), password);
    if (ok) return next();
    res.setHeader("WWW-Authenticate", 'Basic realm="Shelfwise queues", charset="UTF-8"');
    res.status(401).send("Sign in to see the queues.");
  };
}

function refuseBlocked(req: Request, res: Response, next: NextFunction) {
  const refused = BLOCKED.some(([method, path]) => req.method === method && path.test(req.path));
  if (!refused) return next();
  res.status(403).json({ message: "Not allowed from the queue board." });
}

/**
 * ★ Bull Board (CHECKLIST 15): every queue, for inspecting and unsticking jobs (a kept
 * failed job holds its id until retried or removed). Mounted by the API (main.ts) only
 * when BULL_BOARD_USER and BULL_BOARD_PASSWORD are set; otherwise `/admin/queues` is a
 * 404. Protected by HTTP Basic auth with that separate login (decided 2026-11-13: the
 * admin's access token lives in browser memory, so it can't guard a page opened
 * directly). Over HTTPS only in production (Render terminates TLS).
 *
 * Returns the queues it opened, for closing on shutdown; null when not mounted.
 */
export function mountQueueBoard(
  app: INestApplication,
  env: Pick<Env, "REDIS_URL" | "BULL_BOARD_USER" | "BULL_BOARD_PASSWORD">,
): { close: () => Promise<void> } | null {
  if (!env.BULL_BOARD_USER || !env.BULL_BOARD_PASSWORD) return null;
  const queues = Object.values(QUEUES).map(
    (name) => new Queue(name, { connection: producerConnection(env.REDIS_URL) }),
  );
  const adapters = queues.map((queue) => {
    const adapter = new BullMQAdapter(queue, { allowRetries: true });
    adapter.setFormatter("data", redactJobData);
    return adapter;
  });
  const server = new ExpressAdapter();
  server.setBasePath(QUEUE_BOARD_PATH);
  createBullBoard({ queues: adapters, serverAdapter: server });
  app.use(
    QUEUE_BOARD_PATH,
    basicAuth(env.BULL_BOARD_USER, env.BULL_BOARD_PASSWORD),
    refuseBlocked,
    server.getRouter(),
  );
  return { close: async () => void (await Promise.all(queues.map((q) => q.close()))) };
}
