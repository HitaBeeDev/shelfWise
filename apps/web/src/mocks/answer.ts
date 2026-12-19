import { loadShopCatalog } from "./data/shop-catalog";
import { stockShop } from "./db";
import type { MockAnswer } from "./define";
import { handlers } from "./handlers";

const ROOT = "/api/v1";

const routes = handlers.map((handler) => ({
  handler,
  pattern: new RegExp(`^${handler.path.replace(/:(\w+)/g, "(?<$1>[^/]+)")}$`),
}));

let ready: Promise<void> | undefined;

/** Puts the real catalog (shop-catalog.json) into the in-memory shop, once. */
export const openShop = () => (ready ??= loadShopCatalog().then(stockShop));

/** Answers an API request in this process, without any network. */
export async function answer(
  request: Request,
  cookies: Record<string, string>,
): Promise<MockAnswer> {
  const path = new URL(request.url).pathname.replace(ROOT, "");
  for (const { handler, pattern } of routes) {
    const match = handler.method === request.method ? pattern.exec(path) : null;
    if (!match) continue;
    const params = Object.fromEntries(
      Object.entries(match.groups ?? {}).map(([key, value]) => [key, decodeURIComponent(value)]),
    );
    return handler.run(request, params, cookies);
  }
  return { response: new Response(null, { status: 404 }), headers: new Headers() };
}
