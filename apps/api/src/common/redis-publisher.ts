import type { Logger } from "@nestjs/common";
import type { Redis } from "ioredis";

import { describeError } from "../redis/redis.service.js";

/**
 * The Socket.IO Redis adapter and emitter call `publish(…)` without awaiting it. With Redis
 * down the promise rejects, nothing catches it, and Node exits on the unhandled rejection.
 * Here failures resolve to 0 receivers and are logged once per outage.
 */
export function makePublishSafe<T extends Pick<Redis, "publish">>(client: T, log: Logger): T {
  // Captured before it's replaced, or the wrapper would call itself.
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
 * The adapter's subscriber also (un)subscribes without awaiting. If the connection closes
 * first those promises reject unhandled. Catching them loses nothing: ioredis resubscribes
 * after a reconnect.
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
