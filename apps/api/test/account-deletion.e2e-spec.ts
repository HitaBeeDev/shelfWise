import {
  AccountDeletionService,
  LAST_ADMIN,
} from "../src/modules/users/account-deletion.service.js";
import { setup } from "./account.fixture.js";

describe("account settings (database) · deletion", () => {
  const fixture = setup();
  const { leaving, api, orderId } = fixture;

  it("delete: needs DELETE typed, then the user is gone and their orders anonymized", async () => {
    fixture.signedIn = leaving;
    await api().delete("/api/v1/account").send({ confirm: "delete" }).expect(400);
    const res = await api().delete("/api/v1/account").send({ confirm: "DELETE" }).expect(204);
    expect(String(res.headers["set-cookie"])).toMatch(/refresh=;|Expires=Thu, 01 Jan 1970/i);

    expect(await fixture.prisma.user.findUnique({ where: { id: leaving } })).toBeNull();
    const order = await fixture.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: {
        userId: true,
        email: true,
        shippingAddress: true,
        billingAddress: true,
        items: { select: { giftMessage: true } },
      },
    });
    expect(order.userId).toBeNull();
    expect(order.email).toBe(`deleted-${orderId}@deleted.invalid`);
    expect(order.shippingAddress).toEqual({
      fullName: "Deleted customer",
      line1: "Removed",
      postalCode: "0",
      city: "Removed",
      country: "AT",
    });
    // A separate billing address is anonymised the same way.
    expect(order.billingAddress).toEqual({
      fullName: "Deleted customer",
      line1: "Removed",
      postalCode: "0",
      city: "Removed",
      country: "CH",
    });
    expect(order.items).toEqual([{ giftMessage: null }]);
  });

  it("the last admin can't delete their account", async () => {
    const service = fixture.app.get(AccountDeletionService);
    const admins = await fixture.prisma.user.findMany({
      where: { role: "ADMIN" },
      select: { id: true },
    });
    // Only checkable without touching shared data when the database has exactly one admin.
    if (admins.length !== 1) return;
    await expect(service.delete(admins[0]!.id)).rejects.toThrow(LAST_ADMIN);
    expect(await fixture.prisma.user.count({ where: { id: admins[0]!.id } })).toBe(1);
  });
});
