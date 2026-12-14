import { createHash, timingSafeEqual } from "node:crypto";

import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";
import type { INestApplication } from "@nestjs/common";
import { Queue } from "bullmq";
import type { NextFunction, Request, Response } from "express";

import type { Env } from "../config/env.js";
import { producerConnection, QUEUES } from "./queues.js";

/** Outside the API prefix: it's a page, not an API route. */
export const QUEUE_BOARD_PATH = "/admin/queues";

/**
 * Refused: hand-made jobs could send any email to anyone or queue captures, and emptying a
 * queue drops waiting captures without a trace. Inspecting and unsticking stay possible.
 */
const BLOCKED: readonly [method: string, path: RegExp][] = [
  ["POST", /\/api\/queues\/[^/]+\/add$/],
  ["PATCH", /\/api\/queues\/[^/]+\/[^/]+\/update-data$/],
  ["PUT", /\/api\/queues\/[^/]+\/empty$/],
  ["PUT", /\/api\/queues\/[^/]+\/obliterate$/],
  ["PATCH", /\/api\/queues\/[^/]+\/job-schedulers\/[^/]+$/],
  ["PUT", /\/api\/queues\/[^/]+\/job-schedulers\/[^/]+\/remove$/],
];

export const HIDDEN = "[hidden]";

/**
 * Gift card emails carry the raw code, which is as good as money to whoever sees it, so any
 * `code` or `token` field is hidden at any depth.
 */
export function redactJobData(data: unknown): unknown {
  if (Array.isArray(data)) return data.map(redactJobData);
  if (data === null || typeof data !== "object") return data;
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      /token|^code$/i.test(key) ? HIDDEN : redactJobData(value),
    ]),
  );
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Constant-time. */
function same(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}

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
 * Mounted only when its credentials are set. Basic auth with a separate login because the
 * admin's access token lives in browser memory and can't guard a page opened directly.
 * Returns the queues it opened, for closing on shutdown.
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
