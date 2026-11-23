import type { Cart } from "@shelfwise/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * In-memory localStorage, installed before the store module is imported: zustand's
 * persist checks for storage when the store is created and disables itself without it
 * (exactly what happens during server rendering, where the cart is never rehydrated).
 */
const memory = vi.hoisted(() => {
  const map = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    },
  });
  return map;
});

import { PRODUCTS } from "@/mocks/data/catalog";
import { toSummary } from "@/mocks/handlers/catalog";

import { CART_STORAGE_KEY, CART_STORAGE_VERSION, useCartStore } from "./cartStore";

const product = PRODUCTS[0];
if (!product) throw new Error("fixtures needed");
const validCart: Cart = {
  id: "crt_1",
  items: [
    {
      id: "cit_1",
      product: toSummary(product),
      quantity: 2,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * 2,
      notice: null,
      previousUnitPriceCents: null,
      gift: null,
    },
  ],
  itemCount: 2,
  subtotalCents: product.priceCents * 2,
  saved: [],
};

const store = (state: unknown, version = CART_STORAGE_VERSION) =>
  memory.set(CART_STORAGE_KEY, JSON.stringify({ state, version }));
const stored = () =>
  (JSON.parse(memory.get(CART_STORAGE_KEY) ?? "null") as { state: { cart: Cart | null } } | null)
    ?.state;

beforeEach(() => {
  memory.clear();
  useCartStore.setState({ cart: null, owner: null });
});

describe("guest cart persistence", () => {
  it("doesn't touch storage until rehydrate() is called (skipHydration)", () => {
    store({ cart: validCart, owner: "guest" });
    expect(useCartStore.getState().cart).toBeNull();
  });

  it("restores a valid stored guest cart after mount", async () => {
    store({ cart: validCart, owner: "guest" });
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().cart?.itemCount).toBe(2);
    expect(useCartStore.getState().owner).toBe("guest");
  });

  it("ignores a corrupt stored cart", async () => {
    store({ cart: { id: "x", items: [{ broken: true }], itemCount: "many" }, owner: "guest" });
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().cart).toBeNull();
  });

  it("drops a cart stored by an older schema version", async () => {
    store({ cart: validCart, owner: "guest" }, CART_STORAGE_VERSION - 1);
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().cart).toBeNull();
  });

  it("never overwrites a cart the server already sent", async () => {
    const fromServer = {
      ...validCart,
      id: "crt_server",
      items: [],
      itemCount: 0,
      subtotalCents: 0,
    };
    useCartStore.getState().syncFromServer(fromServer, "guest");
    store({ cart: validCart, owner: "guest" });
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().cart?.id).toBe("crt_server");
  });

  it("stores a guest's cart, but never a signed-in user's", () => {
    useCartStore.getState().syncFromServer(validCart, "guest");
    expect(stored()?.cart?.id).toBe("crt_1");
    useCartStore.getState().syncFromServer(validCart, "user");
    expect(stored()?.cart).toBeNull();
  });
});
