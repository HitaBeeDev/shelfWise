import { addDays, berlinDate, berlinDayStart } from "./berlin-days.js";

describe("Berlin calendar days", () => {
  it("puts a late-evening UTC moment on the next Berlin day", () => {
    expect(berlinDate(new Date("2026-07-14T22:30:00Z"))).toBe("2026-07-15"); // 00:30 CEST
    expect(berlinDate(new Date("2026-01-14T22:30:00Z"))).toBe("2026-01-14"); // 23:30 CET
  });

  it("starts a day at Berlin midnight in winter and in summer", () => {
    expect(berlinDayStart("2026-01-15").toISOString()).toBe("2026-01-14T23:00:00.000Z");
    expect(berlinDayStart("2026-07-15").toISOString()).toBe("2026-07-14T22:00:00.000Z");
  });

  it("handles the days the clocks change", () => {
    expect(berlinDayStart("2026-03-29").toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(berlinDayStart("2026-03-30").toISOString()).toBe("2026-03-29T22:00:00.000Z");
    expect(berlinDayStart("2026-10-25").toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(berlinDayStart("2026-10-26").toISOString()).toBe("2026-10-25T23:00:00.000Z");
  });

  it("adds days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("rejects something that isn't a date", () => {
    expect(() => berlinDayStart("2026-02-30")).toThrow();
  });
});
