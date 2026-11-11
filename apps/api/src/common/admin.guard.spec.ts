import { UnauthorizedException } from "@nestjs/common";

import { AdminGuard } from "./admin.guard.js";

describe("AdminGuard", () => {
  it("denies every request until Phase 10 replaces it", () => {
    expect(() => new AdminGuard().canActivate()).toThrow(UnauthorizedException);
  });
});
