import { HIDDEN, redactJobData } from "./queue-board.js";

describe("queue board redaction", () => {
  it("hides every token and code field, at any depth, and keeps the rest", () => {
    expect(
      redactJobData({
        userId: "u-1",
        token: "secret",
        code: "s0",
        nested: { resetToken: "s2", list: [{ accessToken: "s3", keep: 1 }] },
      }),
    ).toEqual({
      userId: "u-1",
      token: HIDDEN,
      code: HIDDEN,
      nested: { resetToken: HIDDEN, list: [{ accessToken: HIDDEN, keep: 1 }] },
    });
    expect(redactJobData({ orderId: "o-1" })).toEqual({ orderId: "o-1" });
    expect(redactJobData(null)).toBeNull();
  });
});
