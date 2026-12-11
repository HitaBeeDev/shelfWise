/**
 * Cart mutations share one scope, so TanStack runs them one after another, in click order:
 * two fast "+" clicks can never reach the server out of order.
 */
export const CART_SCOPE = { id: "cart" };
export const CART_MUTATION_KEY = ["cart", "mutation"] as const;
