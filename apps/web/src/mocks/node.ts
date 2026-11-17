import { setupServer } from "msw/node";

import { handlers } from "./handlers";

/**
 * For Vitest + React Testing Library (the only use of these mocks since `pnpm dev:mock`
 * was retired): intercepts `fetch` in the test process with a handler for every contract
 * endpoint. `beforeAll(() => mockServer.listen())`, `resetDb()` between
 * tests, and `mockServer.use(...)` to override one endpoint.
 */
export const mockServer = setupServer(...handlers);
