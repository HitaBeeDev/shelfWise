import { isServer, QueryClient } from "@tanstack/react-query";

import { makeQueryClient } from "./make-query-client";

export let browserQueryClient: QueryClient | undefined;

/** One client per request on the server, one shared client in the browser. */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
