import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { describeError, RedisService } from "./redis.service.js";

export const REQUIRED_POLICY = "noeviction";

export function parseEvictionPolicy(info: string): string | null {
  return /^maxmemory_policy:(\S+)/m.exec(info)?.[1] ?? null;
}

export type PolicyVerdict =
  { ok: true; policy: string } | { ok: false; policy: string | null; message: string };

export function judgePolicy(policy: string | null): PolicyVerdict {
  if (policy === REQUIRED_POLICY) return { ok: true, policy };
  if (policy === null) {
    return {
      ok: false,
      policy,
      message:
        "Redis doesn't report its eviction policy (INFO memory): check it is noeviction in the " +
        "provider's console (Upstash: the database's Eviction setting must be off)",
    };
  }
  return {
    ok: false,
    policy,
    message:
      `Redis eviction policy is ${policy}: under memory pressure Redis may delete queue ` +
      `jobs (captures, emails) silently. Set it to ${REQUIRED_POLICY} ` +
      "(Upstash: turn the database's Eviction setting off), and keep a TTL on every cache key",
  };
}

/**
 * BullMQ requires `noeviction`: an evicting Redis drops waiting jobs and locks, so a
 * capture or email can vanish silently. The cache shares this Redis safely because every
 * cache key has a TTL. A wrong policy is logged, not fatal: refusing to start would stop
 * captures too.
 */
@Injectable()
export class EvictionPolicyCheck implements OnApplicationBootstrap {
  private readonly log = new Logger("Redis");

  constructor(
    private readonly redis: RedisService,
    private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.env.NODE_ENV === "test") return;
    // Boot doesn't wait: Redis may be briefly down during a deploy.
    void this.check();
  }

  async check(): Promise<PolicyVerdict | null> {
    let info: string;
    try {
      info = await this.redis.info("memory");
    } catch (error) {
      this.log.warn(`Eviction policy not checked: ${describeError(error as Error)}`);
      return null;
    }
    const verdict = judgePolicy(parseEvictionPolicy(info));
    if (verdict.ok) this.log.log(`Eviction policy ${verdict.policy}: safe for the queues`);
    else if (verdict.policy === null) this.log.warn(verdict.message);
    else this.log.error(verdict.message);
    return verdict;
  }
}
