import { Logger } from "@nestjs/common";

import type { OpenLibraryRateLimiter } from "../rate-limit.js";
import { BASE, openLibraryRequest, TIMEOUT_COOL_DOWN_MS } from "./fetch-once.js";

const PROBE_EVERY_MS = 20_000;

/**
 * After a timeout, renews the cool-down until Open Library answers again. Probes in the
 * background, never on a shopper's request.
 */
export class RecoveryProbe {
  private readonly log = new Logger("OpenLibrary");
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly limiter: OpenLibraryRateLimiter,
    private readonly userAgent: string,
  ) {}

  start(): void {
    if (this.timer) return;
    const check = async () => {
      const back = await fetch(
        `${BASE}/search.json?q=a&limit=1&fields=key`,
        openLibraryRequest(this.userAgent),
      )
        .then((res) => res.ok)
        .catch(() => false);
      if (back) {
        this.timer = undefined;
        this.log.log("Open Library answers again");
        return;
      }
      await this.limiter.coolDown(TIMEOUT_COOL_DOWN_MS);
      this.timer = setTimeout(() => void check(), PROBE_EVERY_MS).unref();
    };
    this.timer = setTimeout(() => void check(), PROBE_EVERY_MS).unref();
  }

  stop(): void {
    clearTimeout(this.timer);
  }
}
