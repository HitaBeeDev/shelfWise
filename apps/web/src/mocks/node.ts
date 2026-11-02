import { setupServer } from "msw/node";

import { handlers } from "./handlers";

/**
 * For Vitest + React Testing Library: intercepts `fetch` in the test process with the same
 * handlers the mock server uses. `beforeAll(() => mockServer.listen())`, `resetDb()` between
 * tests, and `mockServer.use(...)` to override one endpoint.
 */
export const mockServer = setupServer(...handlers);
