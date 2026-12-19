import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { catchUpSince } from "./catch-up-since";
import { POLL_EVERY_MS, pollOrderFeed } from "./poll-order-feed";

describe("pollOrderFeed", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is live at once, then catches up from the previous ask every minute", () => {
    let clock = 1_000_000;
    const onStatus = vi.fn();
    const onReconnect = vi.fn();
    const stop = pollOrderFeed({ onStatus, onReconnect }, () => clock);
    expect(onStatus).toHaveBeenCalledWith("live");

    clock += POLL_EVERY_MS;
    vi.advanceTimersByTime(POLL_EVERY_MS);
    expect(onReconnect).toHaveBeenLastCalledWith(catchUpSince(1_000_000));

    clock += POLL_EVERY_MS;
    vi.advanceTimersByTime(POLL_EVERY_MS);
    expect(onReconnect).toHaveBeenLastCalledWith(catchUpSince(1_000_000 + POLL_EVERY_MS));

    stop();
    vi.advanceTimersByTime(POLL_EVERY_MS);
    expect(onReconnect).toHaveBeenCalledTimes(2);
    expect(onStatus).toHaveBeenLastCalledWith("offline");
  });
});
