import type { Logger } from "@nestjs/common";
import type { Redis } from "ioredis";

import { describeError } from "../redis/redis.service.js";

/**
 * Makes `client.publish` safe to call without awaiting it (CHECKLIST 17). The Socket.IO
 * Redis adapter and emitter both call `publish(…)` and drop the promise: with Redis down
 * it rejects, nothing catches it, and Node exits on an unhandled rejection. Here a failure
 * is logged (once per outage) and resolves to 0 receivers; the API still delivers to its
 * own connected admins.
 */
export function makePublishSafe<T extends Pick<Redis, "publish">>(client: T, log: Logger): T {
  // The original, captured before it is replaced below (else the wrapper calls itself).
  const original = client.publish.bind(client);
  const publish = (channel: string, message: string | Buffer): Promise<number> =>
    original(channel, message);
  let failing = false;
  const safe = async (channel: string, message: string | Buffer): Promise<number> => {
    try {
      const receivers = await publish(channel, message);
      failing = false;
      return receivers;
    } catch (error) {
      if (!failing) {
        failing = true;
        log.warn(`Live feed event not published through Redis: ${describeError(error as Error)}`);
      }
      return 0;
    }
  };
  Object.assign(client, { publish: safe });
  return client;
}

type SubscriberMethod = "subscribe" | "psubscribe" | "unsubscribe" | "punsubscribe";

/**
 * Same for the adapter's subscriber: it calls `psubscribe`/`subscribe` when created and
 * the `un…` versions when closed, without awaiting. When the connection closes first (a
 * deploy's shutdown, a quick test) those promises reject with "Connection is closed" and
 * nothing catches them. Here they're caught; ioredis resubscribes by itself after a
 * reconnect (`autoResubscribe`), so nothing is lost.
 */
export function makeSubscribeSafe<T extends Pick<Redis, SubscriberMethod>>(client: T): T {
  for (const method of ["subscribe", "psubscribe", "unsubscribe", "punsubscribe"] as const) {
    const original = (client[method] as (...args: unknown[]) => Promise<unknown>).bind(client);
    Object.assign(client, {
      [method]: (...args: unknown[]) => original(...args).catch(() => undefined),
    });
  }
  return client;
}
