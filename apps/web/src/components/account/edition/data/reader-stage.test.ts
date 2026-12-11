import { describe, expect, it } from "vitest";

import { readerStage } from "./reader-stage";

describe("readerStage", () => {
  it("is new until the account has something of its own", () => {
    expect(readerStage({ saved: 0, shelved: 0, orders: 0, following: 0 })).toBe("new");
    expect(readerStage({ saved: 0, shelved: 0, orders: 0, following: 1 })).toBe("returning");
    expect(readerStage({ saved: 1, shelved: 0, orders: 0, following: 0 })).toBe("returning");
  });
});
