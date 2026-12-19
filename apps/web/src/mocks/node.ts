import { http } from "msw";
import { setupServer } from "msw/node";

import { readCookies } from "./define";
import { handlers } from "./handlers";

/**
 * For Vitest + React Testing Library: intercepts `fetch` in the test process with a
 * handler for every contract endpoint. `beforeAll(() => mockServer.listen())`, `resetDb()`
 * between tests, and `mockServer.use(...)` to override one endpoint.
 */
export const mockServer = setupServer(
  ...handlers.map(({ method, path, run }) =>
    http[method.toLowerCase() as Lowercase<typeof method>](
      `*/api/v1${path}`,
      async ({ request, params }) =>
        (await run(request, params as Record<string, string>, readCookies(request))).response,
    ),
  ),
);
