import { ADMIN_ONLY } from "../src/modules/events/admin.gateway.js";

const WEB = "http://localhost:3000";

import { setup } from "./admin-gateway.fixture.js";

describe("admin live feed (Socket.IO /admin) · session and origin", () => {
  const fixture = setup();
  const { connect, connected, adminId, refused } = fixture;

  it("★ a demoted admin's token stops working at the next (re)connect", async () => {
    const socket = connect(fixture.ADMIN_TOKEN);
    await connected(socket);
    socket.disconnect();
    await fixture.prisma.user.update({ where: { id: adminId }, data: { role: "CUSTOMER" } });
    try {
      expect((await refused(connect(fixture.ADMIN_TOKEN))).message).toBe(ADMIN_ONLY);
    } finally {
      await fixture.prisma.user.update({ where: { id: adminId }, data: { role: "ADMIN" } });
    }
  });

  it("★ disconnects an admin's socket when its token expires", async () => {
    const shortLived = await fixture.tokens.sign({ userId: adminId, role: "ADMIN" }, 2);
    const socket = connect(shortLived);
    await connected(socket);
    const reason = await new Promise<string>((resolve) => socket.once("disconnect", resolve));
    // What makes the web client reconnect with a fresh token (use-order-feed.ts).
    expect(reason).toBe("io server disconnect");
  });

  it("refuses a page on another origin even with a valid token (CORS)", async () => {
    const res = await fetch(`${fixture.url}/socket.io/?EIO=4&transport=polling`, {
      headers: { Origin: "https://evil.example" },
    });
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
    const ok = await fetch(`${fixture.url}/socket.io/?EIO=4&transport=polling`, {
      headers: { Origin: WEB },
    });
    expect(ok.headers.get("access-control-allow-origin")).toBe(WEB);
  });
});
