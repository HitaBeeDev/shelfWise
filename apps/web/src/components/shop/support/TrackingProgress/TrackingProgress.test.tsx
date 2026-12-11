import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { progressOf } from "./progress-of";
import { TrackingProgress } from "./TrackingProgress";

describe("TrackingProgress", () => {
  it("puts each status on its step; delays and missed deliveries are problems there", () => {
    expect(progressOf("LABEL_CREATED")).toEqual({ step: 0, problem: false });
    expect(progressOf("IN_TRANSIT")).toEqual({ step: 2, problem: false });
    expect(progressOf("DELAYED")).toEqual({ step: 2, problem: true });
    expect(progressOf("FAILED_ATTEMPT")).toEqual({ step: 3, problem: true });
    expect(progressOf("DELIVERED")).toEqual({ step: 4, problem: false });
  });

  it("marks the current step and names it by the real status", () => {
    const html = renderToStaticMarkup(<TrackingProgress status="DELAYED" />);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain("Delayed");
    expect(html).toContain("bg-warning");
    // Steps already passed say so to screen readers.
    expect(html.match(/\(done\)/g)).toHaveLength(2);
  });
});
