import { Test } from "@nestjs/testing";
import { contract } from "@shelfwise/shared";

import { AppModule, DOMAIN_MODULES } from "../app.module.js";
import { HealthModule } from "../health/health.module.js";
import { AdminModule } from "./admin/admin.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { AuthorsModule } from "./authors/authors.module.js";
import { CartModule } from "./cart/cart.module.js";
import { GenresModule } from "./genres/genres.module.js";
import { OrdersModule } from "./orders/orders.module.js";
import { PaymentsModule } from "./payments/payments.module.js";
import { ProductsModule } from "./products/products.module.js";
import { SearchModule } from "./search/search.module.js";
import { UsersModule } from "./users/users.module.js";

/**
 * Which module serves each route group of the shared API contract (the part of the route
 * name before the dot). A new group in the contract fails this test until it has an
 * owner. `health` is infrastructure (src/health), not one of the 13 domains.
 */
const OWNERS: Record<string, unknown> = {
  books: ProductsModule,
  collections: ProductsModule,
  personal: ProductsModule,
  series: ProductsModule,
  sitemap: ProductsModule,
  authors: AuthorsModule,
  genres: GenresModule,
  search: SearchModule,
  auth: AuthModule,
  account: UsersModule,
  wishlists: UsersModule,
  cart: CartModule,
  checkout: OrdersModule,
  orders: OrdersModule,
  tracking: OrdersModule,
  support: OrdersModule,
  specialOrders: OrdersModule,
  payments: PaymentsModule,
  giftCards: PaymentsModule,
  admin: AdminModule,
  health: HealthModule,
};

describe("domain modules", () => {
  it("give every contract route group an owner", () => {
    const groups = new Set(Object.keys(contract).map((name) => name.split(".")[0]!));
    for (const group of groups) expect(OWNERS[group], `no module owns "${group}"`).toBeDefined();
  });

  it("register every owner in the app", () => {
    const imported = Reflect.getMetadata("imports", AppModule) as unknown[];
    for (const owner of Object.values(OWNERS)) expect(imported).toContain(owner);
  });

  it("are the 13 domains of the folder plan", () => {
    expect(DOMAIN_MODULES.map((m) => m.name.replace(/Module$/, "").toLowerCase()).sort()).toEqual([
      "admin",
      "auth",
      "authors",
      "cart",
      "events",
      "genres",
      "inventory",
      "orders",
      "payments",
      "products",
      "reviews",
      "search",
      "users",
    ]);
  });

  it("compile into one application", async () => {
    const app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    for (const module of DOMAIN_MODULES) expect(app.get(module)).toBeInstanceOf(module);
    await app.close();
  });
});
