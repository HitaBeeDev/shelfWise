import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { timelineSteps } from "./timeline-steps";
import { WhatHappensNext } from "./WhatHappensNext";

// Tuesday 1 December 2026: 10:00 in Berlin (before the 14:00 cutoff) and 16:00 (after).
const MORNING = Date.parse("2026-12-01T09:00:00Z");
const AFTERNOON = Date.parse("2026-12-01T15:00:00Z");

vi.mock("@/lib/use-current-minute/use-current-minute", () => ({ useCurrentMinute: () => MORNING }));

describe("timelineSteps", () => {
  it("while the payment is confirmed: placed is done, paying is current, dates follow", () => {
    const steps = timelineSteps("PENDING", "STANDARD", MORNING);
    expect(steps.map((s) => s.state)).toEqual(["done", "current", "upcoming", "upcoming"]);
    expect(steps[2]!.detail).toBe("Today. We email you the tracking number.");
    expect(steps[3]!.detail).toBe("Thu 3 – Mon 7 Dec with Standard shipping.");
  });

  it("once paid: packing is next; after the cutoff it goes out the next working day", () => {
    const steps = timelineSteps("PAID", "EXPRESS", AFTERNOON);
    expect(steps.map((s) => s.state)).toEqual(["done", "done", "current", "upcoming"]);
    expect(steps[1]!.title).toBe("Payment received");
    expect(steps[2]!.detail).toBe("Wed 2 Dec. We email you the tracking number.");
    expect(steps[3]!.detail).toBe("Thu 3 Dec with Express shipping.");
  });

  it("without the shipping method, says how long instead of guessing a date", () => {
    const steps = timelineSteps("PAID", undefined, MORNING);
    expect(steps[2]!.detail).toBe("We email you the tracking number.");
    expect(steps[3]!.detail).toMatch(/^2–4 working days after it's sent/);
  });

  it("speaks German", () => {
    const steps = timelineSteps("PAID", "STANDARD", MORNING, "de");
    expect(steps[1]!.title).toBe("Zahlung erhalten");
  });
});

describe("WhatHappensNext: the cancel window", () => {
  const render = (status: "PENDING" | "AUTHORIZED" | "PAID", signedIn: boolean) =>
    renderToStaticMarkup(
      <WhatHappensNext
        orderNumber="SW-2026-000123"
        status={status}
        method="STANDARD"
        signedIn={signedIn}
      />,
    );

  it("before the payment is taken: a signed-in reader cancels on the order page", () => {
    const html = render("AUTHORIZED", true);
    expect(html).toContain("Changed your mind?");
    expect(html).toContain("/account/orders/SW-2026-000123");
  });

  it("a guest can't cancel online, so they're pointed to support", () => {
    const html = render("PENDING", false);
    expect(html).toContain("Write to us right away");
    expect(html).toContain("/support?order=SW-2026-000123");
  });

  it("once paid: cancelling is closed, the address can still change, withdrawal stays", () => {
    const html = render("PAID", true);
    expect(html).toContain("Cancelling is closed");
    expect(html).toContain("you can still change the address");
    expect(html).toContain("14 days to send the books back");
  });
});
