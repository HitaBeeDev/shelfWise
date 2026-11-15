import { createServer } from "node:net";

import { AppConfig } from "../config/config.module.js";
import type { Env } from "../config/env.js";
import { describeError, RedisService } from "./redis.service.js";

/** A local port with nothing listening on it. */
async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as { port: number };
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

const serviceFor = (url: string) => new RedisService(new AppConfig({ REDIS_URL: url } as Env));

describe("RedisService", () => {
  it("doesn't connect at startup, and shuts down cleanly if it never did", async () => {
    const redis = serviceFor("redis://localhost:6379");
    expect(redis.status).toBe("wait");
    await expect(redis.onModuleDestroy()).resolves.toBeUndefined();
  });

  it("fails a command quickly while Redis is unreachable, instead of hanging", async () => {
    const redis = serviceFor(`redis://127.0.0.1:${await closedPort()}`);
    const warn = vi.spyOn(redis["log"], "warn").mockImplementation(() => undefined);
    const started = Date.now();
    await expect(redis.ping()).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(2_000);
    // Reported once, with the reason, without the URL (it can hold the password).
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toMatch(
      /Unreachable, retrying in the background: E[A-Z]+/,
    );
    expect(String(warn.mock.calls[0]![0])).not.toContain("redis://");
    await redis.onModuleDestroy();
  });
});

describe("RedisService.isReady", () => {
  it("★ answers false at once while Redis is unreachable, and starts connecting when lazy", async () => {
    const redis = serviceFor(`redis://127.0.0.1:${await closedPort()}`);
    vi.spyOn(redis["log"], "warn").mockImplementation(() => undefined);
    expect(redis.status).toBe("wait");
    expect(redis.isReady).toBe(false);
    expect(redis.status).not.toBe("wait"); // the check started the connection
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(redis.isReady).toBe(false);
    await redis.onModuleDestroy();
  });

  it("answers true once connected", async () => {
    const redis = serviceFor("redis://localhost:6379");
    await redis.ping();
    expect(redis.isReady).toBe(true);
    await redis.onModuleDestroy();
  });
});

describe("describeError", () => {
  it("names the cause of a failed connection, even when Node wraps it", () => {
    const refused = Object.assign(new Error("connect ECONNREFUSED ::1:6379"), {
      code: "ECONNREFUSED",
    });
    expect(describeError(refused)).toBe("ECONNREFUSED");
    expect(describeError(new AggregateError([refused], ""))).toBe("ECONNREFUSED");
    expect(describeError(new Error("Connection is closed."))).toBe("Connection is closed.");
  });
});
